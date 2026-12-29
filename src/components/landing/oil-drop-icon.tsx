export function OilDropIcon({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
    >
      <path
        d="M32 5.75C25.08 16.22 16 27.25 16 38.02C16 48.06 23.2 56 32 56C40.8 56 48 48.06 48 38.02C48 27.25 38.92 16.22 32 5.75Z"
        fill="currentColor"
      />
      <path
        d="M23.7 38.7C23.7 44.1 27.18 48.1 32.12 49.18"
        stroke="var(--background)"
        strokeOpacity="0.4"
        strokeLinecap="round"
        strokeWidth="4"
      />
    </svg>
  );
}
