import * as XLSX from 'xlsx';
import { AttendanceRow, AttendanceStatus, ColumnMapping, ExtraField } from '../types';

export const ALL_STAFF_TABS_KEY = '__ALL_STAFF__';

export interface ParsedExcelResult {
  workbook: XLSX.WorkBook;
  sheetMode: 'rows' | 'matrix' | 'combined-staff-tabs';
  sheetNames: string[];
  activeSheet: string;
  headers: string[];
  rawRows: Record<string, unknown>[];
  mapping: ColumnMapping;
  rows: AttendanceRow[];
}

function makeId(prefix: string, idx: number): string {
  return `${prefix}-${Date.now()}-${idx}-${Math.random().toString(36).slice(2, 6)}`;
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function toIsoDate(y: number, m: number, d: number): string {
  if (y < 1990 || y > 2100 || m < 1 || m > 12 || d < 1 || d > 31) return '';
  const check = new Date(y, m - 1, d);
  if (
    check.getFullYear() !== y ||
    check.getMonth() !== m - 1 ||
    check.getDate() !== d
  ) {
    return '';
  }
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

export function getRelativeIsoDate(offsetDays = 0): string {
  const now = new Date();
  now.setDate(now.getDate() + offsetDays);
  return toIsoDate(now.getFullYear(), now.getMonth() + 1, now.getDate());
}

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

/**
 * Parses Excel serial dates, ISO dates, Indian DD/MM/YYYY, and text dates (e.g. 09-Dec-2026, 9 Dec)
 * into strict YYYY-MM-DD format with zero timezone drift.
 */
export function parseExcelDateToIso(
  value: unknown,
  fallbackYear?: number
): string {
  if (value === null || value === undefined || value === '') return '';
  const yearDefault = fallbackYear ?? new Date().getFullYear();

  if (typeof value === 'number' && value >= 30000 && value <= 80000) {
    const parsed = XLSX.SSF.parse_date_code(Math.floor(value));
    if (parsed && parsed.y && parsed.m && parsed.d) {
      return toIsoDate(parsed.y, parsed.m, parsed.d);
    }
  }

  if (value instanceof Date && !isNaN(value.getTime())) {
    return toIsoDate(value.getFullYear(), value.getMonth() + 1, value.getDate());
  }

  const raw = String(value).trim();
  if (!raw) return '';

  if (/^\d{5}(\.\d+)?$/.test(raw)) {
    const num = Number(raw);
    if (num >= 30000 && num <= 80000) {
      const parsed = XLSX.SSF.parse_date_code(Math.floor(num));
      if (parsed && parsed.y && parsed.m && parsed.d) {
        return toIsoDate(parsed.y, parsed.m, parsed.d);
      }
    }
  }

  const isoMatch = raw.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})(?:[\sT].*)?$/);
  if (isoMatch) {
    return toIsoDate(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]));
  }

  const dmyMatch = raw.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{2,4})(?:[\sT].*)?$/);
  if (dmyMatch) {
    const p1 = Number(dmyMatch[1]);
    const p2 = Number(dmyMatch[2]);
    let yr = Number(dmyMatch[3]);
    if (yr < 100) yr += yr >= 70 ? 1900 : 2000;
    if (p2 > 12 && p1 <= 12) {
      return toIsoDate(yr, p1, p2);
    }
    return toIsoDate(yr, p2, p1);
  }

  const dmTextMatch = raw.match(
    /^(\d{1,2})[\s/-]+([a-zA-Z]{3,9})(?:[\s/,-]+(\d{2,4}))?$/
  );
  if (dmTextMatch) {
    const day = Number(dmTextMatch[1]);
    const mon = MONTH_MAP[dmTextMatch[2].toLowerCase()];
    if (mon) {
      let yr = dmTextMatch[3] ? Number(dmTextMatch[3]) : yearDefault;
      if (yr < 100) yr += 2000;
      return toIsoDate(yr, mon, day);
    }
  }

  const mdTextMatch = raw.match(
    /^([a-zA-Z]{3,9})[\s/-]+(\d{1,2})(?:[\s,/-]+(\d{2,4}))?$/
  );
  if (mdTextMatch) {
    const mon = MONTH_MAP[mdTextMatch[1].toLowerCase()];
    const day = Number(mdTextMatch[2]);
    if (mon) {
      let yr = mdTextMatch[3] ? Number(mdTextMatch[3]) : yearDefault;
      if (yr < 100) yr += 2000;
      return toIsoDate(yr, mon, day);
    }
  }

  return '';
}

function detectSheetMonthYear(sheetName: string): { year: number; month: number } {
  const now = new Date();
  let year = now.getFullYear();
  let month = now.getMonth() + 1;

  const lower = sheetName.toLowerCase();
  const yearMatch = lower.match(/\b(20\d{2})\b/);
  if (yearMatch) year = Number(yearMatch[1]);

  for (const [key, mVal] of Object.entries(MONTH_MAP)) {
    if (new RegExp(`\\b${key}\\b`).test(lower)) {
      month = mVal;
      break;
    }
  }
  return { year, month };
}

/**
 * Converts Excel fractional day time (e.g. 0.395833) or raw string into clean HH:MM AM/PM
 */
export function formatExcelTime(value: unknown): string {
  if (value === null || value === undefined || value === '') return '';
  if (typeof value === 'number' && value >= 0 && value < 1) {
    const totalMinutes = Math.round(value * 24 * 60);
    const hours24 = Math.floor(totalMinutes / 60) % 24;
    const mins = totalMinutes % 60;
    const period = hours24 >= 12 ? 'PM' : 'AM';
    const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
    return `${pad2(hours12)}:${pad2(mins)} ${period}`;
  }
  return String(value).trim();
}

/**
 * Computes human-readable work duration from In Time & Out Time strings (e.g. "09:30 AM", "06:35 PM" -> "9h 05m")
 */
export function computeDurationLabel(inTime: string, outTime: string): string {
  const parseMins = (str: string): number | null => {
    const clean = str.trim().toUpperCase();
    if (!clean) return null;
    const m = clean.match(/^(\d{1,2}):(\d{2})(?::\d{2})?\s*(AM|PM)?$/);
    if (!m) return null;
    let h = Number(m[1]);
    const mins = Number(m[2]);
    const period = m[3];
    if (period === 'PM' && h < 12) h += 12;
    if (period === 'AM' && h === 12) h = 0;
    if (h > 23 || mins > 59) return null;
    return h * 60 + mins;
  };

  const start = parseMins(inTime);
  const end = parseMins(outTime);
  if (start === null || end === null) return '';
  let diff = end - start;
  if (diff <= 0) diff += 24 * 60;
  if (diff <= 0 || diff > 20 * 60) return '';
  const hours = Math.floor(diff / 60);
  const mins = diff % 60;
  return `${hours}h ${pad2(mins)}m`;
}

/**
 * Normalizes diverse attendance text/codes (English, Hindi, Hinglish, abbreviations)
 */
export function normalizeStatus(raw: unknown): AttendanceStatus {
  const val = String(raw ?? '')
    .trim()
    .toLowerCase();

  if (!val) return 'present';

  if (
    val === 'a' ||
    val === 'ab' ||
    val === '0' ||
    val === 'no' ||
    val.includes('absent') ||
    val.includes('एब्सेंट') ||
    val.includes('अनुपस्थित') ||
    val.includes('गैरहाजिर') ||
    val.includes('gair')
  ) {
    return 'absent';
  }

  if (
    val === 'hd' ||
    val === 'h' ||
    val === '0.5' ||
    val.includes('half') ||
    val.includes('हाफ') ||
    val.includes('आधा')
  ) {
    return 'half-day';
  }

  if (
    val === 'l' ||
    val === 'cl' ||
    val === 'sl' ||
    val === 'pl' ||
    val === 'el' ||
    val === 'wo' ||
    val === 'w/o' ||
    val.includes('leave') ||
    val.includes('chutti') ||
    val.includes('छुट्टी') ||
    val.includes('अवकाश') ||
    val.includes('week off') ||
    val.includes('holiday')
  ) {
    return 'leave';
  }

  if (val === 'lt' || val.includes('late') || val.includes('लेट') || val.includes('देर')) {
    return 'late';
  }

  return 'present';
}

function findMatchingHeader(headers: string[], patterns: RegExp[], exclude: Set<string> = new Set()): string {
  for (const pattern of patterns) {
    const found = headers.find((h) => !exclude.has(h) && pattern.test(h.trim().toLowerCase()));
    if (found) return found;
  }
  return '';
}

/**
 * Intelligently auto-detects Excel columns for Date, Name, Department, Status, Timing, Work Count, Work Report & Phone
 */
export function autoDetectMapping(headers: string[], allowNameFallback = true): ColumnMapping {
  const used = new Set<string>();

  const date = findMatchingHeader(headers, [
    /^(report[\s_-]*)?(attendance[\s_-]*)?date$/,
    /^(day|dt|entry[\s_-]*date|work[\s_-]*date|timestamp)$/,
    /तारीख|दिनांक/,
    /\bdate\b/,
  ]);
  if (date) used.add(date);

  const name = findMatchingHeader(
    headers,
    [
      /^(emp(loyee)?[\s_-]*)?name$/,
      /^(staff|worker|executive|editor|member|person)([\s_-]*name)?$/,
      /नाम|कर्मचारी/,
      /\bname\b/,
    ],
    used
  );
  if (name) used.add(name);

  const department = findMatchingHeader(
    headers,
    [
      /^(dept|department|team|section|site|branch|role|designation|territory)$/,
      /विभाग|टीम|साइट|पद/,
      /dept|team|site|role/,
    ],
    used
  );
  if (department) used.add(department);

  const status = findMatchingHeader(
    headers,
    [
      /^(status|attendance|att|p\/a|present\/absent|state)$/,
      /हाजिरी|स्थिति|प्रेजेंट/,
      /status|attend|present/,
    ],
    used
  );
  if (status) used.add(status);

  const inTime = findMatchingHeader(
    headers,
    [
      /^(in[\s_-]*time|check[\s_-]*in|time[\s_-]*in|login|shift[\s_-]*in|first[\s_-]*call|punch[\s_-]*in|in)$/,
      /आने का समय|इन टाइम/,
      /\bin\b.*time|check.?in|punch.?in/,
    ],
    used
  );
  if (inTime) used.add(inTime);

  const outTime = findMatchingHeader(
    headers,
    [
      /^(out[\s_-]*time|check[\s_-]*out|time[\s_-]*out|logout|shift[\s_-]*out|last[\s_-]*call|punch[\s_-]*out|out)$/,
      /जाने का समय|आउट टाइम/,
      /\bout\b.*time|check.?out|punch.?out/,
    ],
    used
  );
  if (outTime) used.add(outTime);

  const workCount = findMatchingHeader(
    headers,
    [
      /^(qty|quantity|count|total[\s_-]*work|work[\s_-]*count|output|units|videos|reels|edits|tasks[\s_-]*done|hours|total[\s_-]*hours|achieved|target)$/,
      /कितना काम|मात्रा|कुल काम/,
      /qty|quantity|count|output|units|videos|reels|hours/,
    ],
    used
  );
  if (workCount) used.add(workCount);

  const workReport = findMatchingHeader(
    headers,
    [
      /^(daily[\s_-]*)?work([\s_-]*report|[\s_-]*done|[\s_-]*summary|[\s_-]*details)?$/,
      /^(task|tasks|activity|project|remark|remarks|notes|progress|update|description|details)$/,
      /काम|वर्क|रिपोर्ट|कार्य|विवरण/,
      /work|report|task|remark|project|detail/,
    ],
    used
  );
  if (workReport) used.add(workReport);

  const phone = findMatchingHeader(
    headers,
    [
      /^(phone|mobile|whatsapp|contact|cell|mob)([\s_-]*(no|number))?$/,
      /मोबाइल|फोन|व्हाट्सएप|नंबर/,
      /phone|mobile|whatsapp|contact/,
    ],
    used
  );
  if (phone) used.add(phone);

  let resolvedName = name;
  if (!resolvedName && allowNameFallback && headers.length > 0) {
    const firstNonSr = headers.find(
      (h) => !used.has(h) && !/^(sr|s\.?no|#|id|no\.?)$/i.test(h.trim())
    );
    resolvedName = firstNonSr || '';
  }

  return {
    date,
    name: resolvedName,
    department,
    status,
    inTime,
    outTime,
    workCount,
    workReport,
    phone,
  };
}

function formatExtraCellValue(val: unknown): string {
  if (val === null || val === undefined || val === '') return '';
  if (typeof val === 'number') {
    if (val > 0 && val < 1) return formatExcelTime(val);
    return String(val);
  }
  return String(val).trim();
}

function collectExtraFields(
  raw: Record<string, unknown>,
  mapping: ColumnMapping
): ExtraField[] {
  const mappedCols = new Set(
    [
      mapping.date,
      mapping.name,
      mapping.department,
      mapping.status,
      mapping.inTime,
      mapping.outTime,
      mapping.workCount,
      mapping.workReport,
      mapping.phone,
    ].filter(Boolean)
  );

  const extras: ExtraField[] = [];
  for (const [key, value] of Object.entries(raw)) {
    if (key.startsWith('__EMPTY')) continue;
    if (mappedCols.has(key)) continue;
    if (/^(sr|s\.?no|#|no\.?)$/i.test(key.trim())) continue;
    const formatted = formatExtraCellValue(value);
    if (formatted) {
      extras.push({ label: key.trim(), value: formatted });
    }
  }
  return extras;
}

function detectMatrixDateColumns(
  headers: string[],
  sheetName: string
): { header: string; isoDate: string }[] {
  const { year, month } = detectSheetMonthYear(sheetName);
  const directDateCols: { header: string; isoDate: string }[] = [];
  const numericDayCols: { header: string; isoDate: string }[] = [];

  for (const h of headers) {
    const trimmed = h.trim();
    if (!trimmed) continue;

    const iso = parseExcelDateToIso(trimmed, year);
    if (iso) {
      directDateCols.push({ header: h, isoDate: iso });
      continue;
    }

    if (/^\d{1,2}$/.test(trimmed)) {
      const dayNum = Number(trimmed);
      if (dayNum >= 1 && dayNum <= 31) {
        const dayIso = toIsoDate(year, month, dayNum);
        if (dayIso) {
          numericDayCols.push({ header: h, isoDate: dayIso });
        }
      }
    }
  }

  if (directDateCols.length >= 3) return directDateCols;
  if (numericDayCols.length >= 5) return numericDayCols;
  return [];
}

function unpivotMatrixRows(
  rawRows: Record<string, unknown>[],
  mapping: ColumnMapping,
  dateColumns: { header: string; isoDate: string }[]
): AttendanceRow[] {
  const result: AttendanceRow[] = [];

  rawRows.forEach((raw, rowIdx) => {
    const rawName = mapping.name ? String(raw[mapping.name] ?? '').trim() : '';
    if (!rawName) return;
    if (/^(total|grand total|summary|present|absent|count)$/i.test(rawName)) return;

    const dept = mapping.department ? String(raw[mapping.department] ?? '').trim() : '';
    const phone = mapping.phone ? String(raw[mapping.phone] ?? '').replace(/[^\d+]/g, '') : '';

    dateColumns.forEach((col, colIdx) => {
      const cellVal = raw[col.header];
      const cellText = String(cellVal ?? '').trim();
      if (!cellText) return;

      let statusToken = cellText;
      let noteText = '';
      const splitMatch = cellText.match(/^([A-Za-z/ ]{1,12})\s*[-:|]\s*(.+)$/);
      if (splitMatch) {
        statusToken = splitMatch[1].trim();
        noteText = splitMatch[2].trim();
      } else if (cellText.length > 14) {
        noteText = cellText;
      }

      const fallbackWork = mapping.workReport ? String(raw[mapping.workReport] ?? '').trim() : '';

      result.push({
        id: makeId(`mx-${rowIdx}`, colIdx),
        date: col.isoDate,
        name: rawName,
        department: dept,
        status: normalizeStatus(statusToken),
        inTime: mapping.inTime ? formatExcelTime(raw[mapping.inTime]) : '',
        outTime: mapping.outTime ? formatExcelTime(raw[mapping.outTime]) : '',
        workCount: mapping.workCount ? formatExtraCellValue(raw[mapping.workCount]) : '',
        workReport: noteText || fallbackWork,
        extraFields: [],
        phone,
      });
    });
  });

  return result;
}

export function applyMappingToRows(
  rawRows: Record<string, unknown>[],
  mapping: ColumnMapping,
  defaultNameFromTab = ''
): AttendanceRow[] {
  const result: AttendanceRow[] = [];
  let lastSeenDate = '';

  rawRows.forEach((raw, idx) => {
    const rawName = mapping.name ? String(raw[mapping.name] ?? '').trim() : defaultNameFromTab;
    const rawWork = mapping.workReport ? String(raw[mapping.workReport] ?? '').trim() : '';
    const rawQty = mapping.workCount ? formatExtraCellValue(raw[mapping.workCount]) : '';
    const rawStatus = mapping.status ? raw[mapping.status] : '';
    const rawIn = mapping.inTime ? formatExcelTime(raw[mapping.inTime]) : '';
    const rawOut = mapping.outTime ? formatExcelTime(raw[mapping.outTime]) : '';
    const rawDateVal = mapping.date ? raw[mapping.date] : '';
    const extras = collectExtraFields(raw, mapping);

    // Skip completely empty rows or summary footer rows
    const hasPayload =
      rawWork || rawQty || String(rawStatus ?? '').trim() || rawIn || rawOut || extras.length > 0;
    if (!rawName && !hasPayload) return;
    if (defaultNameFromTab && !hasPayload && !String(rawDateVal ?? '').trim()) return;
    if (/^(total|grand total|summary)$/i.test(rawName)) return;

    let parsedDate = mapping.date ? parseExcelDateToIso(rawDateVal) : '';
    if (parsedDate) {
      lastSeenDate = parsedDate;
    } else if (mapping.date && !String(rawDateVal ?? '').trim() && lastSeenDate) {
      parsedDate = lastSeenDate;
    }

    // If no explicit workReport column exists, promote the longest/first extra field cleanly if needed
    const resolvedWork = rawWork;
    const resolvedStatus: AttendanceStatus = String(rawStatus ?? '').trim()
      ? normalizeStatus(rawStatus)
      : rawIn || rawOut || resolvedWork || rawQty
        ? 'present'
        : 'absent';

    const rawPhone = mapping.phone ? String(raw[mapping.phone] ?? '').replace(/[^\d+]/g, '') : '';

    result.push({
      id: makeId('row', idx),
      date: parsedDate,
      name: rawName || `Staff ${idx + 1}`,
      department: mapping.department ? String(raw[mapping.department] ?? '').trim() : '',
      status: resolvedStatus,
      inTime: rawIn,
      outTime: rawOut,
      workCount: rawQty,
      workReport: resolvedWork,
      extraFields: extras,
      phone: rawPhone,
    });
  });

  return result;
}

function readRawSheet(worksheet: XLSX.WorkSheet): {
  headers: string[];
  rawRows: Record<string, unknown>[];
} {
  const rawRows = XLSX.utils.sheet_to_json<Record<string, unknown>>(worksheet, {
    defval: '',
    raw: true,
  });

  const headerSet = new Set<string>();
  const matrix = XLSX.utils.sheet_to_json<unknown[]>(worksheet, { header: 1 });
  if (matrix.length > 0 && Array.isArray(matrix[0])) {
    matrix[0].forEach((cell) => {
      const text = String(cell ?? '').trim();
      if (text) headerSet.add(text);
    });
  }
  rawRows.forEach((row) => {
    Object.keys(row).forEach((k) => {
      if (!k.startsWith('__EMPTY')) headerSet.add(k);
    });
  });

  return { headers: Array.from(headerSet), rawRows };
}

export function extractSheetFromWorkbook(
  workbook: XLSX.WorkBook,
  sheetName: string
): Omit<ParsedExcelResult, 'workbook' | 'sheetNames'> {
  if (sheetName === ALL_STAFF_TABS_KEY) {
    return combineAllStaffTabs(workbook);
  }

  const worksheet = workbook.Sheets[sheetName];
  if (!worksheet) {
    return {
      sheetMode: 'rows',
      activeSheet: sheetName,
      headers: [],
      rawRows: [],
      mapping: {
        date: '',
        name: '',
        department: '',
        status: '',
        inTime: '',
        outTime: '',
        workCount: '',
        workReport: '',
        phone: '',
      },
      rows: [],
    };
  }

  const { headers, rawRows } = readRawSheet(worksheet);
  const mapping = autoDetectMapping(headers, true);

  const matrixDateCols = !mapping.date ? detectMatrixDateColumns(headers, sheetName) : [];
  if (matrixDateCols.length > 0) {
    const matrixRows = unpivotMatrixRows(rawRows, mapping, matrixDateCols);
    if (matrixRows.length > 0) {
      return {
        sheetMode: 'matrix',
        activeSheet: sheetName,
        headers,
        rawRows,
        mapping,
        rows: matrixRows,
      };
    }
  }

  const rows = applyMappingToRows(rawRows, mapping);

  if (!mapping.date) {
    const sheetTabDate = parseExcelDateToIso(sheetName);
    if (sheetTabDate) {
      rows.forEach((r) => {
        if (!r.date) r.date = sheetTabDate;
      });
    }
  }

  return {
    sheetMode: 'rows',
    activeSheet: sheetName,
    headers,
    rawRows,
    mapping,
    rows,
  };
}

/**
 * Combines workbooks where each sheet tab represents an individual staff member (e.g., "Devesh", "Amit", "Priya").
 */
function combineAllStaffTabs(
  workbook: XLSX.WorkBook
): Omit<ParsedExcelResult, 'workbook' | 'sheetNames'> {
  const combinedRows: AttendanceRow[] = [];
  const allHeaders = new Set<string>();
  let firstMapping: ColumnMapping = {
    date: '',
    name: '',
    department: '',
    status: '',
    inTime: '',
    outTime: '',
    workCount: '',
    workReport: '',
    phone: '',
  };

  for (const tabName of workbook.SheetNames) {
    // Skip obvious non-staff summary/dashboard/template tabs
    if (/^(summary|dashboard|master|overview|total|sheet\d+|instructions?)$/i.test(tabName.trim())) {
      continue;
    }
    if (parseExcelDateToIso(tabName)) continue;

    const ws = workbook.Sheets[tabName];
    if (!ws) continue;
    const { headers, rawRows } = readRawSheet(ws);
    if (rawRows.length === 0) continue;

    headers.forEach((h) => allHeaders.add(h));
    const mapping = autoDetectMapping(headers, false);
    if (!firstMapping.date && mapping.date) firstMapping = mapping;

    // If tab has no explicit Name column, use the tab name itself as the staff member's name!
    const tabRows = applyMappingToRows(rawRows, mapping, mapping.name ? '' : tabName.trim());
    combinedRows.push(...tabRows);
  }

  return {
    sheetMode: 'combined-staff-tabs',
    activeSheet: ALL_STAFF_TABS_KEY,
    headers: Array.from(allHeaders),
    rawRows: [],
    mapping: firstMapping,
    rows: combinedRows,
  };
}

/**
 * Detects whether a multi-sheet workbook uses one sheet tab per staff member (e.g., "Devesh", "Rahul", "Priya").
 */
function looksLikePerStaffTabWorkbook(workbook: XLSX.WorkBook): boolean {
  if (workbook.SheetNames.length < 2) return false;
  let staffLikeTabs = 0;

  for (const tabName of workbook.SheetNames) {
    if (/^(summary|dashboard|master|overview|total|sheet\d+|instructions?)$/i.test(tabName.trim())) {
      continue;
    }
    if (parseExcelDateToIso(tabName)) return false;

    const ws = workbook.Sheets[tabName];
    if (!ws) continue;
    const { headers, rawRows } = readRawSheet(ws);
    if (rawRows.length === 0) continue;
    const mapping = autoDetectMapping(headers, false);
    // Per-staff tabs typically have a Date column (or timings/work) and NO Name column
    if (!mapping.name && (mapping.date || mapping.workReport || mapping.inTime)) {
      staffLikeTabs++;
    }
  }

  return staffLikeTabs >= 2;
}

function pickBestInitialSheet(workbook: XLSX.WorkBook): string {
  const { SheetNames } = workbook;
  if (looksLikePerStaffTabWorkbook(workbook)) {
    return ALL_STAFF_TABS_KEY;
  }

  const today = getRelativeIsoDate(0);
  const datedTabs: { name: string; iso: string }[] = [];

  for (const name of SheetNames) {
    const iso = parseExcelDateToIso(name);
    if (iso) datedTabs.push({ name, iso });
  }

  const exactToday = datedTabs.find((t) => t.iso === today);
  if (exactToday) return exactToday.name;

  if (datedTabs.length > 0) {
    datedTabs.sort((a, b) => b.iso.localeCompare(a.iso));
    return datedTabs[0].name;
  }

  return SheetNames[0];
}

export function parseExcelBuffer(buffer: ArrayBuffer): ParsedExcelResult {
  const workbook = XLSX.read(buffer, { type: 'array', cellDates: false });
  const sheetNames = workbook.SheetNames;
  if (!sheetNames.length) {
    throw new Error('EMPTY_WORKBOOK');
  }
  const activeSheet = pickBestInitialSheet(workbook);
  const extracted = extractSheetFromWorkbook(workbook, activeSheet);

  return {
    workbook,
    sheetNames,
    ...extracted,
  };
}

export async function parseExcelFile(file: File): Promise<ParsedExcelResult> {
  const buffer = await file.arrayBuffer();
  return parseExcelBuffer(buffer);
}

export interface TemplatePreset {
  id: string;
  titleHi: string;
  titleEn: string;
  descHi: string;
  descEn: string;
  fileName: string;
  companyName: string;
  rows: AttendanceRow[];
}

const TODAY_DATE = getRelativeIsoDate(0);
const YESTERDAY_DATE = getRelativeIsoDate(-1);

export const TEMPLATE_PRESETS: TemplatePreset[] = [
  {
    id: 'office-daily',
    titleHi: 'ऑफिस हाजिरी और डेली वर्क रिपोर्ट',
    titleEn: 'Office Attendance & Daily Work Report',
    descHi: 'तारीख के साथ ऑफिस, अकाउंट्स, सेल्स और बैक-ऑफिस टीम की प्रेजेंट/एब्सेंट और रोज़ के काम की शीट।',
    descEn: 'Date-wise office sheet with department, attendance status, check-in/out timings, work output, daily report, and WhatsApp numbers.',
    fileName: 'Office_Daily_Attendance_Work_Report.xlsx',
    companyName: 'Sharma Enterprises — Office Team',
    rows: [
      {
        id: 'demo-1',
        date: TODAY_DATE,
        name: 'Devesh Patel',
        department: 'Video Editing',
        status: 'present',
        inTime: '09:30 AM',
        outTime: '06:35 PM',
        workCount: '4 Reels + 1 Long Video',
        workReport: 'Completed client product promo edit, color grading, and final export for YouTube.',
        extraFields: [
          { label: 'Client / Project', value: 'Brand Launch Campaign' },
          { label: 'Pending', value: 'Thumbnail review' },
        ],
        phone: '919876543201',
      },
      {
        id: 'demo-2',
        date: TODAY_DATE,
        name: 'Priya Sharma',
        department: 'Sales',
        status: 'present',
        inTime: '09:25 AM',
        outTime: '06:40 PM',
        workCount: '18 Calls · 3 Orders',
        workReport: 'Completed 18 client follow-up calls and confirmed 3 new orders ($1,850 total).',
        extraFields: [{ label: 'Revenue Closed', value: '$1,850' }],
        phone: '919876543202',
      },
      {
        id: 'demo-3',
        date: TODAY_DATE,
        name: 'Rahul Yadav',
        department: 'Operations',
        status: 'present',
        inTime: '09:40 AM',
        outTime: '06:30 PM',
        workCount: '11 Dispatches',
        workReport: 'Prepared all 11 dispatch challans and handed over shipments to transport.',
        extraFields: [{ label: 'Pending Shipments', value: '0' }],
        phone: '919876543203',
      },
      {
        id: 'demo-4',
        date: TODAY_DATE,
        name: 'Neha Patel',
        department: 'HR & Admin',
        status: 'half-day',
        inTime: '09:30 AM',
        outTime: '01:45 PM',
        workCount: '2 Interviews',
        workReport: 'Updated staff attendance sheet and scheduled 2 candidate interviews.',
        extraFields: [],
        phone: '919876543204',
      },
      {
        id: 'demo-5',
        date: TODAY_DATE,
        name: 'Deepak Kumar',
        department: 'Sales',
        status: 'absent',
        inTime: '',
        outTime: '',
        workCount: '',
        workReport: 'Absent without prior notice',
        extraFields: [],
        phone: '919876543205',
      },
      {
        id: 'demo-6',
        date: TODAY_DATE,
        name: 'Sunil Gupta',
        department: 'Accounts',
        status: 'present',
        inTime: '09:15 AM',
        outTime: '06:20 PM',
        workCount: '14 Ledgers',
        workReport: 'Completed GST billing, reconciled 14 party ledgers, and updated bank entries.',
        extraFields: [],
        phone: '919876543206',
      },
      {
        id: 'demo-7',
        date: TODAY_DATE,
        name: 'Pooja Singh',
        department: 'Design',
        status: 'leave',
        inTime: '',
        outTime: '',
        workCount: '',
        workReport: 'Approved personal leave',
        extraFields: [],
        phone: '919876543207',
      },
      {
        id: 'demo-8',
        date: TODAY_DATE,
        name: 'Vikas Mehta',
        department: 'Operations',
        status: 'late',
        inTime: '10:25 AM',
        outTime: '06:50 PM',
        workCount: '9 Trackings',
        workReport: 'Updated pending courier tracking and verified vendor payment statuses.',
        extraFields: [],
        phone: '919876543208',
      },
      // Yesterday's rows
      {
        id: 'demo-prev-1',
        date: YESTERDAY_DATE,
        name: 'Devesh Patel',
        department: 'Video Editing',
        status: 'present',
        inTime: '09:20 AM',
        outTime: '06:30 PM',
        workCount: '3 Reels + 2 Shorts',
        workReport: 'Edited 3 Instagram reels and 2 YouTube shorts with captions and SFX.',
        extraFields: [{ label: 'Client / Project', value: 'Weekly Social Pack' }],
        phone: '919876543201',
      },
      {
        id: 'demo-prev-2',
        date: YESTERDAY_DATE,
        name: 'Priya Sharma',
        department: 'Sales',
        status: 'present',
        inTime: '09:30 AM',
        outTime: '06:45 PM',
        workCount: '12 Quotations',
        workReport: 'Sent 12 quotations and closed 2 repeat client renewals.',
        extraFields: [],
        phone: '919876543202',
      },
      {
        id: 'demo-prev-3',
        date: YESTERDAY_DATE,
        name: 'Rahul Yadav',
        department: 'Operations',
        status: 'present',
        inTime: '09:35 AM',
        outTime: '06:30 PM',
        workCount: '8 Shipments',
        workReport: 'Coordinated 8 outward shipments and updated warehouse register.',
        extraFields: [],
        phone: '919876543203',
      },
    ],
  },
  {
    id: 'site-factory',
    titleHi: 'फैक्ट्री / कंस्ट्रक्शन साइट शिफ्ट रिपोर्ट',
    titleEn: 'Factory & Construction Site Shift Report',
    descHi: 'सुपरवाइजर, मशीन ऑपरेटर और लेबर टीम की रोज़ की हाजिरी और प्रोडक्शन/साइट प्रोग्रेस के लिए।',
    descEn: 'Track shift attendance, section assignments, machine output, and site completion notes.',
    fileName: 'Site_Shift_Daily_Report.xlsx',
    companyName: 'Plant Unit-2 — Production Shift A',
    rows: [
      {
        id: 'site-1',
        date: TODAY_DATE,
        name: 'Ramesh Chauhan',
        department: 'Production Line A',
        status: 'present',
        inTime: '08:00 AM',
        outTime: '05:00 PM',
        workCount: '420 Units',
        workReport: 'Completed 420 units on Machine #1 and #2 with zero rejections.',
        extraFields: [],
        phone: '919811223301',
      },
      {
        id: 'site-2',
        date: TODAY_DATE,
        name: 'Manoj Tiwari',
        department: 'Quality Check',
        status: 'present',
        inTime: '08:05 AM',
        outTime: '05:10 PM',
        workCount: 'Batch #408',
        workReport: 'Completed QA inspection for Batch #408; all parameters passed.',
        extraFields: [],
        phone: '919811223302',
      },
      {
        id: 'site-3',
        date: TODAY_DATE,
        name: 'Sandeep Rathore',
        department: 'Packing',
        status: 'present',
        inTime: '08:00 AM',
        outTime: '05:00 PM',
        workCount: '35 Cartons',
        workReport: 'Finished packing 35 cartons and completed barcode labeling.',
        extraFields: [],
        phone: '919811223303',
      },
      {
        id: 'site-4',
        date: TODAY_DATE,
        name: 'Ajay Paswan',
        department: 'Maintenance',
        status: 'absent',
        inTime: '',
        outTime: '',
        workCount: '',
        workReport: 'Absent',
        extraFields: [],
        phone: '919811223304',
      },
      {
        id: 'site-5',
        date: TODAY_DATE,
        name: 'Rohit Prajapati',
        department: 'Production Line B',
        status: 'half-day',
        inTime: '08:00 AM',
        outTime: '12:30 PM',
        workCount: '190 Units',
        workReport: 'Produced 190 units in morning shift; left at noon for medical appointment.',
        extraFields: [],
        phone: '919811223305',
      },
    ],
  },
  {
    id: 'field-sales',
    titleHi: 'फील्ड सेल्स और मार्केट विज़िट रिपोर्ट',
    titleEn: 'Field Sales & Market Visit Report',
    descHi: 'सेल्स टीम की विज़िट, नए ऑर्डर, कलेक्शन और डेली हाजिरी को WhatsApp पर भेजने के लिए।',
    descEn: 'Capture sales executive territory attendance, client visits, orders booked, and payment collections.',
    fileName: 'Field_Sales_Daily_Report.xlsx',
    companyName: 'West Zone Sales Team',
    rows: [
      {
        id: 'sales-1',
        date: TODAY_DATE,
        name: 'Karan Joshi',
        department: 'North Zone',
        status: 'present',
        inTime: '09:45 AM',
        outTime: '07:00 PM',
        workCount: '9 Dealer Visits',
        workReport: 'Completed 9 dealer visits, booked new orders, and collected pending payments.',
        extraFields: [],
        phone: '919822334401',
      },
      {
        id: 'sales-2',
        date: TODAY_DATE,
        name: 'Ankita Deshmukh',
        department: 'Central Zone',
        status: 'present',
        inTime: '09:30 AM',
        outTime: '06:45 PM',
        workCount: '7 Outlets · 2 Onboarded',
        workReport: 'Visited 7 retail outlets and onboarded 2 new distributors.',
        extraFields: [],
        phone: '919822334402',
      },
      {
        id: 'sales-3',
        date: TODAY_DATE,
        name: 'Gaurav Mishra',
        department: 'South Zone',
        status: 'leave',
        inTime: '',
        outTime: '',
        workCount: '',
        workReport: 'Sick leave',
        extraFields: [],
        phone: '919822334403',
      },
      {
        id: 'sales-4',
        date: TODAY_DATE,
        name: 'Nikhil Soni',
        department: 'East Zone',
        status: 'present',
        inTime: '10:00 AM',
        outTime: '07:15 PM',
        workCount: '11 Shops · 4 Orders',
        workReport: 'Visited 11 shops, booked 4 repeat orders, and cleared 3 pending invoices.',
        extraFields: [],
        phone: '919822334404',
      },
    ],
  },
];

const STATUS_EXPORT_LABEL: Record<AttendanceStatus, string> = {
  present: 'Present',
  absent: 'Absent',
  'half-day': 'Half Day',
  leave: 'Leave',
  late: 'Late',
};

export function exportRowsToExcel(rows: AttendanceRow[], fileName: string): void {
  const sheetData = rows.map((r, idx) => {
    const base: Record<string, string | number> = {
      'Sr. No.': idx + 1,
      Date: r.date || getRelativeIsoDate(0),
      'Employee Name': r.name,
      Department: r.department,
      Status: STATUS_EXPORT_LABEL[r.status],
      'In Time': r.inTime,
      'Out Time': r.outTime,
      'Work Output / Qty': r.workCount,
      'Daily Work Report': r.workReport,
      'WhatsApp Number': r.phone,
    };
    r.extraFields.forEach((ef) => {
      if (!(ef.label in base)) base[ef.label] = ef.value;
    });
    return base;
  });

  const worksheet = XLSX.utils.json_to_sheet(sheetData);
  worksheet['!cols'] = [
    { wch: 8 },
    { wch: 13 },
    { wch: 22 },
    { wch: 18 },
    { wch: 12 },
    { wch: 12 },
    { wch: 12 },
    { wch: 20 },
    { wch: 48 },
    { wch: 16 },
  ];

  const workbook = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(workbook, worksheet, 'Daily Report');
  XLSX.writeFile(workbook, fileName.endsWith('.xlsx') ? fileName : `${fileName}.xlsx`);
}
