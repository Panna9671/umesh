import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Building2,
  Check,
  CheckCheck,
  Copy,
  Download,
  Image as ImageIcon,
  Loader2,
  MessageSquareText,
  Pencil,
  RotateCcw,
  Send,
  Share2,
  Users,
} from 'lucide-react';
import {
  AttendanceRow,
  MessageLanguage,
  Recipient,
  ReportConfig,
  ReportFormat,
  UILanguage,
  WhatsAppBusinessSendResultItem,
} from '../types';
import { getT } from '../utils/i18n';
import { renderReportCardCanvas } from '../utils/reportCardCanvas';
import {
  buildWhatsAppUrl,
  generateWhatsAppMessage,
  normalizeWhatsAppPhone,
} from '../utils/whatsappFormatter';

interface WhatsAppComposerProps {
  lang: UILanguage;
  rows: AttendanceRow[];
  departments: string[];
  config: ReportConfig;
  recipients: Recipient[];
  selectedRecipientId: string;
  customPhone: string;
  waBusinessConfigured: boolean;
  onChangeConfig: (patch: Partial<ReportConfig>) => void;
  onSelectRecipientId: (id: string) => void;
  onChangeCustomPhone: (phone: string) => void;
  onLogSentReport: (recipientLabel: string, messageText: string) => void;
  onSendViaBusinessApi: (
    phones: string[],
    message: string
  ) => Promise<{
    sentCount: number;
    failedCount: number;
    results: WhatsAppBusinessSendResultItem[];
    error?: string;
  }>;
  onOpenBusinessSettings: () => void;
}

/**
 * Safely renders WhatsApp *bold* and _italic_ inline syntax using React elements (no raw HTML)
 */
function renderWhatsAppFormattedLine(line: string, lineIdx: number): React.ReactNode {
  if (!line) return <br key={lineIdx} />;
  const tokens = line.split(/(\*[^*]+\*|_[^_]+_)/g);
  return (
    <div key={lineIdx} className="leading-[1.45] break-words">
      {tokens.map((token, i) => {
        if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
          return (
            <strong key={i} className="font-semibold text-slate-900">
              {token.slice(1, -1)}
            </strong>
          );
        }
        if (token.startsWith('_') && token.endsWith('_') && token.length > 2) {
          return (
            <em key={i} className="italic text-slate-700">
              {token.slice(1, -1)}
            </em>
          );
        }
        return <span key={i}>{token}</span>;
      })}
    </div>
  );
}

export function WhatsAppComposer({
  lang,
  rows,
  departments,
  config,
  recipients,
  selectedRecipientId,
  customPhone,
  waBusinessConfigured,
  onChangeConfig,
  onSelectRecipientId,
  onChangeCustomPhone,
  onLogSentReport,
  onSendViaBusinessApi,
  onOpenBusinessSettings,
}: WhatsAppComposerProps) {
  const t = getT(lang);
  const [previewTab, setPreviewTab] = useState<'text' | 'image'>('text');
  const [copied, setCopied] = useState(false);
  const [imageCopied, setImageCopied] = useState(false);
  const [isEditingText, setIsEditingText] = useState(false);
  const [manualText, setManualText] = useState<string | null>(null);
  const [cardPreviewUrl, setCardPreviewUrl] = useState<string>('');
  const [isSendingApi, setIsSendingApi] = useState(false);
  const [apiFeedback, setApiFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const autoMessageText = useMemo(() => generateWhatsAppMessage(rows, config), [rows, config]);
  const messageText = manualText !== null ? manualText : autoMessageText;

  // Render crisp PNG preview whenever image tab is active and data/config changes
  useEffect(() => {
    if (previewTab !== 'image') return;
    const canvas = renderReportCardCanvas(rows, config);
    setCardPreviewUrl(canvas.toDataURL('image/png'));
  }, [previewTab, rows, config]);

  const activeRecipient = recipients.find((r) => r.id === selectedRecipientId) || null;
  const targetPhone = activeRecipient ? activeRecipient.phone : customPhone;
  const normalizedPhone = normalizeWhatsAppPhone(targetPhone);
  const hasValidDirectPhone = normalizedPhone.length >= 10;

  const directUrl = buildWhatsAppUrl(messageText, normalizedPhone);
  const groupUrl = buildWhatsAppUrl(messageText);

  const nowTime = useMemo(() => {
    const now = new Date();
    return now.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', hour12: true });
  }, []);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(messageText);
    } catch {
      const el = document.createElement('textarea');
      el.value = messageText;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopied(true);
    onLogSentReport(lang === 'hi' ? 'कॉपी किया गया' : 'Copied to Clipboard', messageText);
    setTimeout(() => setCopied(false), 2200);
  };

  const handleDirectApiSend = async () => {
    if (!hasValidDirectPhone || isSendingApi) return;
    setIsSendingApi(true);
    setApiFeedback(null);
    try {
      const outcome = await onSendViaBusinessApi([normalizedPhone], messageText);
      if (outcome.sentCount > 0) {
        setApiFeedback({
          ok: true,
          text:
            lang === 'hi'
              ? `WhatsApp Business API से +${normalizedPhone} पर भेज दिया गया।`
              : `Delivered via WhatsApp Business API to +${normalizedPhone}.`,
        });
      } else {
        const firstErr = outcome.results[0]?.error || outcome.error || 'Delivery failed';
        setApiFeedback({ ok: false, text: firstErr });
      }
    } finally {
      setIsSendingApi(false);
    }
  };

  const handleDownloadCardPng = () => {
    const canvas = renderReportCardCanvas(rows, config);
    const link = document.createElement('a');
    link.download = `Daily_Report_${config.reportDate || 'today'}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
    onLogSentReport(lang === 'hi' ? 'रिपोर्ट कार्ड (PNG)' : 'Report Card (PNG)', messageText);
  };

  const handleCopyCardPng = async () => {
    const canvas = renderReportCardCanvas(rows, config);
    canvas.toBlob(async (blob) => {
      if (!blob) return;
      try {
        if (typeof ClipboardItem !== 'undefined' && navigator.clipboard?.write) {
          await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
          setImageCopied(true);
          onLogSentReport(
            lang === 'hi' ? 'रिपोर्ट कार्ड कॉपी' : 'Report Card Image Copied',
            messageText
          );
          setTimeout(() => setImageCopied(false), 2200);
          return;
        }
      } catch {
        // Fallback to download if clipboard image write is blocked in iframe
      }
      handleDownloadCardPng();
    }, 'image/png');
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        await navigator.share({
          title: config.companyName || 'Daily Report',
          text: messageText,
        });
        onLogSentReport(lang === 'hi' ? 'शेयर किया गया' : 'Shared via Device', messageText);
      } catch {
        // User cancelled share sheet
      }
    }
  };

  const formatOptions: { id: ReportFormat; label: string }[] = [
    { id: 'full', label: t.formatFull },
    { id: 'summary-absent', label: t.formatSummaryAbsent },
    { id: 'work-only', label: t.formatWorkOnly },
  ];

  const langOptions: { id: MessageLanguage; label: string }[] = [
    { id: 'en', label: 'English' },
    { id: 'hinglish', label: 'Hinglish' },
    { id: 'hi', label: 'हिंदी' },
  ];

  return (
    <aside className="bg-white border border-slate-200 rounded-xl overflow-hidden flex flex-col">
      {/* Header + Text/Image Mode Switcher */}
      <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between gap-2">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={previewTab === 'text'}
            onClick={() => setPreviewTab('text')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              previewTab === 'text'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            {t.tabWaText}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={previewTab === 'image'}
            onClick={() => setPreviewTab('image')}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              previewTab === 'image'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <ImageIcon className="h-3.5 w-3.5" />
            {t.tabWaImage}
          </button>
        </div>

        <span className="text-xs font-mono tabular-nums text-slate-400">
          {messageText.length} chars
        </span>
      </div>

      {/* Controls */}
      <div className="p-5 space-y-4 border-b border-slate-200">
        {/* Company Name & Report Date */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.companyLabel}
            </label>
            <input
              type="text"
              value={config.companyName}
              onChange={(e) => onChangeConfig({ companyName: e.target.value })}
              className="w-full text-sm text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.dateLabel}
            </label>
            <input
              type="date"
              value={config.reportDate}
              onChange={(e) => onChangeConfig({ reportDate: e.target.value })}
              className="w-full text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {/* Report Format Segmented Control */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1.5">
            {t.formatLabel}
          </label>
          <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
            {formatOptions.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => onChangeConfig({ format: opt.id })}
                className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap truncate ${
                  config.format === opt.id
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Message Language + Department Scope */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              {t.msgLangLabel}
            </label>
            <div className="grid grid-cols-3 gap-1 p-1 bg-slate-100 rounded-lg">
              {langOptions.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => onChangeConfig({ messageLanguage: opt.id })}
                  className={`px-2 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                    config.messageLanguage === opt.id
                      ? 'bg-white text-slate-900 shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              {t.deptFilterLabel}
            </label>
            <select
              value={config.departmentFilter}
              onChange={(e) => onChangeConfig({ departmentFilter: e.target.value })}
              className="w-full text-sm text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-1.5 h-[36px] focus:outline-none focus:border-emerald-600"
            >
              <option value="ALL">{t.allDepartments}</option>
              {departments.map((dept) => (
                <option key={dept} value={dept}>
                  {dept}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Section Checkboxes */}
        <div>
          <span className="block text-xs font-medium text-slate-600 mb-2">{t.sectionsLabel}</span>
          <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-xs text-slate-700">
            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeSummary}
                disabled={config.format === 'work-only'}
                onChange={(e) => onChangeConfig({ includeSummary: e.target.checked })}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>{t.incSummary}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includePresentList}
                disabled={config.format !== 'full'}
                onChange={(e) => onChangeConfig({ includePresentList: e.target.checked })}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>{t.incPresent}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeAbsentList}
                disabled={config.format === 'work-only'}
                onChange={(e) => onChangeConfig({ includeAbsentList: e.target.checked })}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>{t.incAbsent}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeWorkDetails}
                disabled={config.format === 'summary-absent'}
                onChange={(e) => onChangeConfig({ includeWorkDetails: e.target.checked })}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>{t.incWork}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeTimings}
                onChange={(e) => onChangeConfig({ includeTimings: e.target.checked })}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>{t.incTimings}</span>
            </label>

            <label className="inline-flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={config.includeEmojis}
                onChange={(e) => onChangeConfig({ includeEmojis: e.target.checked })}
                className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
              />
              <span>{t.incEmojis}</span>
            </label>
          </div>
        </div>

        {/* Optional Note & Footer Signature */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.noteLabel}
            </label>
            <input
              type="text"
              value={config.customNote}
              onChange={(e) => onChangeConfig({ customNote: e.target.value })}
              placeholder={t.notePlaceholder}
              className="w-full text-sm text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.signatureLabel}
            </label>
            <input
              type="text"
              value={config.footerSignature}
              onChange={(e) => onChangeConfig({ footerSignature: e.target.value })}
              placeholder={t.signaturePlaceholder}
              className="w-full text-sm text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>
      </div>

      {/* Preview Viewport: WhatsApp Text OR Visual PNG Report Card */}
      {previewTab === 'text' ? (
        <div className="wa-chat-canvas p-4 border-b border-slate-200">
          <div className="flex items-center justify-end gap-2 mb-2">
            {manualText !== null && (
              <button
                type="button"
                onClick={() => {
                  setManualText(null);
                  setIsEditingText(false);
                }}
                className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white/90 hover:bg-white rounded-md border border-slate-200"
              >
                <RotateCcw className="h-3 w-3" />
                {t.resetTextBtn}
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (!isEditingText && manualText === null) {
                  setManualText(autoMessageText);
                }
                setIsEditingText((prev) => !prev);
              }}
              className="inline-flex items-center gap-1 px-2 py-1 text-[11px] font-medium text-slate-700 bg-white/90 hover:bg-white rounded-md border border-slate-200"
            >
              <Pencil className="h-3 w-3" />
              {isEditingText ? (lang === 'hi' ? 'प्रीव्यू देखें' : 'Preview') : t.editTextBtn}
            </button>
          </div>

          {isEditingText ? (
            <textarea
              rows={13}
              value={messageText}
              onChange={(e) => setManualText(e.target.value)}
              className="w-full p-3 text-[13px] leading-relaxed bg-white text-slate-900 border border-slate-300 rounded-xl focus:outline-none focus:border-emerald-600 font-sans"
            />
          ) : (
            <div className="max-h-[340px] overflow-y-auto">
              <div className="ml-auto max-w-[96%] bg-[#DCF8C6] text-slate-900 rounded-xl rounded-tr-xs px-3.5 py-2.5 shadow-xs text-[13px]">
                <div className="space-y-0.5">
                  {messageText.split('\n').map((line, i) => renderWhatsAppFormattedLine(line, i))}
                </div>
                <div className="mt-1.5 flex items-center justify-end gap-1 text-[10px] font-mono tabular-nums text-slate-500">
                  <span>{nowTime}</span>
                  <CheckCheck className="h-3.5 w-3.5 text-sky-600" />
                </div>
              </div>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-slate-100 p-4 border-b border-slate-200 max-h-[420px] overflow-y-auto">
          {cardPreviewUrl ? (
            <img
              src={cardPreviewUrl}
              alt="Daily Attendance and Work Report Card"
              referrerPolicy="no-referrer"
              className="w-full h-auto rounded-lg border border-slate-200 bg-white shadow-xs"
            />
          ) : (
            <div className="py-12 text-center text-xs text-slate-500">Rendering report card...</div>
          )}
        </div>
      )}

      {/* Delivery Controls */}
      {previewTab === 'text' ? (
        <div className="p-5 space-y-3.5 bg-white">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1.5">
              {t.recipientLabel}
            </label>
            <div className="space-y-2">
              {recipients.length > 0 && (
                <select
                  value={selectedRecipientId}
                  onChange={(e) => onSelectRecipientId(e.target.value)}
                  className="w-full text-sm text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-600"
                >
                  <option value="CUSTOM">
                    {lang === 'hi' ? 'नया नंबर टाइप करें...' : 'Type a phone number...'}
                  </option>
                  {recipients.map((rec) => (
                    <option key={rec.id} value={rec.id}>
                      {rec.name} ({rec.role || rec.phone})
                    </option>
                  ))}
                </select>
              )}

              {selectedRecipientId === 'CUSTOM' && (
                <div className="flex items-center">
                  <span className="inline-flex items-center px-3 py-2 text-sm font-mono text-slate-600 bg-slate-50 border border-r-0 border-slate-200 rounded-l-lg">
                    +91
                  </span>
                  <input
                    type="tel"
                    value={customPhone}
                    onChange={(e) => onChangeCustomPhone(e.target.value)}
                    placeholder={t.customNumberPlaceholder}
                    className="flex-1 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-r-lg px-3 py-2 placeholder:font-sans placeholder:text-slate-400 focus:outline-none focus:border-emerald-600"
                  />
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2 pt-1">
            {waBusinessConfigured && hasValidDirectPhone && (
              <button
                type="button"
                onClick={handleDirectApiSend}
                disabled={isSendingApi}
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 rounded-lg transition-colors whitespace-nowrap"
              >
                {isSendingApi ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Building2 className="h-4 w-4" />
                )}
                {isSendingApi
                  ? lang === 'hi'
                    ? 'WhatsApp Business से भेजा जा रहा है...'
                    : 'Sending via WhatsApp Business...'
                  : lang === 'hi'
                    ? 'WhatsApp Business API से भेजें'
                    : 'Send via WhatsApp Business API'}
              </button>
            )}

            {apiFeedback && (
              <div
                role={apiFeedback.ok ? 'status' : 'alert'}
                className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
                  apiFeedback.ok
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-red-50 border-red-200 text-red-700'
                }`}
              >
                {apiFeedback.ok ? (
                  <Check className="h-3.5 w-3.5 shrink-0" />
                ) : (
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                )}
                <span>{apiFeedback.text}</span>
              </div>
            )}

            {hasValidDirectPhone ? (
              <a
                href={directUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onLogSentReport(
                    activeRecipient
                      ? `${activeRecipient.name} (+${normalizedPhone})`
                      : `+${normalizedPhone}`,
                    messageText
                  )
                }
                className={`w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap ${
                  waBusinessConfigured
                    ? 'text-slate-800 bg-white border border-slate-200 hover:bg-slate-50'
                    : 'text-white bg-emerald-700 hover:bg-emerald-800'
                }`}
              >
                <Send className="h-4 w-4" />
                {t.sendDirectBtn}
              </a>
            ) : (
              <a
                href={groupUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() =>
                  onLogSentReport(
                    lang === 'hi' ? 'WhatsApp ग्रुप / चैट' : 'WhatsApp Group / Chat',
                    messageText
                  )
                }
                className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
              >
                <Send className="h-4 w-4" />
                {t.sendGroupBtn}
              </a>
            )}

            <div className="grid grid-cols-2 gap-2">
              {hasValidDirectPhone && (
                <a
                  href={groupUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() =>
                    onLogSentReport(
                      lang === 'hi' ? 'WhatsApp ग्रुप / चैट' : 'WhatsApp Group / Chat',
                      messageText
                    )
                  }
                  className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Users className="h-3.5 w-3.5 text-slate-500" />
                  {lang === 'hi' ? 'ग्रुप में भेजें' : 'Send to Group'}
                </a>
              )}

              <button
                type="button"
                onClick={handleCopy}
                className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
                  hasValidDirectPhone ? '' : 'col-span-2'
                } ${
                  copied
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5" />
                ) : (
                  <Copy className="h-3.5 w-3.5 text-slate-500" />
                )}
                {copied ? t.copiedBtn : t.copyBtn}
              </button>

              {typeof navigator !== 'undefined' && typeof navigator.share === 'function' && (
                <button
                  type="button"
                  onClick={handleNativeShare}
                  className="col-span-2 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                >
                  <Share2 className="h-3.5 w-3.5 text-slate-500" />
                  {t.shareBtn}
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 pt-1 border-t border-slate-100">
            <p className="text-[11px] leading-relaxed text-slate-500">{t.whatsappTip}</p>
            <button
              type="button"
              onClick={onOpenBusinessSettings}
              className="text-[11px] font-semibold text-emerald-700 hover:text-emerald-800 whitespace-nowrap shrink-0"
            >
              {waBusinessConfigured
                ? lang === 'hi'
                  ? 'API ब्रॉडकास्ट →'
                  : 'API Broadcast →'
                : lang === 'hi'
                  ? 'Business API जोड़ें →'
                  : 'Connect Business API →'}
            </button>
          </div>
        </div>
      ) : (
        <div className="p-5 space-y-3 bg-white">
          <button
            type="button"
            onClick={handleDownloadCardPng}
            className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Download className="h-4 w-4" />
            {t.downloadPngBtn}
          </button>

          <button
            type="button"
            onClick={handleCopyCardPng}
            className={`w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap ${
              imageCopied
                ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
            }`}
          >
            {imageCopied ? (
              <Check className="h-3.5 w-3.5" />
            ) : (
              <Copy className="h-3.5 w-3.5 text-slate-500" />
            )}
            {imageCopied ? t.copiedPngBtn : t.copyPngBtn}
          </button>

          <p className="text-[11px] leading-relaxed text-slate-500">{t.imageTip}</p>
        </div>
      )}
    </aside>
  );
}
