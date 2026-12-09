import React from 'react';

export function VideolabMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className="shrink-0" aria-hidden="true">
      <path
        d="M14 22 L22 34 L32 14 L42 34 L50 22 L50 40 L14 40 Z"
        fill="#C9A227"
        stroke="#8F6F2C"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="32" cy="51" r="7" fill="#0B1526" stroke="#EAD9AC" strokeWidth="2.4" />
    </svg>
  );
}

export function VideolabLogo({ compact = false }: { compact?: boolean }) {
  return (
    <div className="flex items-center gap-2.5">
      <VideolabMark size={compact ? 30 : 32} />
      {!compact && (
        <span className="leading-tight">
          <span className="block font-display text-[13.5px] font-bold text-gold-300 tracking-wide">
            VIDEOLAB
          </span>
          <span className="block text-[7.5px] font-bold tracking-[0.28em] text-white/50">
            MANAGEMENT SUITE
          </span>
        </span>
      )}
    </div>
  );
}
