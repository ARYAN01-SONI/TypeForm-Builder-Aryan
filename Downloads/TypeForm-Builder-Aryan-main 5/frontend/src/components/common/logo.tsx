import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Our own mark: form lines leading into a flow arrow. */
export function LogoMark({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  const fg = inverted ? "#191919" : "#ffffff";
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-7", className)}>
      <rect width="24" height="24" rx="7" fill="currentColor" />
      <rect x="6" y="6.5" width="12" height="2.6" rx="1.3" fill={fg} />
      <rect x="6" y="10.7" width="7.5" height="2.6" rx="1.3" fill={fg} />
      <path
        d="M6 16.2h7.2l-1.6-1.6m1.6 1.6-1.6 1.6"
        stroke={fg}
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export function Logo({
  className,
  inverted = false,
}: {
  className?: string;
  inverted?: boolean;
}) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-2",
        inverted ? "text-white" : "text-ink",
        className,
      )}
    >
      <LogoMark inverted={inverted} />
      <span className="text-[17px] font-semibold tracking-tight">{APP_NAME}</span>
    </span>
  );
}
