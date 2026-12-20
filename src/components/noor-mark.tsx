export function NoorMark({ className = "size-9" }: { className?: string }) {
  return (
    <svg viewBox="0 0 40 40" className={className} aria-hidden="true">
      <path d="M20 2 25 12 36 10 31 20 36 30 25 28 20 38 15 28 4 30 9 20 4 10 15 12Z" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="20" cy="20" r="7" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="20" cy="20" r="2" fill="currentColor" />
    </svg>
  );
}
