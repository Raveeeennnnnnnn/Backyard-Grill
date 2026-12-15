import {AlertCircle, CheckCircle2, Info, X} from 'lucide-react';
import {IconButton} from './ui/Button';

export type ToastType = 'success' | 'error' | 'info';

export interface ToastMessage {
  id: string;
  type: ToastType;
  title: string;
  description?: string;
}

interface ToastContainerProps {
  toasts: ToastMessage[];
  onDismiss: (id: string) => void;
  hasFloatingTray?: boolean;
}

export function ToastContainer({
  toasts,
  onDismiss,
  hasFloatingTray = false,
}: ToastContainerProps) {
  if (toasts.length === 0) return null;

  const bottomOffsetClass = hasFloatingTray
    ? 'bottom-[max(5rem,calc(env(safe-area-inset-bottom)+4.25rem))] sm:bottom-[max(5.5rem,calc(env(safe-area-inset-bottom)+4.75rem))]'
    : 'bottom-[max(1rem,env(safe-area-inset-bottom))] sm:bottom-[max(1.5rem,env(safe-area-inset-bottom))]';

  return (
    <div
      aria-live="polite"
      aria-label="Notifications"
      className={`pointer-events-none fixed right-4 left-4 z-[70] flex flex-col gap-2.5 sm:right-6 sm:left-auto sm:w-full sm:max-w-sm ${bottomOffsetClass}`}
    >
      {toasts.map((toast) => {
        const icon =
          toast.type === 'success' ? (
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400"
              aria-hidden="true"
            />
          ) : toast.type === 'error' ? (
            <AlertCircle
              className="mt-0.5 h-4 w-4 shrink-0 text-red-600 dark:text-red-400"
              aria-hidden="true"
            />
          ) : (
            <Info
              className="mt-0.5 h-4 w-4 shrink-0 text-[#9a6b16] dark:text-[#e2bd72]"
              aria-hidden="true"
            />
          );

        return (
          <div
            key={toast.id}
            role="status"
            className="pointer-events-auto flex items-start gap-3 rounded-xl border border-stone-200 bg-white/[0.98] p-3.5 text-stone-900 shadow-lg transition-[opacity,transform] dark:border-[#cfa24a]/35 dark:bg-[#15110e]/[0.98] dark:text-[#efe7d8] dark:shadow-[0_14px_40px_rgba(0,0,0,0.65)]"
          >
            {icon}
            <div className="min-w-0 flex-1">
              <p className="text-sm font-semibold leading-snug">{toast.title}</p>
              {toast.description && (
                <p className="mt-0.5 text-xs leading-relaxed text-stone-600 dark:text-[#a1968a]">
                  {toast.description}
                </p>
              )}
            </div>
            <IconButton
              variant="ghost"
              size="sm"
              onClick={() => onDismiss(toast.id)}
              aria-label="Dismiss notification"
              className="h-7 w-7"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </IconButton>
          </div>
        );
      })}
    </div>
  );
}
