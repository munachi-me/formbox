import Link from "next/link";
import { cn } from "@/lib/utils";

/**
 * FormBox mark: a rounded box holding three form lines and a submit dot.
 * Uses currentColor for the box so it adapts to light/dark surfaces.
 */
export function BrandMark({ className }: { className?: string }) {
  return (
    <span
      aria-hidden
      className={cn(
        "inline-flex shrink-0 items-center justify-center rounded-[10px] bg-brand text-brand-contrast shadow-xs",
        className
      )}
    >
      <svg viewBox="0 0 32 32" fill="none" className="h-[62%] w-[62%]">
        <path
          d="M8 10h16M8 16h9M8 22h5"
          stroke="currentColor"
          strokeWidth="2.6"
          strokeLinecap="round"
        />
        <circle cx="23" cy="22" r="2.4" fill="currentColor" />
      </svg>
    </span>
  );
}

export function Wordmark({
  className,
  markClassName,
  subtle = false,
}: {
  className?: string;
  markClassName?: string;
  subtle?: boolean;
}) {
  return (
    <span className={cn("flex items-center gap-2.5", className)}>
      <BrandMark className={cn("h-8 w-8", markClassName)} />
      <span className="text-[17px] font-semibold tracking-[-0.02em]">
        FormBox
        {subtle && (
          <span className="ml-2 rounded border border-line px-1.5 py-0.5 align-middle font-mono text-[9px] font-medium uppercase tracking-[0.12em] text-muted">
            Admin
          </span>
        )}
      </span>
    </span>
  );
}

export function Logo({
  href = "/",
  className,
  markClassName,
  subtle,
}: {
  href?: string;
  className?: string;
  markClassName?: string;
  subtle?: boolean;
}) {
  return (
    <Link
      href={href}
      aria-label="FormBox home"
      className={cn("inline-flex items-center rounded-md", className)}
    >
      <Wordmark markClassName={markClassName} subtle={subtle} />
    </Link>
  );
}
