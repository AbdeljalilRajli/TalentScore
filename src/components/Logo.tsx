// Placeholder brand mark until the final logo is ready.
// The mark is a "T" over a highlighter stroke. Replace this component to swap the logo everywhere.

interface LogoProps {
  className?: string;
  inverted?: boolean;
  showWordmark?: boolean;
}

export const LogoMark = ({ size = 28, inverted = false }: { size?: number; inverted?: boolean }) => (
  <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden="true">
    <rect width="32" height="32" rx="7" fill={inverted ? '#F3F2EA' : '#09324A'} />
    <rect x="7" y="16.5" width="18" height="6" rx="1" fill="#FFFB08" transform="rotate(-4 16 19.5)" />
    <path
      d="M9 10.5h14M16 10.5v13"
      stroke={inverted ? '#09324A' : '#F3F2EA'}
      strokeWidth="2.6"
      strokeLinecap="round"
    />
  </svg>
);

const Logo = ({ className = '', inverted = false, showWordmark = true }: LogoProps) => (
  <span className={`inline-flex items-center gap-2.5 ${className}`}>
    <LogoMark inverted={inverted} />
    {showWordmark && (
      <span
        className={`text-[17px] font-semibold tracking-[-0.01em] ${inverted ? 'text-neutral-50' : 'text-neutral-900'}`}
      >
        TalentScore
      </span>
    )}
  </span>
);

export default Logo;
