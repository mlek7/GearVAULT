import React, { useEffect } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { RotateCcw, X, AlertCircle, CheckCircle2 } from 'lucide-react';
import { APPLE_SPRING_DEFAULT } from '../../utils/fluidPhysics';

export interface ToastMessage {
  id: string;
  message: string;
  tone?: 'default' | 'error' | 'success';
  undoLabel?: string;
  onUndo?: () => void;
  durationMs?: number;
}

interface ToastProps {
  toast: ToastMessage | null;
  onDismiss: () => void;
}

export const Toast: React.FC<ToastProps> = ({ toast, onDismiss }) => {
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    if (!toast) return;
    const ms = toast.durationMs ?? 4000;
    const timer = window.setTimeout(() => {
      onDismiss();
    }, ms);
    return () => window.clearTimeout(timer);
  }, [toast, onDismiss]);

  return (
    <div
      aria-live="polite"
      aria-atomic="true"
      className="fixed bottom-24 left-1/2 -translate-x-1/2 z-50 w-[calc(100%-2rem)] max-w-sm pointer-events-none flex justify-center"
    >
      <AnimatePresence mode="wait">
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 16, scale: 0.96 }
            }
            animate={
              prefersReducedMotion
                ? { opacity: 1 }
                : { opacity: 1, y: 0, scale: 1 }
            }
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : { opacity: 0, y: 10, scale: 0.97 }
            }
            transition={
              prefersReducedMotion
                ? { duration: 0.15, ease: 'easeOut' }
                : APPLE_SPRING_DEFAULT
            }
            className={`apple-glass-chrome pointer-events-auto flex items-center gap-2.5 pl-4 pr-2 py-2 rounded-full shadow-[0_12px_32px_rgba(0,0,0,0.28)] border text-xs font-medium max-w-full ${
              toast.tone === 'error'
                ? 'bg-[#2C1215]/95 text-white border-[#FF2D20]/40'
                : 'bg-[#161618]/92 dark:bg-[#242426]/95 text-white border-white/15'
            }`}
          >
            {toast.tone === 'error' && (
              <AlertCircle className="w-4 h-4 text-[#FF2D20] shrink-0" />
            )}
            {toast.tone === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-[#30D158] shrink-0" />
            )}

            <span className="truncate flex-1">{toast.message}</span>

            {toast.onUndo && (
              <button
                type="button"
                onClick={() => {
                  const undoFn = toast.onUndo;
                  onDismiss();
                  undoFn?.();
                }}
                className="inline-flex items-center gap-1 min-h-[36px] px-3 rounded-full bg-white/15 hover:bg-white/25 text-white font-semibold text-xs shrink-0 cursor-pointer transition-colors"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>{toast.undoLabel || 'Undo'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={onDismiss}
              aria-label="Dismiss notification"
              className="min-w-[36px] min-h-[36px] rounded-full flex items-center justify-center text-white/75 hover:text-white hover:bg-white/10 shrink-0 cursor-pointer transition-colors"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
