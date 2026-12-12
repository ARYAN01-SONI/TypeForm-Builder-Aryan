import { APP_NAME } from "@/lib/constants";
import { cn } from "@/lib/utils";

/** Our own mark: form lines leading into a flow arrow. */
export function LogoMark({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden className={cn("size-7", className)}>
      <rect width="24" height="24" rx="7" fill="currentColor" />
      <rect x="6" y="6.5" width="12" height="2.6" rx="1.3" fill="#fff" />
      <rect x="6" y="10.7" width="7.5" height="2.6" rx="1.3" fill="#fff" />
      <path
        d="M6 16.2h7.2l-1.6-1.6m1.6 1.6-1.6 1.6"
        stroke="#fff"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
      />
    </svg>
  );
}

export function Logo({ className }: { className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-2 text-ink", className)}>
      <LogoMark />
      <span className="text-[17px] font-semibold tracking-tight">{APP_NAME}</span>
    </span>
  );
}
