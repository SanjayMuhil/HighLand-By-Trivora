import React from 'react';

export type LogoVariant = 'full' | 'mark' | 'white' | 'compact';
export type LogoSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

const MARK_SIZE_PX: Record<LogoSize, number> = {
  xs: 24,
  sm: 28,
  md: 36,
  lg: 44,
  xl: 56,
};

const WORD_SIZE_CLS: Record<LogoSize, { title: string; sub: string }> = {
  xs: { title: 'text-[14px] leading-none', sub: 'text-[8px] tracking-[0.18em]' },
  sm: { title: 'text-[15px] leading-none', sub: 'text-[8.5px] tracking-[0.2em]' },
  md: { title: 'text-[17px] leading-none', sub: 'text-[9px] tracking-[0.22em]' },
  lg: { title: 'text-[20px] leading-none', sub: 'text-[10px] tracking-[0.24em]' },
  xl: { title: 'text-[24px] leading-none', sub: 'text-[11px] tracking-[0.26em]' },
};

export function LogoMark({
  size = 36,
  white = false,
  className = '',
}: {
  size?: number;
  white?: boolean;
  className?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      {white ? (
        <>
          <rect x="1" y="1" width="38" height="38" rx="9" stroke="#FFFFFF" strokeWidth="2" />
          <circle cx="28.5" cy="12" r="3.8" fill="#FFFFFF" />
          <path d="M6.5 29.5L15 17.5L20.5 24.5L25.5 19L33.5 29.5H6.5Z" fill="#FFFFFF" fillOpacity="0.24" />
          <path d="M13 24.2L20 18.2L27 24.2" stroke="#FFFFFF" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.8 29.5V23.8H24.2V29.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      ) : (
        <>
          <rect width="40" height="40" rx="10" fill="#0B4A57" />
          <circle cx="28.5" cy="12" r="4" fill="#FFC83D" />
          <path d="M5.5 29.5L15 16.5L21 24.5L26 18.5L34.5 29.5H5.5Z" fill="#136776" />
          <path d="M9.5 29.5L17.5 19.5L24.5 29.5H9.5Z" fill="#FFFFFF" fillOpacity="0.16" />
          <path d="M13 24.2L20 18.2L27 24.2" stroke="#FFC83D" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M15.8 29.5V23.8H24.2V29.5" stroke="#FFFFFF" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" />
        </>
      )}
    </svg>
  );
}

export function Logo({
  variant = 'full',
  size = 'md',
  className = '',
  showSubtitleOnMobile = false,
}: {
  variant?: LogoVariant;
  size?: LogoSize;
  className?: string;
  showSubtitleOnMobile?: boolean;
}) {
  const px = MARK_SIZE_PX[size];
  const isWhite = variant === 'white';

  if (variant === 'mark') {
    return (
      <span className={`inline-flex items-center shrink-0 ${className}`}>
        <LogoMark size={px} />
      </span>
    );
  }

  const typo = WORD_SIZE_CLS[size];

  return (
    <span className={`inline-flex items-center gap-2.5 shrink-0 select-none ${className}`}>
      <LogoMark size={px} white={isWhite} className="shrink-0" />
      <span className="flex flex-col">
        <span
          className={`${typo.title} font-bold tracking-tight ${
            isWhite ? 'text-white' : 'text-[#0B4A57]'
          }`}
        >
          HighLand
        </span>
        {variant !== 'compact' && (
          <span
            className={`${typo.sub} font-semibold uppercase mt-0.5 ${
              isWhite ? 'text-white/80' : 'text-[#4B5563]'
            } ${showSubtitleOnMobile ? 'block' : 'hidden sm:block'}`}
          >
            BY TRIVORA
          </span>
        )}
      </span>
    </span>
  );
}
