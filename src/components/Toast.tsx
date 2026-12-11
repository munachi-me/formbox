"use client";

import * as React from "react";
import { CheckCircle2, Info, X, XCircle } from "lucide-react";

type ToastKind = "success" | "error" | "info";
interface ToastItem {
  id: number;
  kind: ToastKind;
  message: string;
}

const ToastContext = React.createContext<{
  toast: (message: string, kind?: ToastKind) => void;
}>({ toast: () => {} });

export function useToast() {
  return React.useContext(ToastContext);
}

const kindStyles: Record<ToastKind, { icon: React.ReactNode; accent: string }> = {
  success: {
    icon: <CheckCircle2 className="h-4 w-4 text-emerald-500" aria-hidden />,
    accent: "bg-emerald-500",
  },
  error: {
    icon: <XCircle className="h-4 w-4 text-red-500" aria-hidden />,
    accent: "bg-red-500",
  },
  info: {
    icon: <Info className="h-4 w-4 text-brand" aria-hidden />,
    accent: "bg-brand",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = React.useState<ToastItem[]>([]);
  const idRef = React.useRef(0);

  const dismiss = React.useCallback((id: number) => {
    setToasts((t) => t.filter((x) => x.id !== id));
  }, []);

  const toast = React.useCallback(
    (message: string, kind: ToastKind = "success") => {
      const id = ++idRef.current;
      setToasts((t) => [...t.slice(-3), { id, kind, message }]);
      setTimeout(() => dismiss(id), 4400);
    },
    [dismiss]
  );

  return (
    <ToastContext.Provider value={{ toast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-4 right-4 z-[120] flex w-[min(92vw,380px)] flex-col gap-2"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="animate-toast-in pointer-events-auto relative flex items-start gap-2.5 overflow-hidden rounded-xl border border-line bg-elevated p-3 pl-4 shadow-lg"
          >
            <span className={`absolute inset-y-0 left-0 w-[3px] ${kindStyles[t.kind].accent}`} />
            <span className="mt-px shrink-0">{kindStyles[t.kind].icon}</span>
            <p className="flex-1 text-[12.5px] leading-5 text-ink">{t.message}</p>
            <button
              onClick={() => dismiss(t.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-faint transition-colors hover:text-ink"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}
