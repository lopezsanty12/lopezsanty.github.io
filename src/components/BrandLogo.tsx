interface BrandLogoProps {
  height?: number;
  className?: string;
}

export default function BrandLogo({ height = 24, className = '' }: BrandLogoProps) {
  const width = Math.round(height * (358 / 240));

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 358 240"
      width={width}
      height={height}
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        fill="currentColor"
        fillRule="evenodd"
        clipRule="evenodd"
        d="M41 0H261L241 20H200L159 61H68L61 68V83L68 90H146L183 127V199L142 240H0V210L30 180H115L123 172V158L115 150H39L0 111V41L41 0ZM49 20L20 49V103L47 130H125L143 148V182L125 200H38L20 218V220H134L163 191V135L138 110H59L41 92V58L59 40H151L171 20H49Z"
      />
      <path
        fill="currentColor"
        d="M221 41V192L249 220H338V200H357V240H241L201 200V61L221 41Z"
      />
      <path
        fill="var(--brand-mark-accent, #255AE2)"
        d="M261 0V180H357V200H261L242 181V19L261 0Z"
      />
    </svg>
  );
}
