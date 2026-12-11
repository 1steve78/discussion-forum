"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";

export type ToastType = "info" | "success" | "error";

interface BbsToast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextValue {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

const TOAST_TTL_MS = 4200;

const TOAST_STYLES: Record<
  ToastType,
  { container: string; prefix: string }
> = {
  error: {
    container: "border-crtred bg-crtblack text-crtred",
    prefix: "[ ! SYS_ERR ]",
  },
  success: {
    container: "border-phosphor bg-crtblack text-phosphor",
    prefix: "[ ✓ ACK_OK ]",
  },
  info: {
    container: "border-crtamber bg-crtblack text-crtamber",
    prefix: "[ * BBS_MSG ]",
  },
};

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toasts, setToasts] = useState<BbsToast[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());

  const dismissToast = useCallback((id: string) => {
    const timer = timersRef.current.get(id);
    if (timer !== undefined) {
      window.clearTimeout(timer);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const showToast = useCallback(
    (message: string, type: ToastType = "info") => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      setToasts((prev) => [...prev.slice(-3), { id, message, type }]);

      const timer = window.setTimeout(() => {
        dismissToast(id);
      }, TOAST_TTL_MS);
      timersRef.current.set(id, timer);
    },
    [dismissToast]
  );

  useEffect(() => {
    const activeTimers = timersRef.current;
    return () => {
      for (const timer of activeTimers.values()) {
        window.clearTimeout(timer);
      }
      activeTimers.clear();
    };
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="pointer-events-none fixed bottom-12 right-4 z-50 flex w-full max-w-sm flex-col gap-2 px-4 sm:px-0"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type];
          return (
            <div
              key={toast.id}
              role="status"
              className={`pointer-events-auto flex items-start justify-between gap-2 border p-3 font-mono text-xs ${style.container}`}
            >
              <div>
                <span className="mb-0.5 block font-bold uppercase">
                  {style.prefix}
                </span>
                <span>{toast.message}</span>
              </div>
              <button
                type="button"
                onClick={() => dismissToast(toast.id)}
                className="font-bold hover:opacity-75"
                aria-label="Dismiss notification"
              >
                [X]
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useBbsToast(): ToastContextValue {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useBbsToast must be used within a ToastProvider.");
  }
  return ctx;
}
