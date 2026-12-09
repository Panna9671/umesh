import React from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Info,
  Search,
  X,
  XCircle,
} from 'lucide-react';
import { useVideolab } from '../../lib/videolabStore';

export function Avatar({
  initials,
  hue,
  size = 28,
}: {
  initials: string;
  hue: number;
  size?: number;
}) {
  return (
    <span
      className="inline-flex items-center justify-center rounded-full font-bold text-white shrink-0 select-none"
      style={{
        width: size,
        height: size,
        fontSize: Math.max(9, Math.round(size * 0.36)),
        backgroundColor: `hsl(${hue}, 46%, 34%)`,
      }}
    >
      {initials}
    </span>
  );
}

export function SectionCard({
  title,
  sub,
  right,
  children,
  className = '',
}: {
  title: string;
  sub?: string;
  right?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={`bg-card rounded-xl border border-line shadow-card ${className}`}>
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-line/80">
        <div className="min-w-0">
          <h2 className="text-[13px] font-bold text-ink-900 truncate">{title}</h2>
          {sub && <p className="text-[11px] text-ink-400 truncate mt-0.5">{sub}</p>}
        </div>
        {right && <div className="shrink-0 flex items-center gap-2">{right}</div>}
      </div>
      <div className="p-4">{children}</div>
    </section>
  );
}

export function StatusText({
  label,
  tone = 'neutral',
}: {
  label: string;
  tone?: 'ok' | 'warn' | 'danger' | 'info' | 'gold' | 'neutral';
}) {
  const styles: Record<string, string> = {
    ok: 'text-emerald-700',
    warn: 'text-amber-700',
    danger: 'text-red-700',
    info: 'text-blue-700',
    gold: 'text-gold-700',
    neutral: 'text-ink-600',
  };
  return (
    <span className={`inline-flex items-center gap-1.5 text-[11px] font-semibold whitespace-nowrap ${styles[tone]}`}>
      <span className="text-[8px]" aria-hidden="true">●</span>
      {label}
    </span>
  );
}

export function statusTone(status: string): 'ok' | 'warn' | 'danger' | 'info' | 'gold' | 'neutral' {
  const s = status.toLowerCase();
  if (['active', 'completed', 'approved', 'present', 'paid', 'within limit'].includes(s)) return 'ok';
  if (['in progress', 'in review', 'processing', 'review'].includes(s)) return 'info';
  if (['pending', 'late', 'half day', 'assigned', 'on hold', 'on leave', 'high'].includes(s)) return 'warn';
  if (['blocked', 'overdue', 'rejected', 'revoked', 'absent', 'over limit', 'critical'].includes(s))
    return 'danger';
  return 'neutral';
}

export function SearchField({
  value,
  onChange,
  placeholder = 'Search...',
  className = '',
}: {
  value: string;
  onChange: (val: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={`relative ${className}`}>
      <Search
        size={14}
        className="absolute left-2.5 top-1/2 -translate-y-1/2 text-ink-400 pointer-events-none"
      />
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full rounded-lg border border-line bg-white pl-8 pr-3 py-1.5 text-[12px] text-ink-900 placeholder-ink-400 outline-none focus:border-gold-500 focus:ring-2 focus:ring-gold-500/20 transition"
      />
    </div>
  );
}

export function Modal({
  open,
  onClose,
  title,
  subtitle,
  children,
  maxWidth = 'max-w-lg',
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  subtitle?: string;
  children: React.ReactNode;
  maxWidth?: string;
}) {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center p-4 bg-navy-950/60 backdrop-blur-[2px]">
      <div
        className={`w-full ${maxWidth} bg-white rounded-2xl border border-line shadow-pop overflow-hidden max-h-[90vh] flex flex-col`}
      >
        <div className="flex items-start justify-between gap-3 px-5 py-4 border-b border-line bg-slate-50/70">
          <div>
            <h3 className="font-display text-[17px] font-bold text-ink-900">{title}</h3>
            {subtitle && <p className="text-[11.5px] text-ink-600 mt-0.5">{subtitle}</p>}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-ink-400 hover:text-ink-900 hover:bg-slate-200/60 transition cursor-pointer"
            aria-label="Close modal"
          >
            <X size={16} />
          </button>
        </div>
        <div className="p-5 overflow-y-auto slim-scroll">{children}</div>
      </div>
    </div>
  );
}

export function GoogleSignInButton({
  onClick,
  disabled,
  label = 'Sign in with Google',
}: {
  onClick: () => void;
  disabled?: boolean;
  label?: string;
}) {
  return (
    <button
      type="button"
      className="gsi-material-button"
      onClick={onClick}
      disabled={disabled}
    >
      <div className="gsi-material-button-content-wrapper">
        <div className="gsi-material-button-icon">
          <svg
            version="1.1"
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 48 48"
            style={{ display: 'block' }}
          >
            <path
              fill="#EA4335"
              d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
            />
            <path
              fill="#4285F4"
              d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
            />
            <path
              fill="#FBBC05"
              d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
            />
            <path
              fill="#34A853"
              d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
            />
            <path fill="none" d="M0 0h48v48H0z" />
          </svg>
        </div>
        <span>{label}</span>
      </div>
    </button>
  );
}

export function GlobalConfirmDialog() {
  const { confirmDialog, closeConfirmDialog } = useVideolab();
  const [busy, setBusy] = React.useState(false);

  if (!confirmDialog) return null;

  const handleConfirm = async () => {
    setBusy(true);
    try {
      await confirmDialog.onConfirm();
    } finally {
      setBusy(false);
      closeConfirmDialog();
    }
  };

  const confirmBtnClass =
    confirmDialog.tone === 'danger'
      ? 'bg-red-600 hover:bg-red-700 text-white'
      : confirmDialog.tone === 'navy'
        ? 'bg-navy-900 hover:bg-navy-800 text-gold-300'
        : 'bg-gold-500 hover:bg-gold-600 text-navy-950';

  return (
    <div className="fixed inset-0 z-[95] flex items-center justify-center p-4 bg-navy-950/65 backdrop-blur-[2px]">
      <div className="w-full max-w-md bg-white rounded-2xl border border-line shadow-pop overflow-hidden">
        <div className="px-5 py-4 border-b border-line bg-slate-50/70">
          <h3 className="font-display text-[17px] font-bold text-ink-900">{confirmDialog.title}</h3>
        </div>
        <div className="p-5 space-y-3">
          <p className="text-[12.5px] text-ink-600 leading-relaxed">{confirmDialog.description}</p>
          {confirmDialog.affectedItems && confirmDialog.affectedItems.length > 0 && (
            <div className="rounded-lg border border-line bg-slate-50 p-3 space-y-1">
              <p className="text-[10.5px] font-bold text-ink-600">Affected items:</p>
              <ul className="space-y-1">
                {confirmDialog.affectedItems.map((item, idx) => (
                  <li key={idx} className="text-[11.5px] text-ink-900 font-mono">
                    • {item}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
        <div className="flex items-center justify-end gap-2 px-5 py-3.5 border-t border-line bg-slate-50/50">
          <button
            type="button"
            disabled={busy}
            onClick={closeConfirmDialog}
            className="px-4 py-2 rounded-lg border border-line bg-white text-[12px] font-semibold text-ink-600 hover:bg-slate-50 transition cursor-pointer disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={handleConfirm}
            className={`px-4 py-2 rounded-lg text-[12px] font-bold transition cursor-pointer disabled:opacity-50 ${confirmBtnClass}`}
          >
            {busy ? 'Syncing...' : confirmDialog.confirmLabel || 'Confirm'}
          </button>
        </div>
      </div>
    </div>
  );
}

export function ToastStack() {
  const { toasts, dismissToast } = useVideolab();
  if (toasts.length === 0) return null;

  return (
    <div className="fixed bottom-4 right-4 z-[90] flex flex-col gap-2 w-[340px] max-w-[92vw]">
      {toasts.map((t) => {
        const Icon =
          t.kind === 'ok'
            ? CheckCircle2
            : t.kind === 'warn'
              ? AlertTriangle
              : t.kind === 'err'
                ? XCircle
                : Info;
        const iconColor =
          t.kind === 'ok'
            ? 'text-emerald-600'
            : t.kind === 'warn'
              ? 'text-amber-600'
              : t.kind === 'err'
                ? 'text-red-600'
                : 'text-blue-600';
        return (
          <div
            key={t.id}
            className="bg-white rounded-xl border border-line shadow-pop px-3.5 py-2.5 flex items-start gap-2.5"
          >
            <Icon size={16} className={`${iconColor} mt-0.5 shrink-0`} />
            <div className="min-w-0 flex-1">
              <p className="text-[12px] font-bold text-ink-900 leading-snug">{t.title}</p>
              {t.detail && <p className="text-[11px] text-ink-600 mt-0.5 leading-snug">{t.detail}</p>}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(t.id)}
              className="text-ink-400 hover:text-ink-900 p-0.5 cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X size={13} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
