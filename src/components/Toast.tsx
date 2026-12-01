import React, { createContext, useContext, useState, useCallback, type ReactNode } from 'react';
import { X, Check, AlertCircle, Info } from 'lucide-react';

type ToastType = 'success' | 'error' | 'info' | 'warning';

interface Toast {
  id: string;
  message: string;
  type: ToastType;
}

interface ToastContextType {
  showToast: (message: string, type?: ToastType) => void;
}

const ToastContext = createContext<ToastContextType | undefined>(undefined);

// eslint-disable-next-line react-refresh/only-export-components -- the hook belongs with its provider
export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) throw new Error('useToast must be used within ToastProvider');
  return context;
};

const icon = {
  success: <Check className="w-4 h-4 text-mist" strokeWidth={2} />,
  error: <AlertCircle className="w-4 h-4 text-error-200" strokeWidth={1.5} />,
  warning: <AlertCircle className="w-4 h-4 text-warning-200" strokeWidth={1.5} />,
  info: <Info className="w-4 h-4 text-neutral-300" strokeWidth={1.5} />,
};

// Strip trailing exclamation marks and periods from older call sites
const tidy = (m: string) => m.replace(/[!.]+$/, '');

export const ToastProvider: React.FC<{ children: ReactNode }> = ({ children }) => {
  const [toasts, setToasts] = useState<Toast[]>([]);

  const showToast = useCallback((message: string, type: ToastType = 'info') => {
    const id = `${Date.now()}-${Math.random()}`;
    const text = tidy(message);
    setToasts((prev) => (prev.some((t) => t.message === text) ? prev : [...prev.slice(-2), { id, message: text, type }]));
    setTimeout(() => setToasts((prev) => prev.filter((t) => t.id !== id)), 4000);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div className="fixed bottom-5 left-1/2 -translate-x-1/2 sm:left-auto sm:right-5 sm:translate-x-0 z-[70] flex flex-col gap-2 w-[calc(100%-2.5rem)] sm:w-auto" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className="flex items-center gap-3 rounded-xl bg-neutral-900 text-neutral-50 pl-4 pr-2 py-2.5 shadow-strong text-sm sm:max-w-sm animate-fade-in"
          >
            {icon[t.type]}
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => setToasts((prev) => prev.filter((x) => x.id !== t.id))}
              className="h-7 w-7 inline-flex items-center justify-center rounded-md text-neutral-400 hover:text-neutral-50 hover:bg-neutral-50/10"
              aria-label="Dismiss"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};
