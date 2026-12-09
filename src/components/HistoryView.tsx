import { useState } from 'react';
import { Check, Copy, Send, Trash2 } from 'lucide-react';
import { SentReportHistory, UILanguage } from '../types';
import { getT } from '../utils/i18n';
import { buildWhatsAppUrl } from '../utils/whatsappFormatter';

interface HistoryViewProps {
  lang: UILanguage;
  history: SentReportHistory[];
  onDeleteItem: (id: string) => void;
  onClearHistory: () => void;
}

export function HistoryView({
  lang,
  history,
  onDeleteItem,
  onClearHistory,
}: HistoryViewProps) {
  const t = getT(lang);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [expandedId, setExpandedId] = useState<string | null>(history[0]?.id ?? null);

  const handleCopy = async (item: SentReportHistory) => {
    try {
      await navigator.clipboard.writeText(item.messageText);
    } catch {
      const el = document.createElement('textarea');
      el.value = item.messageText;
      document.body.appendChild(el);
      el.select();
      document.execCommand('copy');
      document.body.removeChild(el);
    }
    setCopiedId(item.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">{t.historyTitle}</h1>
          <p className="text-sm text-slate-500 mt-1">{t.historySubtitle}</p>
        </div>
        {history.length > 0 && (
          <button
            type="button"
            onClick={onClearHistory}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-600 hover:text-red-600 border border-slate-200 bg-white rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
          >
            <Trash2 className="h-3.5 w-3.5" />
            {t.clearHistory}
          </button>
        )}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {history.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-500">{t.noHistory}</div>
        ) : (
          <div className="divide-y divide-slate-200">
            {history.map((item) => {
              const isExpanded = expandedId === item.id;
              const resendUrl = buildWhatsAppUrl(item.messageText);
              const sentDateFormatted = new Date(item.sentAt).toLocaleString(
                lang === 'hi' ? 'hi-IN' : 'en-IN',
                { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' }
              );

              return (
                <div key={item.id} className="p-4 sm:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="min-w-0">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="text-left group"
                      >
                        <h3 className="text-sm font-semibold text-slate-900 group-hover:text-emerald-700 transition-colors">
                          {item.companyName} — {item.reportDate}
                        </h3>
                      </button>
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500 mt-1">
                        <span>{item.recipientLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">{sentDateFormatted}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums text-emerald-700">
                          {item.presentCount} {t.present}
                        </span>
                        <span aria-hidden="true">/</span>
                        <span className="font-mono tabular-nums text-red-600">
                          {item.absentCount} {t.absent}
                        </span>
                        <span aria-hidden="true">/</span>
                        <span className="font-mono tabular-nums text-slate-600">
                          {item.totalCount} {lang === 'hi' ? 'कुल' : 'Total'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => setExpandedId(isExpanded ? null : item.id)}
                        className="px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:text-slate-900"
                      >
                        {isExpanded
                          ? lang === 'hi'
                            ? 'छुपाएं'
                            : 'Hide'
                          : lang === 'hi'
                            ? 'मैसेज देखें'
                            : 'View Message'}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCopy(item)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                      >
                        {copiedId === item.id ? (
                          <Check className="h-3.5 w-3.5 text-emerald-700" />
                        ) : (
                          <Copy className="h-3.5 w-3.5 text-slate-500" />
                        )}
                        {copiedId === item.id ? t.copiedBtn : t.copyBtn}
                      </button>

                      <a
                        href={resendUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                      >
                        <Send className="h-3.5 w-3.5" />
                        {lang === 'hi' ? 'दोबारा भेजें' : 'Resend'}
                      </a>

                      <button
                        type="button"
                        onClick={() => onDeleteItem(item.id)}
                        aria-label="Delete history item"
                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </div>

                  {isExpanded && (
                    <pre className="mt-3 p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed text-slate-800 whitespace-pre-wrap font-sans overflow-x-auto">
                      {item.messageText}
                    </pre>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
