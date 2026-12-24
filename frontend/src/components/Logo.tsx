interface LogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <rect width="64" height="64" rx="14" fill="#0B1320" />
      <rect x="2" y="2" width="60" height="60" rx="12" stroke="#1E2F45" strokeWidth="1.5" />
      <path
        d="M32 10L52 32L32 54L12 32L32 10Z"
        stroke="#2DD4BF"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      <path
        d="M32 18L44 32L32 46L20 32L32 18Z"
        stroke="#14B8A6"
        strokeOpacity="0.45"
        strokeWidth="1.5"
      />
      <line x1="32" y1="10" x2="32" y2="21" stroke="#5EEAD4" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="32" y1="43" x2="32" y2="54" stroke="#5EEAD4" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="12" y1="32" x2="22" y2="32" stroke="#5EEAD4" strokeWidth="1.6" strokeLinecap="round" />
      <line x1="42" y1="32" x2="52" y2="32" stroke="#5EEAD4" strokeWidth="1.6" strokeLinecap="round" />
      <circle cx="32" cy="32" r="5.5" fill="#C9A25E" />
      <circle cx="32" cy="32" r="2" fill="#0B1320" />
    </svg>
  );
}

export function Logo({ size = 30, showWordmark = true, subtitle }: LogoProps) {
  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      <LogoMark size={size} />
      {showWordmark && (
        <div className="flex flex-col leading-none">
          <span className="font-display text-[15px] font-semibold tracking-tight text-slate-100">
            ResearchMate <span className="text-tealaccent-400">AI</span>
          </span>
          {subtitle && (
            <span className="mt-0.5 text-[10px] font-medium tracking-wider text-slate-400 uppercase">
              {subtitle}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
