import { useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  Send,
  ShieldCheck,
} from 'lucide-react';
import {
  Recipient,
  UILanguage,
  WhatsAppBusinessAccountInfo,
  WhatsAppBusinessSendResultItem,
  WhatsAppBusinessStatus,
} from '../types';
import { normalizeWhatsAppPhone } from '../utils/whatsappFormatter';

interface WhatsAppBusinessViewProps {
  lang: UILanguage;
  status: WhatsAppBusinessStatus | null;
  isCheckingStatus: boolean;
  recipients: Recipient[];
  currentMessage: string;
  onRefreshStatus: () => void;
  onSendViaApi: (
    phones: string[],
    message: string
  ) => Promise<{
    sentCount: number;
    failedCount: number;
    results: WhatsAppBusinessSendResultItem[];
    error?: string;
  }>;
}

export function WhatsAppBusinessView({
  lang,
  status,
  isCheckingStatus,
  recipients,
  currentMessage,
  onRefreshStatus,
  onSendViaApi,
}: WhatsAppBusinessViewProps) {
  const isHi = lang === 'hi';
  const [selectedIds, setSelectedIds] = useState<string[]>(() =>
    recipients.filter((r) => r.isDefault).map((r) => r.id)
  );
  const [extraPhone, setExtraPhone] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [sendResults, setSendResults] = useState<WhatsAppBusinessSendResultItem[]>([]);

  const [isTesting, setIsTesting] = useState(false);
  const [accountInfo, setAccountInfo] = useState<WhatsAppBusinessAccountInfo | null>(null);
  const [testError, setTestError] = useState<string | null>(null);

  const toggleRecipient = (id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const selectAllRecipients = () => {
    if (selectedIds.length === recipients.length) {
      setSelectedIds([]);
    } else {
      setSelectedIds(recipients.map((r) => r.id));
    }
  };

  const handleTestConnection = async () => {
    setIsTesting(true);
    setTestError(null);
    setAccountInfo(null);
    try {
      const res = await fetch('/api/whatsapp-business/test-connection', {
        method: 'POST',
      });
      const data = (await res.json()) as WhatsAppBusinessAccountInfo & { error?: string };
      if (!res.ok) {
        setTestError(data.error || 'Could not verify WhatsApp Business account.');
        return;
      }
      setAccountInfo(data);
    } catch {
      setTestError('Network error verifying WhatsApp Business account.');
    } finally {
      setIsTesting(false);
    }
  };

  const handleBroadcast = async () => {
    setSendError(null);
    setSendResults([]);

    const phones: string[] = [];
    recipients.forEach((rec) => {
      if (selectedIds.includes(rec.id)) {
        const clean = normalizeWhatsAppPhone(rec.phone);
        if (clean.length >= 10) phones.push(clean);
      }
    });

    if (extraPhone.trim()) {
      const cleanExtra = normalizeWhatsAppPhone(extraPhone);
      if (cleanExtra.length >= 10) phones.push(cleanExtra);
    }

    if (phones.length === 0) {
      setSendError(
        isHi
          ? 'कम से कम एक संपर्क चुनें या 10 अंकों का WhatsApp नंबर दर्ज करें।'
          : 'Select at least one saved contact or enter a 10-digit WhatsApp number.'
      );
      return;
    }

    setIsSending(true);
    try {
      const outcome = await onSendViaApi(phones, currentMessage);
      if (outcome.error) {
        setSendError(outcome.error);
      }
      setSendResults(outcome.results);
    } finally {
      setIsSending(false);
    }
  };

  const configured = Boolean(status?.configured);

  return (
    <div className="space-y-6 max-w-4xl">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-900">
            {isHi ? 'WhatsApp Business Cloud API कनेक्शन' : 'WhatsApp Business Cloud API'}
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            {isHi
              ? 'अपने आधिकारिक Meta WhatsApp Business अकाउंट से सीधे एक या एक साथ कई नंबरों पर डेली रिपोर्ट भेजें।'
              : 'Send your daily report directly to one or multiple recipients through the official Meta WhatsApp Business Cloud API.'}
          </p>
        </div>

        <button
          type="button"
          onClick={onRefreshStatus}
          disabled={isCheckingStatus}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isCheckingStatus ? 'animate-spin' : ''}`} />
          {isHi ? 'स्टेटस जांचें' : 'Check Connection'}
        </button>
      </div>

      {/* Server Configuration Summary */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-sm font-semibold text-slate-900">
              {isHi ? 'कनेक्शन स्थिति' : 'Server Configuration'}
            </h2>
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-500">
              <span className={`font-semibold ${configured ? 'text-emerald-700' : 'text-amber-700'}`}>
                {configured
                  ? isHi
                    ? 'कनेक्टेड (सीक्रेट्स कॉन्फ़िगर हैं)'
                    : 'Configured on server'
                  : isHi
                    ? 'सेटअप बाकी है'
                    : 'Not configured yet'}
              </span>
              {configured && status?.phoneNumberIdMasked && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    Phone ID: {status.phoneNumberIdMasked}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono">{status.apiVersion}</span>
                </>
              )}
            </div>
          </div>

          {configured && (
            <button
              type="button"
              onClick={handleTestConnection}
              disabled={isTesting}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap self-start sm:self-auto"
            >
              {isTesting ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <ShieldCheck className="h-3.5 w-3.5 text-emerald-700" />
              )}
              {isHi ? 'अकाउंट वेरिफाई करें' : 'Verify Business Account'}
            </button>
          )}
        </div>

        {accountInfo && (
          <div className="p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900 flex flex-wrap items-center gap-x-3 gap-y-1">
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <CheckCircle2 className="h-4 w-4 text-emerald-700" />
              {accountInfo.verifiedName}
            </span>
            {accountInfo.displayPhoneNumber && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">{accountInfo.displayPhoneNumber}</span>
              </>
            )}
            {accountInfo.qualityRating && (
              <>
                <span aria-hidden="true">·</span>
                <span>Quality: {accountInfo.qualityRating}</span>
              </>
            )}
          </div>
        )}

        {testError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{testError}</span>
          </div>
        )}

        {/* Setup Instructions when not configured */}
        {!configured && (
          <div className="pt-3 border-t border-slate-100 space-y-3 text-xs text-slate-600 leading-relaxed">
            <p className="font-semibold text-slate-800">
              {isHi
                ? 'WhatsApp Business API जोड़ने के 3 आसान चरण:'
                : '3 steps to connect your WhatsApp Business Cloud API:'}
            </p>
            <ol className="list-decimal pl-5 space-y-1.5">
              <li>
                {isHi
                  ? 'Meta for Developers (developers.facebook.com) पर जाएं, अपना ऐप खोलें और WhatsApp → API Setup से अपना Permanent Access Token और Phone Number ID कॉपी करें।'
                  : 'Open Meta for Developers (developers.facebook.com) → your App → WhatsApp → API Setup, and copy your Permanent Access Token and Phone Number ID.'}
              </li>
              <li>
                {isHi
                  ? 'इस ऐप के Settings → Secrets पैनल में ये दो वेरिएबल जोड़ें (टोकन सर्वर पर सुरक्षित रहता है):'
                  : 'Add these two server secrets in Settings → Secrets (keys stay strictly on the server, never in the browser):'}
                <div className="mt-2 p-3 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-800 space-y-1">
                  <div>WHATSAPP_ACCESS_TOKEN</div>
                  <div>WHATSAPP_PHONE_NUMBER_ID</div>
                </div>
              </li>
              <li>
                {isHi
                  ? 'सेव करने के बाद ऊपर "स्टेटस जांचें" दबाएं और एक क्लिक में डेली रिपोर्ट भेजना शुरू करें।'
                  : 'Click "Check Connection" above once saved, then send daily reports in 1 click directly from ReportDesk.'}
              </li>
            </ol>
          </div>
        )}
      </section>

      {/* Broadcast / Direct Send via WhatsApp Business API */}
      <section className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              {isHi
                ? 'आज की डेली रिपोर्ट WhatsApp Business API से भेजें'
                : 'Send Today’s Report via WhatsApp Business API'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              {isHi
                ? 'एक या एक से अधिक संपर्क चुनकर सभी को एक साथ रिपोर्ट भेजें।'
                : 'Select one or multiple saved contacts to dispatch today’s formatted report in a single batch.'}
            </p>
          </div>

          {recipients.length > 0 && (
            <button
              type="button"
              onClick={selectAllRecipients}
              className="text-xs font-medium text-emerald-700 hover:text-emerald-800 whitespace-nowrap"
            >
              {selectedIds.length === recipients.length
                ? isHi
                  ? 'सभी हटाएं'
                  : 'Deselect All'
                : isHi
                  ? 'सभी संपर्क चुनें'
                  : 'Select All Contacts'}
            </button>
          )}
        </div>

        {/* Contact Multi-Select */}
        {recipients.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {recipients.map((rec) => {
              const checked = selectedIds.includes(rec.id);
              return (
                <label
                  key={rec.id}
                  className={`flex items-center gap-3 p-3 rounded-lg border cursor-pointer transition-colors ${
                    checked
                      ? 'bg-emerald-50/60 border-emerald-300'
                      : 'bg-white border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => toggleRecipient(rec.id)}
                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-600"
                  />
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{rec.name}</p>
                    <p className="text-xs font-mono tabular-nums text-slate-500">+{rec.phone}</p>
                  </div>
                </label>
              );
            })}
          </div>
        )}

        {/* Optional Extra Phone Input */}
        <div>
          <label className="block text-xs font-medium text-slate-600 mb-1">
            {isHi ? 'अतिरिक्त WhatsApp नंबर (वैकल्पिक)' : 'Additional WhatsApp Number (Optional)'}
          </label>
          <div className="flex items-center max-w-sm">
            <span className="inline-flex items-center px-3 py-2 text-sm font-mono text-slate-600 bg-slate-50 border border-r-0 border-slate-200 rounded-l-lg">
              +91
            </span>
            <input
              type="tel"
              value={extraPhone}
              onChange={(e) => setExtraPhone(e.target.value)}
              placeholder="9876543210"
              className="flex-1 text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-r-lg px-3 py-2 placeholder:font-sans focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {/* Live Report Preview Snippet */}
        <div>
          <p className="text-xs font-medium text-slate-600 mb-1.5">
            {isHi ? 'भेजी जाने वाली रिपोर्ट का प्रीव्यू' : 'Message Preview to Dispatch'}
          </p>
          <pre className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg text-xs leading-relaxed text-slate-800 whitespace-pre-wrap font-sans max-h-56 overflow-y-auto">
            {currentMessage}
          </pre>
        </div>

        {sendError && (
          <div
            role="alert"
            className="p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 flex items-center gap-2"
          >
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{sendError}</span>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <button
            type="button"
            disabled={!configured || isSending}
            onClick={handleBroadcast}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-emerald-700 hover:bg-emerald-800 disabled:opacity-50 disabled:cursor-not-allowed rounded-lg transition-colors whitespace-nowrap"
          >
            {isSending ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" />
            )}
            {isSending
              ? isHi
                ? 'भेजा जा रहा है...'
                : 'Sending via API...'
              : isHi
                ? 'WhatsApp Business API से भेजें'
                : 'Send via WhatsApp Business API'}
          </button>

          <span className="text-xs text-slate-500">
            {isHi
              ? 'नोट: Meta API व्यक्तिगत नंबरों पर भेजता है; ग्रुप के लिए Daily Report में "Send to Group" उपयोग करें।'
              : 'Note: Meta Cloud API delivers to individual numbers; for WhatsApp Groups, use "Send to Group" in Daily Report.'}
          </span>
        </div>

        {/* Real Per-Recipient Delivery Results */}
        {sendResults.length > 0 && (
          <div className="pt-3 border-t border-slate-200 space-y-2">
            <p className="text-xs font-semibold text-slate-700">
              {isHi ? 'डिलीवरी रिपोर्ट' : 'Delivery Results'}
            </p>
            <div className="divide-y divide-slate-100 border border-slate-200 rounded-lg overflow-hidden">
              {sendResults.map((res) => (
                <div
                  key={res.to}
                  className="px-3.5 py-2.5 text-xs flex flex-wrap items-center justify-between gap-2 bg-white"
                >
                  <span className="font-mono tabular-nums font-medium text-slate-800">
                    +{res.to}
                  </span>
                  {res.success ? (
                    <span className="inline-flex items-center gap-1.5 text-emerald-700 font-medium">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {isHi ? 'भेज दिया गया' : 'Delivered'}
                      {res.messageId && (
                        <span className="font-mono text-[11px] text-slate-400">
                          · {res.messageId.slice(0, 18)}…
                        </span>
                      )}
                    </span>
                  ) : (
                    <span className="text-red-600">{res.error || 'Failed'}</span>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
