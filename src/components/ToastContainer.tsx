import React from 'react';
import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';
import { useKonsulink } from '../context/KonsulinkContext';

export function ToastContainer() {
  const { toasts, dismissToast } = useKonsulink();

  if (toasts.length === 0) return null;

  return (
    <div
      aria-live="polite"
      className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-[calc(100vw-2rem)] pointer-events-none"
    >
      {toasts.map((toast) => {
        const Icon =
          toast.variant === 'success'
            ? CheckCircle2
            : toast.variant === 'warning' || toast.variant === 'error'
              ? AlertCircle
              : Info;
        const iconColor =
          toast.variant === 'success'
            ? 'text-[#15803D]'
            : toast.variant === 'warning'
              ? 'text-[#B45309]'
              : toast.variant === 'error'
                ? 'text-[#BE123C]'
                : 'text-[#734EC4]';

        return (
          <div
            key={toast.id}
            className="pointer-events-auto bg-white border border-[#E1D7F5] rounded-xl shadow-lg px-4 py-3 flex items-start gap-3 transition-all duration-200"
          >
            <Icon className={`w-5 h-5 mt-0.5 shrink-0 ${iconColor}`} />
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-[#1F1B2E]">{toast.title}</p>
              {toast.description && (
                <p className="text-xs text-[#5E5773] mt-0.5 leading-relaxed">{toast.description}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Tutup notifikasi"
              className="text-[#5E5773] hover:text-[#1F1B2E] p-1 rounded-lg focus-visible:outline-2 focus-visible:outline-[#734EC4]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
