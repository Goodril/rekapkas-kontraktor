import { useId } from 'react';

export default function BrandLogo({ size = 36, className = '' }) {
  const uid = useId().replace(/:/g, '');
  const bgId = `rkLogoBg-${uid}`;
  const glowId = `rkLogoGlow-${uid}`;
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 512 512"
      width={size}
      height={size}
      className={`shrink-0 select-none ${className}`}
      aria-label="RekapKas Logo"
    >
      <defs>
        <linearGradient id={bgId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#091626" />
          <stop offset="58%" stopColor="#0A242D" />
          <stop offset="100%" stopColor="#0C5C3F" />
        </linearGradient>
        <radialGradient id={glowId} cx="0.82" cy="0.88" r="0.78">
          <stop offset="0%" stopColor="#0C6C49" stopOpacity="0.9" />
          <stop offset="100%" stopColor="#091626" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="512" height="512" rx="115" fill={`url(#${bgId})`} />
      <rect width="512" height="512" rx="115" fill={`url(#${glowId})`} />
      <path
        d="M138 105h134l74 74v179a28 28 0 0 1-28 28H138a28 28 0 0 1-28-28V133a28 28 0 0 1 28-28Z"
        fill="#FFFFFF"
      />
      <path d="M272 179h74v14l-74-14Z" fill="#E2E8F0" />
      <path d="M272 105v58a16 16 0 0 0 16 16h58Z" fill="#F59E0B" />
      <rect x="141" y="151" width="100" height="29" rx="14.5" fill="#0B1B26" />
      <rect x="141" y="204" width="143" height="20" rx="10" fill="#94A3B8" />
      <rect x="151" y="302" width="34" height="54" rx="11" fill="#34D399" />
      <rect x="202" y="269" width="34" height="87" rx="11" fill="#15B682" />
      <rect x="253" y="240" width="34" height="116" rx="11" fill="#059669" />
      <circle cx="340" cy="338" r="96" fill="#0A1B26" />
      <circle cx="340" cy="338" r="77" fill="#15C388" />
      <path
        d="M305 340l27 27 45-54"
        fill="none"
        stroke="#FFFFFF"
        strokeWidth="23"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
