import 'dotenv/config';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const MAX_BYTES = 10 * 1024 * 1024; // 10 MB cap
const FETCH_TIMEOUT_MS = 15_000;
const MAX_REDIRECTS = 4;
const MAX_WA_RECIPIENTS = 25;
const MAX_WA_MESSAGE_CHARS = 4096;

interface WhatsAppBusinessConfig {
  accessToken: string;
  phoneNumberId: string;
  apiVersion: string;
}

function getWhatsAppBusinessConfig(): WhatsAppBusinessConfig | null {
  const accessToken = (process.env.WHATSAPP_ACCESS_TOKEN || '').trim();
  const phoneNumberId = (process.env.WHATSAPP_PHONE_NUMBER_ID || '').trim();
  const rawVersion = (process.env.WHATSAPP_API_VERSION || 'v21.0').trim();
  const apiVersion = /^v\d{1,2}\.\d$/.test(rawVersion) ? rawVersion : 'v21.0';

  if (!accessToken || !/^\d{5,30}$/.test(phoneNumberId)) {
    return null;
  }
  return { accessToken, phoneNumberId, apiVersion };
}

function normalizeRecipientPhone(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  if (digits.length === 10) return `91${digits}`;
  if (digits.length === 11 && digits.startsWith('0')) return `91${digits.slice(1)}`;
  return digits;
}

interface ParsedSheetTarget {
  exportUrl: string;
  csvFallbackUrl: string | null;
  sheetId: string;
  gid: string | null;
}

/**
 * Strictly validates a Google Sheets URL and constructs canonical trusted export URLs.
 * Rejects non-Google hosts, non-HTTPS protocols, and malformed IDs.
 */
function resolveGoogleSheetTarget(rawUrl: string): ParsedSheetTarget | null {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return null;
  }

  if (parsed.protocol !== 'https:' || parsed.hostname !== 'docs.google.com') {
    return null;
  }

  // Extract optional gid from query string or hash fragment (#gid=12345)
  let gid: string | null = null;
  const queryGid = parsed.searchParams.get('gid');
  if (queryGid && /^\d{1,20}$/.test(queryGid)) {
    gid = queryGid;
  } else if (parsed.hash) {
    const hashMatch = parsed.hash.match(/gid=(\d{1,20})/);
    if (hashMatch) {
      gid = hashMatch[1];
    }
  }

  // Case 1: Published-to-web URL: /spreadsheets/d/e/2PACX-.../pub...
  const pubMatch = parsed.pathname.match(
    /^\/spreadsheets\/d\/e\/(2PACX-[a-zA-Z0-9_-]{20,160})(?:\/|$)/
  );
  if (pubMatch) {
    const pubId = pubMatch[1];
    const exportUrl = `https://docs.google.com/spreadsheets/d/e/${pubId}/pub?output=xlsx`;
    const csvFallbackUrl = gid
      ? `https://docs.google.com/spreadsheets/d/e/${pubId}/pub?gid=${gid}&single=true&output=csv`
      : `https://docs.google.com/spreadsheets/d/e/${pubId}/pub?output=csv`;
    return { exportUrl, csvFallbackUrl, sheetId: pubId, gid };
  }

  // Case 2: Standard Google Sheets URL: /spreadsheets/d/<ID>/...
  const stdMatch = parsed.pathname.match(
    /^\/spreadsheets\/d\/([a-zA-Z0-9_-]{10,120})(?:\/|$)/
  );
  if (stdMatch) {
    const sheetId = stdMatch[1];
    const exportUrl = `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=xlsx`;
    const csvFallbackUrl = gid
      ? `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv&gid=${gid}`
      : `https://docs.google.com/spreadsheets/d/${sheetId}/export?format=csv`;
    return { exportUrl, csvFallbackUrl, sheetId, gid };
  }

  return null;
}

function isAllowedGoogleRedirectHost(hostname: string): boolean {
  const lower = hostname.toLowerCase();
  return (
    lower === 'docs.google.com' ||
    lower === 'drive.google.com' ||
    lower.endsWith('.googleusercontent.com')
  );
}

type FetchSheetResult =
  | { ok: true; buffer: Buffer; format: 'xlsx' | 'csv' }
  | { ok: false; status: number; code: string; message: string };

async function fetchWithSafeRedirects(
  initialUrl: string,
  expectedFormat: 'xlsx' | 'csv'
): Promise<FetchSheetResult> {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    let response: Response;
    try {
      response = await fetch(currentUrl, {
        method: 'GET',
        redirect: 'manual',
        signal: controller.signal,
        headers: {
          'User-Agent': 'ReportDesk-SheetFetcher/1.0',
          Accept:
            expectedFormat === 'xlsx'
              ? 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet, application/octet-stream, */*'
              : 'text/csv, text/plain, */*',
        },
      });
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      return {
        ok: false,
        status: 504,
        code: isAbort ? 'TIMEOUT' : 'NETWORK_ERROR',
        message: isAbort
          ? 'Timed out while fetching the Google Sheet. Please try again.'
          : 'Could not reach Google Sheets. Please check the link and try again.',
      };
    }
    clearTimeout(timer);

    // Handle redirects manually with host allowlist check
    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location) {
        return {
          ok: false,
          status: 502,
          code: 'INVALID_REDIRECT',
          message: 'Received an unexpected redirect from Google Sheets.',
        };
      }

      let nextUrl: URL;
      try {
        nextUrl = new URL(location, currentUrl);
      } catch {
        return {
          ok: false,
          status: 502,
          code: 'INVALID_REDIRECT',
          message: 'Received an invalid redirect URL.',
        };
      }

      if (nextUrl.hostname === 'accounts.google.com') {
        return {
          ok: false,
          status: 403,
          code: 'PRIVATE_SHEET',
          message:
            'This Google Sheet is private. Open Share in Google Sheets, set General access to "Anyone with the link" (Viewer), and try again.',
        };
      }

      if (nextUrl.protocol !== 'https:' || !isAllowedGoogleRedirectHost(nextUrl.hostname)) {
        return {
          ok: false,
          status: 403,
          code: 'BLOCKED_REDIRECT',
          message: 'Blocked redirect to an unsupported host.',
        };
      }

      currentUrl = nextUrl.toString();
      continue;
    }

    if (response.status === 401 || response.status === 403) {
      return {
        ok: false,
        status: 403,
        code: 'PRIVATE_SHEET',
        message:
          'This Google Sheet is private. Set sharing to "Anyone with the link" (Viewer) and try again.',
      };
    }

    if (response.status === 404) {
      return {
        ok: false,
        status: 404,
        code: 'NOT_FOUND',
        message: 'Google Sheet not found. Please double-check the copied link.',
      };
    }

    if (!response.ok) {
      return {
        ok: false,
        status: 502,
        code: 'UPSTREAM_ERROR',
        message: `Google Sheets returned status ${response.status}. Ensure the sheet is shared publicly.`,
      };
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) {
      return {
        ok: false,
        status: 403,
        code: 'PRIVATE_SHEET',
        message:
          'This Google Sheet requires sign-in. Set sharing to "Anyone with the link" (Viewer) and try again.',
      };
    }

    const contentLength = Number(response.headers.get('content-length') || '0');
    if (contentLength > MAX_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'FILE_TOO_LARGE',
        message: 'The spreadsheet exceeds the 10 MB limit.',
      };
    }

    const arrayBuf = await response.arrayBuffer();
    if (arrayBuf.byteLength > MAX_BYTES) {
      return {
        ok: false,
        status: 413,
        code: 'FILE_TOO_LARGE',
        message: 'The spreadsheet exceeds the 10 MB limit.',
      };
    }

    const buffer = Buffer.from(arrayBuf);
    // Double-check response body is not an HTML login page disguised with another header
    const headSnippet = buffer.subarray(0, 64).toString('utf8').trimStart().toLowerCase();
    if (headSnippet.startsWith('<!doctype html') || headSnippet.startsWith('<html')) {
      return {
        ok: false,
        status: 403,
        code: 'PRIVATE_SHEET',
        message:
          'This Google Sheet is private. Set sharing to "Anyone with the link" (Viewer) and try again.',
      };
    }

    return { ok: true, buffer, format: expectedFormat };
  }

  return {
    ok: false,
    status: 502,
    code: 'TOO_MANY_REDIRECTS',
    message: 'Too many redirects while fetching the Google Sheet.',
  };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '64kb' }));

  // Secure server-side Google Sheets proxy endpoint
  app.post('/api/fetch-sheet', async (req, res) => {
    const rawUrl = typeof req.body?.url === 'string' ? req.body.url.trim() : '';
    if (!rawUrl || rawUrl.length > 2048) {
      res.status(400).json({
        code: 'INVALID_URL',
        error: 'Please paste a valid Google Sheets link (https://docs.google.com/spreadsheets/d/...).',
      });
      return;
    }

    const target = resolveGoogleSheetTarget(rawUrl);
    if (!target) {
      res.status(400).json({
        code: 'UNSUPPORTED_URL',
        error:
          'Only Google Sheets links (https://docs.google.com/spreadsheets/d/...) are supported.',
      });
      return;
    }

    // Try full .xlsx workbook first (preserves all sheets), fallback to CSV for specific gid if needed
    let result = await fetchWithSafeRedirects(target.exportUrl, 'xlsx');
    if (!result.ok && result.code !== 'PRIVATE_SHEET' && result.code !== 'NOT_FOUND' && target.csvFallbackUrl) {
      result = await fetchWithSafeRedirects(target.csvFallbackUrl, 'csv');
    }

    if (!result.ok) {
      res.status(result.status).json({
        code: result.code,
        error: result.message,
      });
      return;
    }

    res.setHeader('Content-Type', 'application/octet-stream');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Sheet-Format', result.format);
    res.setHeader('X-Sheet-Id', target.sheetId);
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).send(result.buffer);
  });

  // Check whether WhatsApp Business Cloud API secrets are configured on the server
  app.get('/api/whatsapp-business/status', (_req, res) => {
    const cfg = getWhatsAppBusinessConfig();
    res.setHeader('Cache-Control', 'no-store');
    if (!cfg) {
      res.status(200).json({
        configured: false,
        apiVersion: (process.env.WHATSAPP_API_VERSION || 'v21.0').trim(),
        phoneNumberIdMasked: null,
      });
      return;
    }
    const tail = cfg.phoneNumberId.slice(-4);
    res.status(200).json({
      configured: true,
      apiVersion: cfg.apiVersion,
      phoneNumberIdMasked: `••••••${tail}`,
    });
  });

  // Verify live WhatsApp Business Account credentials against Meta Graph API
  app.post('/api/whatsapp-business/test-connection', async (_req, res) => {
    const cfg = getWhatsAppBusinessConfig();
    if (!cfg) {
      res.status(400).json({
        error:
          'WhatsApp Business API is not configured yet. Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Settings → Secrets.',
      });
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

    try {
      const url = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}?fields=verified_name,display_phone_number,quality_rating`;
      const response = await fetch(url, {
        method: 'GET',
        signal: controller.signal,
        headers: {
          Authorization: `Bearer ${cfg.accessToken}`,
        },
      });
      clearTimeout(timer);

      const payload = (await response.json()) as {
        verified_name?: string;
        display_phone_number?: string;
        quality_rating?: string;
        error?: { message?: string };
      };

      if (!response.ok) {
        res.status(response.status).json({
          error: payload?.error?.message || 'Meta Graph API rejected the credentials.',
        });
        return;
      }

      res.status(200).json({
        verifiedName: payload.verified_name || 'WhatsApp Business Account',
        displayPhoneNumber: payload.display_phone_number || '',
        qualityRating: payload.quality_rating || 'UNKNOWN',
      });
    } catch (err) {
      clearTimeout(timer);
      const isAbort = err instanceof Error && err.name === 'AbortError';
      res.status(504).json({
        error: isAbort
          ? 'Timed out connecting to Meta WhatsApp Business API.'
          : 'Could not connect to Meta WhatsApp Business API.',
      });
    }
  });

  // Send daily report directly via Meta WhatsApp Business Cloud API (single or bulk up to 25 recipients)
  app.post('/api/whatsapp-business/send', async (req, res) => {
    const cfg = getWhatsAppBusinessConfig();
    if (!cfg) {
      res.status(400).json({
        code: 'NOT_CONFIGURED',
        error:
          'WhatsApp Business API is not configured yet. Add WHATSAPP_ACCESS_TOKEN and WHATSAPP_PHONE_NUMBER_ID in Settings → Secrets.',
      });
      return;
    }

    const rawMessage = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
    if (!rawMessage) {
      res.status(400).json({ error: 'Report message cannot be empty.' });
      return;
    }
    if (rawMessage.length > MAX_WA_MESSAGE_CHARS) {
      res.status(400).json({
        error: `Message exceeds WhatsApp's ${MAX_WA_MESSAGE_CHARS}-character limit.`,
      });
      return;
    }

    const rawRecipients = Array.isArray(req.body?.recipients)
      ? req.body.recipients
      : typeof req.body?.to === 'string'
        ? [req.body.to]
        : [];

    const uniquePhones: string[] = [];
    const seen = new Set<string>();
    for (const item of rawRecipients) {
      if (typeof item !== 'string') continue;
      const phone = normalizeRecipientPhone(item);
      if (/^\d{10,15}$/.test(phone) && !seen.has(phone)) {
        seen.add(phone);
        uniquePhones.push(phone);
      }
    }

    if (uniquePhones.length === 0) {
      res.status(400).json({
        error: 'Provide at least one valid WhatsApp phone number (10 to 15 digits with country code).',
      });
      return;
    }

    if (uniquePhones.length > MAX_WA_RECIPIENTS) {
      res.status(400).json({
        error: `You can send to at most ${MAX_WA_RECIPIENTS} recipients per batch.`,
      });
      return;
    }

    const endpoint = `https://graph.facebook.com/${cfg.apiVersion}/${cfg.phoneNumberId}/messages`;
    const results: { to: string; success: boolean; messageId?: string; error?: string }[] = [];

    for (const phone of uniquePhones) {
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), FETCH_TIMEOUT_MS);

      try {
        const apiResp = await fetch(endpoint, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${cfg.accessToken}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            messaging_product: 'whatsapp',
            recipient_type: 'individual',
            to: phone,
            type: 'text',
            text: {
              preview_url: false,
              body: rawMessage,
            },
          }),
        });
        clearTimeout(timer);

        const data = (await apiResp.json()) as {
          messages?: { id?: string }[];
          error?: { message?: string };
        };

        if (apiResp.ok) {
          results.push({
            to: phone,
            success: true,
            messageId: data?.messages?.[0]?.id,
          });
        } else {
          results.push({
            to: phone,
            success: false,
            error: data?.error?.message || `Meta API error (${apiResp.status})`,
          });
        }
      } catch (err) {
        clearTimeout(timer);
        const isAbort = err instanceof Error && err.name === 'AbortError';
        results.push({
          to: phone,
          success: false,
          error: isAbort ? 'Request timed out' : 'Network error reaching Meta API',
        });
      }
    }

    const sentCount = results.filter((r) => r.success).length;
    const failedCount = results.length - sentCount;

    res.status(sentCount > 0 ? 200 : 502).json({
      sentCount,
      failedCount,
      results,
    });
  });

  const isProd = process.env.NODE_ENV === 'production';

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  const port = Number(process.env.PORT) || 3000;
  app.listen(port, '0.0.0.0', () => {
    console.log(`ReportDesk server running on http://0.0.0.0:${port}`);
  });
}

startServer();
