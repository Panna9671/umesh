import React, { useState } from 'react';
import { Phone, Plus, Send, Star, Trash2 } from 'lucide-react';
import { Recipient, UILanguage } from '../types';
import { getT } from '../utils/i18n';
import { buildWhatsAppUrl, normalizeWhatsAppPhone } from '../utils/whatsappFormatter';

interface RecipientsViewProps {
  lang: UILanguage;
  recipients: Recipient[];
  currentMessage: string;
  onAddRecipient: (recipient: Omit<Recipient, 'id'>) => void;
  onDeleteRecipient: (id: string) => void;
  onSetDefault: (id: string) => void;
  onUseForReport: (id: string) => void;
  onLogSentReport: (recipientLabel: string, messageText: string) => void;
}

export function RecipientsView({
  lang,
  recipients,
  currentMessage,
  onAddRecipient,
  onDeleteRecipient,
  onSetDefault,
  onUseForReport,
  onLogSentReport,
}: RecipientsViewProps) {
  const t = getT(lang);
  const [name, setName] = useState('');
  const [role, setRole] = useState('');
  const [phone, setPhone] = useState('');
  const [formError, setFormError] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleanPhone = normalizeWhatsAppPhone(phone);
    if (!name.trim()) {
      setFormError(lang === 'hi' ? 'कृपया नाम दर्ज करें।' : 'Please enter a contact name.');
      return;
    }
    if (cleanPhone.length < 10) {
      setFormError(
        lang === 'hi'
          ? 'कृपया कम से कम 10 अंकों का मान्य WhatsApp नंबर दर्ज करें।'
          : 'Please enter a valid 10-digit WhatsApp number.'
      );
      return;
    }

    onAddRecipient({
      name: name.trim(),
      role: role.trim(),
      phone: cleanPhone,
      isDefault: recipients.length === 0,
    });
    setName('');
    setRole('');
    setPhone('');
    setFormError('');
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <h1 className="text-xl font-bold text-slate-900">{t.recipientsTitle}</h1>
        <p className="text-sm text-slate-500 mt-1">{t.recipientsSubtitle}</p>
      </div>

      {/* Add Recipient Form */}
      <form
        onSubmit={handleSubmit}
        className="bg-white border border-slate-200 rounded-xl p-5 space-y-4"
      >
        <h2 className="text-sm font-semibold text-slate-900">{t.addRecipient}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.recipientName}
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={lang === 'hi' ? 'राजेश शर्मा' : 'Rajesh Sharma'}
              className="w-full text-sm text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.recipientRole}
            </label>
            <input
              type="text"
              value={role}
              onChange={(e) => setRole(e.target.value)}
              placeholder={lang === 'hi' ? 'मैनेजर / HR / बॉस' : 'Director / HR / Manager'}
              className="w-full text-sm text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 focus:outline-none focus:border-emerald-600"
            />
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              {t.recipientPhone}
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="9876543210"
              className="w-full text-sm font-mono tabular-nums text-slate-900 bg-white border border-slate-200 rounded-lg px-3 py-2 placeholder:font-sans focus:outline-none focus:border-emerald-600"
            />
          </div>
        </div>

        {formError && <p className="text-xs text-red-600">{formError}</p>}

        <div className="flex justify-end">
          <button
            type="submit"
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors whitespace-nowrap"
          >
            <Plus className="h-4 w-4" />
            {t.saveContact}
          </button>
        </div>
      </form>

      {/* Recipients List */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {recipients.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">{t.noRecipients}</div>
        ) : (
          <div className="divide-y divide-slate-200">
            {recipients.map((rec) => {
              const sendUrl = buildWhatsAppUrl(currentMessage, rec.phone);
              return (
                <div
                  key={rec.id}
                  className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 hover:bg-slate-50/70 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold text-slate-900 truncate">
                        {rec.name}
                      </span>
                      {rec.isDefault && (
                        <span className="text-xs font-medium text-emerald-700">
                          · {lang === 'hi' ? 'डिफ़ॉल्ट' : 'Default'}
                        </span>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500 mt-1">
                      {rec.role && (
                        <>
                          <span>{rec.role}</span>
                          <span aria-hidden="true">·</span>
                        </>
                      )}
                      <span className="inline-flex items-center gap-1 font-mono tabular-nums text-slate-600">
                        <Phone className="h-3 w-3 text-slate-400" />+{rec.phone}
                      </span>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onUseForReport(rec.id)}
                      className="px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors whitespace-nowrap"
                    >
                      {lang === 'hi' ? 'रिपोर्ट के लिए चुनें' : 'Select for Report'}
                    </button>

                    <a
                      href={sendUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => onLogSentReport(`${rec.name} (+${rec.phone})`, currentMessage)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-emerald-700 hover:bg-emerald-800 rounded-lg transition-colors whitespace-nowrap"
                    >
                      <Send className="h-3.5 w-3.5" />
                      {lang === 'hi' ? 'आज की रिपोर्ट भेजें' : 'Send Today’s Report'}
                    </a>

                    {!rec.isDefault && (
                      <button
                        type="button"
                        onClick={() => onSetDefault(rec.id)}
                        title={lang === 'hi' ? 'डिफ़ॉल्ट बनाएं' : 'Set as default'}
                        aria-label={`Set ${rec.name} as default`}
                        className="p-1.5 text-slate-400 hover:text-amber-600 rounded-md transition-colors"
                      >
                        <Star className="h-4 w-4" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => onDeleteRecipient(rec.id)}
                      title={lang === 'hi' ? 'हटाएं' : 'Delete contact'}
                      aria-label={`Delete ${rec.name}`}
                      className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
