"use client";

import * as React from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import Image from "next/image";
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleAlert,
  Info,
  Loader2,
  MoreHorizontal,
  Search,
  X,
} from "lucide-react";
import { cn, initials } from "@/lib/utils";

/* ──────────────────────────────────────────────────────────────────────────
   Buttons
   ────────────────────────────────────────────────────────────────────────── */
type Variant =
  | "primary"
  | "secondary"
  | "outline"
  | "ghost"
  | "danger"
  | "soft";
type Size = "xs" | "sm" | "md" | "lg" | "icon";

const buttonBase =
  "inline-flex select-none items-center justify-center gap-2 whitespace-nowrap rounded-lg font-medium transition-[background-color,border-color,color,box-shadow,transform] duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:opacity-45 active:scale-[0.985]";

const variantClasses: Record<Variant, string> = {
  primary:
    "bg-brand text-brand-contrast shadow-xs hover:bg-brand-hover",
  secondary:
    "border border-line bg-surface text-ink shadow-xs hover:border-line-strong hover:bg-subtle",
  outline:
    "border border-line bg-transparent text-ink hover:bg-subtle",
  ghost: "text-muted hover:bg-subtle hover:text-ink",
  danger:
    "bg-danger text-white shadow-xs hover:brightness-95 dark:text-[#1b0705]",
  soft: "bg-brand-soft text-brand-strong hover:bg-brand-soft/70",
};

const sizeClasses: Record<Size, string> = {
  xs: "h-7 gap-1.5 rounded-md px-2 text-[11px]",
  sm: "h-8 gap-1.5 px-2.5 text-[13px]",
  md: "h-9 px-3.5 text-[13px]",
  lg: "h-11 px-5 text-sm",
  icon: "h-8 w-8 p-0",
};

export function buttonStyles(
  variant: Variant = "primary",
  size: Size = "md",
  className?: string
) {
  return cn(buttonBase, variantClasses[variant], sizeClasses[size], className);
}

export type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
};

export function Button({
  variant = "primary",
  size = "md",
  loading,
  className,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={buttonStyles(variant, size, className)}
      disabled={disabled || loading}
      {...props}
    >
      {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden />}
      {children}
    </button>
  );
}

export function ButtonLink({
  href,
  variant = "primary",
  size = "md",
  className,
  children,
  ...props
}: React.ComponentProps<typeof Link> & {
  variant?: Variant;
  size?: Size;
}) {
  return (
    <Link href={href} className={buttonStyles(variant, size, className)} {...props}>
      {children}
    </Link>
  );
}

export function IconButton({
  label,
  className,
  children,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { label: string }) {
  return (
    <button
      aria-label={label}
      title={label}
      className={cn(
        "inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted transition-colors hover:bg-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35",
        className
      )}
      {...props}
    >
      {children}
    </button>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Form controls
   ────────────────────────────────────────────────────────────────────────── */
const controlBase =
  "w-full rounded-lg border border-line bg-surface text-ink shadow-xs transition-[border-color,box-shadow] placeholder:text-faint focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 disabled:cursor-not-allowed disabled:opacity-55";

export function Input({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      {...props}
      className={cn(controlBase, "h-9 px-3 text-[13px]", className)}
    />
  );
}

export function Textarea({
  className,
  ...props
}: React.TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      {...props}
      className={cn(controlBase, "min-h-[92px] resize-y px-3 py-2.5 text-[13px] leading-6", className)}
    />
  );
}

export function Select({
  className,
  children,
  ...props
}: React.SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      {...props}
      className={cn(
        controlBase,
        "h-9 appearance-none bg-[length:14px] bg-[right_0.6rem_center] bg-no-repeat px-3 pr-8 text-[13px]",
        className
      )}
      style={{
        backgroundImage:
          "url(\"data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='16' height='16' viewBox='0 0 24 24' fill='none' stroke='%236b716a' stroke-width='2' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m6 9 6 6 6-6'/%3E%3C/svg%3E\")",
        ...props.style,
      }}
    >
      {children}
    </select>
  );
}

export function Label({
  children,
  htmlFor,
  className,
  hint,
}: {
  children: React.ReactNode;
  htmlFor?: string;
  className?: string;
  hint?: string;
}) {
  return (
    <label
      htmlFor={htmlFor}
      className={cn("mb-1.5 flex items-baseline justify-between gap-2 text-[12.5px] font-medium text-ink", className)}
    >
      <span>{children}</span>
      {hint && <span className="font-normal text-faint">{hint}</span>}
    </label>
  );
}

export function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p role="alert" className="mt-1.5 flex items-center gap-1 text-[11.5px] text-danger">
      <CircleAlert className="h-3 w-3 shrink-0" aria-hidden />
      {message}
    </p>
  );
}

export function Field({
  label,
  htmlFor,
  hint,
  error,
  children,
  className,
}: {
  label?: React.ReactNode;
  htmlFor?: string;
  hint?: string;
  error?: string;
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={className}>
      {label && <Label htmlFor={htmlFor} hint={hint}>{label}</Label>}
      {children}
      <FieldError message={error} />
    </div>
  );
}

export function Checkbox({
  className,
  ...props
}: React.InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      type="checkbox"
      className={cn(
        "h-3.5 w-3.5 shrink-0 cursor-pointer rounded-[4px] border-line accent-brand",
        className
      )}
      {...props}
    />
  );
}

export function Switch({
  checked,
  onChange,
  disabled,
  label,
  description,
}: {
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled?: boolean;
  label: string;
  description?: string;
}) {
  return (
    <label className="flex cursor-pointer items-start justify-between gap-4 py-1">
      <span className="min-w-0">
        <span className="block text-[12.5px] font-medium text-ink">{label}</span>
        {description && (
          <span className="mt-0.5 block text-[11.5px] leading-5 text-muted">{description}</span>
        )}
      </span>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        disabled={disabled}
        onClick={() => onChange(!checked)}
        className={cn(
          "relative mt-0.5 inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand/35 disabled:opacity-50",
          checked ? "bg-brand" : "bg-subtle-strong"
        )}
      >
        <span
          className={cn(
            "inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-sm transition-transform",
            checked ? "translate-x-[18px]" : "translate-x-[3px]"
          )}
        />
      </button>
    </label>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Surfaces
   ────────────────────────────────────────────────────────────────────────── */
export function Card({
  className,
  children,
}: {
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <div className={cn("rounded-xl border border-line bg-surface shadow-xs", className)}>
      {children}
    </div>
  );
}

export function Panel({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  flush,
}: {
  title?: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  bodyClassName?: string;
  flush?: boolean;
}) {
  return (
    <section className={cn("overflow-hidden rounded-xl border border-line bg-surface shadow-xs", className)}>
      {(title || actions) && (
        <header className="flex flex-wrap items-start justify-between gap-3 border-b border-line px-4 py-3.5 sm:px-5">
          <div className="min-w-0">
            {title && <h2 className="text-[13.5px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>}
            {description && <p className="mt-0.5 text-xs text-muted">{description}</p>}
          </div>
          {actions && <div className="flex shrink-0 items-center gap-2">{actions}</div>}
        </header>
      )}
      <div className={cn(flush ? "" : "p-4 sm:p-5", bodyClassName)}>{children}</div>
    </section>
  );
}

export function StatCard({
  label,
  value,
  detail,
  icon,
  tone = "default",
  className,
}: {
  label: string;
  value: React.ReactNode;
  detail?: React.ReactNode;
  icon?: React.ReactNode;
  tone?: "default" | "brand";
  className?: string;
}) {
  return (
    <div
      className={cn(
        "group relative overflow-hidden rounded-xl border border-line bg-surface p-3.5 shadow-xs transition-colors hover:border-line-strong sm:p-4",
        className
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <p className="text-[11.5px] font-medium uppercase tracking-[0.06em] text-muted">{label}</p>
        {icon && (
          <span
            className={cn(
              "hidden h-7 w-7 items-center justify-center rounded-lg sm:flex",
              tone === "brand"
                ? "bg-brand-soft text-brand-strong"
                : "bg-subtle text-muted"
            )}
          >
            {icon}
          </span>
        )}
      </div>
      <p className="mt-2.5 text-[26px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-ink">
        {value}
      </p>
      {detail && <div className="mt-2 text-[11.5px] text-muted">{detail}</div>}
    </div>
  );
}

export function PageHeader({
  eyebrow,
  title,
  description,
  actions,
  className,
}: {
  eyebrow?: React.ReactNode;
  title: React.ReactNode;
  description?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-wrap items-end justify-between gap-4", className)}>
      <div className="min-w-0">
        {eyebrow && (
          <p className="mb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-faint">
            {eyebrow}
          </p>
        )}
        <h1 className="text-[22px] font-semibold leading-tight tracking-[-0.025em] text-ink sm:text-[26px]">
          {title}
        </h1>
        {description && <p className="mt-1.5 max-w-2xl text-[13px] leading-6 text-muted">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Badges
   ────────────────────────────────────────────────────────────────────────── */
type Tone =
  | "neutral"
  | "brand"
  | "success"
  | "warning"
  | "danger"
  | "info"
  | "outline"
  // legacy aliases
  | "zinc"
  | "green"
  | "amber"
  | "purple"
  | "red"
  | "blue";

const toneClasses: Record<string, string> = {
  neutral: "border-line bg-subtle text-muted",
  brand: "border-transparent bg-brand-soft text-brand-strong",
  success: "border-transparent bg-emerald-500/12 text-emerald-700 dark:text-emerald-400",
  warning: "border-transparent bg-amber-500/14 text-amber-700 dark:text-amber-400",
  danger: "border-transparent bg-red-500/12 text-red-700 dark:text-red-400",
  info: "border-transparent bg-sky-500/12 text-sky-700 dark:text-sky-400",
  outline: "border-line bg-transparent text-muted",
};

function normalizeTone(tone: Tone): string {
  const map: Record<string, string> = {
    zinc: "neutral",
    green: "success",
    amber: "warning",
    purple: "brand",
    red: "danger",
    blue: "info",
  };
  return map[tone] ?? tone;
}

export function Badge({
  children,
  tone = "neutral",
  className,
  dot,
}: {
  children: React.ReactNode;
  tone?: Tone;
  className?: string;
  dot?: boolean;
}) {
  const key = normalizeTone(tone);
  return (
    <span
      className={cn(
        "inline-flex h-5 items-center gap-1.5 whitespace-nowrap rounded-md border px-1.5 text-[10.5px] font-medium leading-none",
        toneClasses[key] ?? toneClasses.neutral,
        className
      )}
    >
      {dot && <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" />}
      {children}
    </span>
  );
}

export function StatusBadge({ status }: { status: string }) {
  const s = status.toLowerCase();
  const tone: Tone =
    s === "published" || s === "active" || s === "success" || s === "operational"
      ? "success"
      : s === "archived" || s === "warning" || s === "approaching"
        ? "warning"
        : s === "suspended" || s === "failed" || s === "closed" || s === "unavailable"
          ? "danger"
          : s === "draft" || s === "unconfigured"
            ? "neutral"
            : "info";
  return (
    <Badge tone={tone} dot className="capitalize">
      {status}
    </Badge>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Feedback & empty states
   ────────────────────────────────────────────────────────────────────────── */
export function EmptyState({
  icon,
  title,
  description,
  action,
  className,
}: {
  icon: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-line-strong px-6 py-14 text-center",
        className
      )}
    >
      <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-xl bg-brand-soft text-brand-strong">
        {icon}
      </div>
      <h3 className="text-sm font-semibold text-ink">{title}</h3>
      <p className="mt-1 max-w-sm text-[12.5px] leading-6 text-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn("shimmer rounded-lg", className)} aria-hidden />;
}

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn("h-4 w-4 animate-spin text-brand", className)} aria-hidden />;
}

export function Alert({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "warning" | "danger" | "success";
  title?: string;
  children?: React.ReactNode;
  className?: string;
}) {
  const map = {
    info: { wrap: "border-sky-500/25 bg-sky-500/8 text-sky-800 dark:text-sky-300", icon: <Info className="h-3.5 w-3.5" /> },
    warning: { wrap: "border-amber-500/30 bg-amber-500/10 text-amber-800 dark:text-amber-300", icon: <CircleAlert className="h-3.5 w-3.5" /> },
    danger: { wrap: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-300", icon: <CircleAlert className="h-3.5 w-3.5" /> },
    success: { wrap: "border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300", icon: <Check className="h-3.5 w-3.5" /> },
  }[tone];
  return (
    <div className={cn("flex gap-2.5 rounded-lg border px-3 py-2.5 text-[12px] leading-5", map.wrap, className)}>
      <span className="mt-0.5 shrink-0">{map.icon}</span>
      <div className="min-w-0">
        {title && <p className="font-semibold">{title}</p>}
        {children}
      </div>
    </div>
  );
}

export function Progress({
  value,
  tone = "brand",
  className,
}: {
  value: number;
  tone?: "brand" | "warning" | "danger" | "success";
  className?: string;
}) {
  const color = {
    brand: "bg-brand",
    success: "bg-emerald-500",
    warning: "bg-amber-500",
    danger: "bg-red-500",
  }[tone];
  return (
    <div className={cn("h-1.5 w-full overflow-hidden rounded-full bg-subtle", className)}>
      <div
        className={cn("h-full rounded-full transition-[width] duration-500", color)}
        style={{ width: `${Math.min(100, Math.max(0, value * 100))}%` }}
      />
    </div>
  );
}

export function Avatar({
  name,
  className,
  src,
}: {
  name: string;
  className?: string;
  src?: string | null;
}) {
  return (
    <span
      className={cn(
        "flex h-7 w-7 shrink-0 items-center justify-center overflow-hidden rounded-full bg-brand-soft text-[10px] font-semibold text-brand-strong ring-1 ring-line",
        className
      )}
    >
      {src ? (
        <Image
          src={src}
          alt={name}
          width={96}
          height={96}
          unoptimized
          className="h-full w-full object-cover"
        />
      ) : (
        initials(name)
      )}
    </span>
  );
}

export function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="inline-flex h-5 min-w-5 items-center justify-center rounded border border-line bg-subtle px-1 font-mono text-[10px] font-medium text-muted">
      {children}
    </kbd>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Modal & confirmation
   ────────────────────────────────────────────────────────────────────────── */
export function Modal({
  open,
  onClose,
  title,
  description,
  children,
  footer,
  size = "md",
}: {
  open: boolean;
  onClose: () => void;
  title: string;
  description?: string;
  children: React.ReactNode;
  footer?: React.ReactNode;
  size?: "sm" | "md" | "lg" | "xl";
}) {
  React.useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", onKey);
    const previous = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = previous;
    };
  }, [open, onClose]);

  if (!open) return null;
  const width = {
    sm: "max-w-sm",
    md: "max-w-md",
    lg: "max-w-xl",
    xl: "max-w-3xl",
  }[size];

  return (
    <div className="fixed inset-0 z-[80] flex items-end justify-center p-3 sm:items-center sm:p-4" role="dialog" aria-modal="true" aria-label={title}>
      <div className="animate-fade-in absolute inset-0 bg-black/45 backdrop-blur-[3px]" onClick={onClose} />
      <div
        className={cn(
          "animate-scale-in relative flex max-h-[92vh] w-full flex-col overflow-hidden rounded-2xl border border-line bg-elevated shadow-lg",
          width
        )}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <div>
            <h2 className="text-[15px] font-semibold tracking-[-0.01em] text-ink">{title}</h2>
            {description && <p className="mt-0.5 text-[12px] text-muted">{description}</p>}
          </div>
          <IconButton label="Close" onClick={onClose} className="-mr-1 -mt-1">
            <X className="h-4 w-4" />
          </IconButton>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-wrap justify-end gap-2 border-t border-line bg-subtle/40 px-5 py-3.5">
            {footer}
          </div>
        )}
      </div>
    </div>
  );
}

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  description,
  confirmLabel = "Confirm",
  destructive,
  loading,
}: {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  description: React.ReactNode;
  confirmLabel?: string;
  destructive?: boolean;
  loading?: boolean;
}) {
  return (
    <Modal
      open={open}
      onClose={onClose}
      title={title}
      size="sm"
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button variant={destructive ? "danger" : "primary"} loading={loading} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="text-[13px] leading-6 text-muted">{description}</div>
    </Modal>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Menus, filters, pagination
   ────────────────────────────────────────────────────────────────────────── */
export function RowMenu({
  label = "Row actions",
  items,
  align = "right",
}: {
  label?: string;
  align?: "left" | "right";
  items: {
    label: string;
    icon?: React.ReactNode;
    onSelect: () => void;
    destructive?: boolean;
    separator?: boolean;
  }[];
}) {
  const [open, setOpen] = React.useState(false);
  const [position, setPosition] = React.useState<{ top: number; left: number } | null>(null);
  const triggerRef = React.useRef<HTMLSpanElement>(null);
  const width = 192;

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const rect = triggerRef.current?.getBoundingClientRect();
    if (!rect) return;
    const estimatedHeight = Math.min(360, items.length * 34 + 14);
    let top = rect.bottom + 6;
    if (top + estimatedHeight > window.innerHeight - 8) {
      top = Math.max(8, rect.top - estimatedHeight - 6);
    }
    let left = align === "right" ? rect.right - width : rect.left;
    left = Math.max(8, Math.min(left, window.innerWidth - width - 8));
    setPosition({ top, left });
    setOpen(true);
  };

  React.useEffect(() => {
    if (!open) return;
    const close = () => setOpen(false);
    window.addEventListener("resize", close);
    window.addEventListener("scroll", close, true);
    return () => {
      window.removeEventListener("resize", close);
      window.removeEventListener("scroll", close, true);
    };
  }, [open]);

  return (
    <>
      <span ref={triggerRef} className="inline-flex">
        <IconButton label={label} aria-expanded={open} aria-haspopup="menu" onClick={toggle}>
          <MoreHorizontal className="h-4 w-4" />
        </IconButton>
      </span>
      {open &&
        position &&
        createPortal(
          <>
            <button
              className="fixed inset-0 z-[74] cursor-default"
              aria-label="Close menu"
              onClick={() => setOpen(false)}
            />
            <div
              role="menu"
              aria-label={label}
              style={{ top: position.top, left: position.left, width }}
              className="animate-scale-in fixed z-[75] max-h-[min(360px,calc(100vh-16px))] overflow-y-auto rounded-xl border border-line bg-elevated p-1 shadow-lg"
            >
              {items.map((item, index) => (
                <React.Fragment key={`${item.label}-${index}`}>
                  {item.separator && <div className="my-1 h-px bg-line" />}
                  <button
                    role="menuitem"
                    onClick={() => {
                      setOpen(false);
                      item.onSelect();
                    }}
                    className={cn(
                      "flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-[12px] transition-colors hover:bg-subtle",
                      item.destructive ? "text-danger" : "text-ink"
                    )}
                  >
                    {item.icon && <span className="text-current opacity-70">{item.icon}</span>}
                    {item.label}
                  </button>
                </React.Fragment>
              ))}
            </div>
          </>,
          document.body
        )}
    </>
  );
}

export function SearchInput({
  value,
  onChange,
  placeholder = "Search…",
  className,
}: {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
}) {
  return (
    <div className={cn("relative", className)}>
      <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-faint" />
      <Input
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-8"
      />
    </div>
  );
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
  className,
}: {
  options: { value: T; label: React.ReactNode; count?: number }[];
  value: T;
  onChange: (value: T) => void;
  className?: string;
}) {
  return (
    <div className={cn("inline-flex max-w-full flex-wrap items-center gap-0.5 rounded-lg border border-line bg-subtle/60 p-0.5", className)}>
      {options.map((option) => (
        <button
          key={option.value}
          onClick={() => onChange(option.value)}
          className={cn(
            "inline-flex h-7 items-center gap-1.5 rounded-md px-2 text-[11.5px] font-medium transition-colors sm:px-2.5 sm:text-[12px]",
            value === option.value
              ? "bg-surface text-ink shadow-xs"
              : "text-muted hover:text-ink"
          )}
        >
          {option.label}
          {option.count !== undefined && (
            <span className={cn("hidden tabular-nums text-[10.5px] sm:inline", value === option.value ? "text-muted" : "text-faint")}>
              {option.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}

export function Pagination({
  page,
  pages,
  total,
  onPage,
  pageSize = 20,
  className,
}: {
  page: number;
  pages: number;
  total: number;
  onPage: (page: number) => void;
  pageSize?: number;
  className?: string;
}) {
  if (total === 0) return null;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, total);
  return (
    <div className={cn("flex flex-wrap items-center justify-between gap-3", className)}>
      <p className="text-[11.5px] text-muted">
        <span className="tabular-nums">{from}–{to}</span> of <span className="tabular-nums">{total}</span>
      </p>
      <div className="flex items-center gap-1.5">
        <Button size="icon" variant="outline" disabled={page <= 1} onClick={() => onPage(page - 1)} aria-label="Previous page">
          <ChevronLeft className="h-3.5 w-3.5" />
        </Button>
        <span className="px-2 text-[11.5px] tabular-nums text-muted">
          {page} / {pages}
        </span>
        <Button size="icon" variant="outline" disabled={page >= pages} onClick={() => onPage(page + 1)} aria-label="Next page">
          <ChevronRight className="h-3.5 w-3.5" />
        </Button>
      </div>
    </div>
  );
}

/* ──────────────────────────────────────────────────────────────────────────
   Table primitives
   ────────────────────────────────────────────────────────────────────────── */
export function Table({
  children,
  className,
  minWidth = "min-w-[680px]",
}: {
  children: React.ReactNode;
  className?: string;
  minWidth?: string;
}) {
  return (
    <div className="overflow-x-auto">
      <table className={cn("w-full border-collapse text-left text-[12.5px]", minWidth, className)}>
        {children}
      </table>
    </div>
  );
}

export function Th({
  children,
  className,
  align = "left",
}: {
  children?: React.ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}) {
  return (
    <th
      className={cn(
        "h-9 whitespace-nowrap border-b border-line bg-subtle/50 px-3 text-[10.5px] font-semibold uppercase tracking-[0.06em] text-faint",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className
      )}
    >
      {children}
    </th>
  );
}

export function Td({
  children,
  className,
  align = "left",
}: {
  children?: React.ReactNode;
  className?: string;
  align?: "left" | "right" | "center";
}) {
  return (
    <td
      className={cn(
        "h-11 border-b border-line px-3 align-middle text-ink last:border-b-0",
        align === "right" && "text-right",
        align === "center" && "text-center",
        className
      )}
    >
      {children}
    </td>
  );
}

export function Tr({
  children,
  className,
  onClick,
}: {
  children: React.ReactNode;
  className?: string;
  onClick?: () => void;
}) {
  return (
    <tr
      onClick={onClick}
      className={cn(
        "group transition-colors hover:bg-subtle/60",
        onClick && "cursor-pointer",
        className
      )}
    >
      {children}
    </tr>
  );
}
