/** Isotipo de VisorAR: un cubo con una cota de medición. */
export function Logo({ size = 64 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" role="img" aria-label="VisorAR" fill="none">
      <rect width="64" height="64" rx="16" fill="#0b3a4a" />
      <path d="M32 13 47 21.5v17L32 47 17 38.5v-17L32 13Z" stroke="#7fd6d9" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M17 21.5 32 30l15-8.5M32 30v17" stroke="#7fd6d9" strokeWidth="2.4" strokeLinejoin="round" />
      <path d="M14 53h36" stroke="#f5b301" strokeWidth="3" strokeLinecap="round" />
      <path d="M14 49.5v7M50 49.5v7" stroke="#f5b301" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}