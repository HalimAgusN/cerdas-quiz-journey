export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2 font-extrabold tracking-tight ${className}`}>
      <svg viewBox="0 0 64 64" className="size-8 shrink-0" aria-hidden="true">
        <rect width="64" height="64" rx="16" className="fill-primary" />
        <circle
          cx="30"
          cy="30"
          r="13"
          fill="none"
          strokeWidth="6"
          className="stroke-primary-foreground"
        />
        <path
          d="M38 38l9 9"
          strokeWidth="6"
          strokeLinecap="round"
          className="stroke-primary-foreground"
        />
      </svg>
      <span>
        Quiz<span className="text-primary">Learn</span>
      </span>
    </span>
  );
}
