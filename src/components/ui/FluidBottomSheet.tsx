import React, { useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import {
  AnimatePresence,
  motion,
  useMotionValue,
  useTransform,
  animate,
  useReducedMotion,
  type AnimationPlaybackControls,
} from 'motion/react';
import {
  APPLE_SPRING_SHEET,
  project,
  rubberband,
} from '../../utils/fluidPhysics';
import { NativeApp } from '../../services/nativeApp';

export interface FluidBottomSheetProps {
  isOpen: boolean;
  onClose: () => void;
  ariaLabel?: string;
  ariaLabelledBy?: string;
  backdropId?: string;
  sheetId?: string;
  /** Extra classes for the sheet panel */
  className?: string;
  /** Center as a floating sheet on sm+ viewports (default false: anchored bottom sheet) */
  centerOnDesktop?: boolean;
  /** Prevent dismissal via Escape, scrim tap, or drag while an async action runs */
  dismissDisabled?: boolean;
  /** Optional header rendered inside the draggable grab-handle region */
  header?: React.ReactNode;
  /** Show the centered iOS-style grab handle pill at the top (default true) */
  showGrabHandle?: boolean;
  children: React.ReactNode;
}

interface PointerSample {
  y: number;
  t: number;
}

const INTERACTIVE_SELECTOR =
  'button, a, input, select, textarea, [role="button"], [data-no-sheet-drag="true"]';

const useIsomorphicLayoutEffect =
  typeof window !== 'undefined' ? useLayoutEffect : useEffect;

export const FluidBottomSheet: React.FC<FluidBottomSheetProps> = ({
  isOpen,
  onClose,
  ariaLabel,
  ariaLabelledBy,
  backdropId,
  sheetId,
  className = '',
  centerOnDesktop = false,
  dismissDisabled = false,
  header,
  showGrabHandle = true,
  children,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const sheetRef = useRef<HTMLDivElement | null>(null);
  const activeAnimRef = useRef<AnimationPlaybackControls | null>(null);
  const dismissedByDragRef = useRef(false);
  const isDismissingRef = useRef(false);

  // Pointer drag tracking refs (1:1 tracking without React re-renders)
  const isDraggingRef = useRef(false);
  const activePointerIdRef = useRef<number | null>(null);
  const dragStartClientYRef = useRef(0);
  const dragStartOffsetYRef = useRef(0);
  const samplesRef = useRef<PointerSample[]>([]);

  const getOffscreenY = useCallback(() => {
    const h = sheetRef.current?.offsetHeight;
    if (h && h > 0) return h + 32;
    if (typeof window !== 'undefined') {
      return Math.max(Math.round(window.innerHeight * 0.85), 560);
    }
    return 640;
  }, []);

  const y = useMotionValue(0);
  const sheetHeightMv = useMotionValue(560);

  // Live scrim opacity tracks sheet drag offset 1:1 continuously
  const scrimOpacity = useTransform([y, sheetHeightMv], (latest: number[]) => {
    const latestY = latest[0] ?? 0;
    const h = Math.max(latest[1] ?? 560, 240);
    const clampedY = Math.max(0, latestY);
    return Math.max(0, Math.min(1, 1 - clampedY / h));
  });

  // Synchronously position offscreen before first paint and launch interruptible spring entry
  useIsomorphicLayoutEffect(() => {
    if (!isOpen) return;

    dismissedByDragRef.current = false;
    isDismissingRef.current = false;
    isDraggingRef.current = false;
    activePointerIdRef.current = null;
    activeAnimRef.current?.stop();
    activeAnimRef.current = null;

    const measured = sheetRef.current?.offsetHeight;
    if (measured && measured > 0) {
      sheetHeightMv.set(measured);
    }

    if (prefersReducedMotion) {
      y.set(0);
      return;
    }

    const startY = measured && measured > 0 ? measured + 32 : getOffscreenY();
    y.set(startY);
    activeAnimRef.current = animate(y, 0, APPLE_SPRING_SHEET);

    return () => {
      activeAnimRef.current?.stop();
      activeAnimRef.current = null;
    };
  }, [isOpen, prefersReducedMotion, y, sheetHeightMv, getOffscreenY]);

  // Keep sheetHeightMv synchronized on resize so drag thresholds & scrim tracking stay exact
  useEffect(() => {
    if (!isOpen) return;
    const node = sheetRef.current;
    if (!node) return;

    const updateHeight = () => {
      const h = node.offsetHeight;
      if (h > 0) sheetHeightMv.set(h);
    };
    updateHeight();

    if (typeof ResizeObserver !== 'undefined') {
      const ro = new ResizeObserver(updateHeight);
      ro.observe(node);
      return () => ro.disconnect();
    }
  }, [isOpen, sheetHeightMv]);

  // Escape-key dismissal
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !dismissDisabled) {
        e.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, dismissDisabled, onClose]);

  const computeVelocityPxPerSec = (): number => {
    const samples = samplesRef.current;
    if (samples.length < 2) return 0;
    const newest = samples[samples.length - 1];
    // Find an older sample roughly 20-80ms prior for smooth instantaneous velocity
    let anchor = samples[0];
    for (let i = samples.length - 2; i >= 0; i--) {
      if (newest.t - samples[i].t >= 20) {
        anchor = samples[i];
        break;
      }
    }
    const dtSec = (newest.t - anchor.t) / 1000;
    if (dtSec <= 0.001) return 0;
    return (newest.y - anchor.y) / dtSec;
  };

  const handleDragPointerDown = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (dismissDisabled || isDismissingRef.current) return;
      if (e.button !== 0 && e.pointerType === 'mouse') return;

      // Never hijack taps on interactive controls (e.g., Close button inside header)
      const target = e.target as HTMLElement | null;
      if (target && target.closest(INTERACTIVE_SELECTOR)) return;

      activeAnimRef.current?.stop();
      activeAnimRef.current = null;

      isDraggingRef.current = true;
      activePointerIdRef.current = e.pointerId;
      dragStartClientYRef.current = e.clientY;
      dragStartOffsetYRef.current = y.get();
      samplesRef.current = [{ y: e.clientY, t: performance.now() }];

      try {
        e.currentTarget.setPointerCapture(e.pointerId);
      } catch {
        // Synthetic events in tests may not support pointer capture
      }
    },
    [dismissDisabled, y]
  );

  const handleDragPointerMove = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingRef.current || activePointerIdRef.current !== e.pointerId) {
        return;
      }

      const now = performance.now();
      const samples = samplesRef.current;
      samples.push({ y: e.clientY, t: now });
      // Keep only recent 120ms of pointer history
      while (samples.length > 8 && now - samples[0].t > 120) {
        samples.shift();
      }

      const rawDelta = e.clientY - dragStartClientYRef.current;
      const rawOffset = dragStartOffsetYRef.current + rawDelta;
      const dimension = sheetRef.current?.offsetHeight || sheetHeightMv.get() || 500;

      // 1:1 tracking downward; Apple rubberband resistance when dragging upward past y = 0
      const nextY =
        rawOffset < 0 ? rubberband(rawOffset, dimension) : rawOffset;
      y.set(nextY);
    },
    [y, sheetHeightMv]
  );

  const finishDrag = useCallback(
    (e: React.PointerEvent<HTMLDivElement>) => {
      if (!isDraggingRef.current || activePointerIdRef.current !== e.pointerId) {
        return;
      }

      isDraggingRef.current = false;
      activePointerIdRef.current = null;
      try {
        if (e.currentTarget.hasPointerCapture(e.pointerId)) {
          e.currentTarget.releasePointerCapture(e.pointerId);
        }
      } catch {
        // Ignore if pointer capture wasn't set
      }

      const currentY = y.get();
      const velocityY = computeVelocityPxPerSec();
      const sheetHeight =
        sheetRef.current?.offsetHeight || sheetHeightMv.get() || 500;
      const projectedY = currentY + project(velocityY, 0.995);

      const shouldDismiss =
        projectedY > sheetHeight * 0.32 || velocityY > 650;

      if (shouldDismiss && !dismissDisabled) {
        isDismissingRef.current = true;
        dismissedByDragRef.current = true;

        if (prefersReducedMotion) {
          NativeApp.triggerHaptic('light');
          onClose();
          return;
        }

        const exitTarget = Math.max(sheetHeight + 32, getOffscreenY());
        activeAnimRef.current = animate(y, exitTarget, {
          ...APPLE_SPRING_SHEET,
          velocity: Math.max(velocityY, 0),
          onComplete: () => {
            // Subtle haptic on the exact frame the sheet snaps closed
            NativeApp.triggerHaptic('light');
            onClose();
          },
        });
      } else {
        // Spring back cleanly to resting position carrying the release velocity
        activeAnimRef.current = animate(y, 0, {
          ...APPLE_SPRING_SHEET,
          velocity: velocityY,
        });
      }
    },
    [y, sheetHeightMv, dismissDisabled, prefersReducedMotion, onClose, getOffscreenY]
  );

  const handleScrimClick = () => {
    if (!dismissDisabled && !isDismissingRef.current) {
      onClose();
    }
  };

  const exitTransition = prefersReducedMotion
    ? { duration: 0.18, ease: 'easeOut' as const }
    : APPLE_SPRING_SHEET;

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          id={backdropId}
          className={`fixed inset-0 z-50 flex items-end justify-center ${
            centerOnDesktop ? 'sm:items-center sm:p-4' : ''
          }`}
        >
          {/* Dimming Scrim whose opacity tracks live drag offset 1:1 */}
          <motion.div
            aria-hidden="true"
            onClick={handleScrimClick}
            initial={prefersReducedMotion ? { opacity: 0 } : false}
            animate={prefersReducedMotion ? { opacity: 1 } : undefined}
            exit={prefersReducedMotion ? { opacity: 0 } : undefined}
            transition={
              prefersReducedMotion
                ? { duration: 0.18, ease: 'easeOut' }
                : undefined
            }
            className="fixed inset-0 bg-black/50 backdrop-blur-sm"
            style={prefersReducedMotion ? undefined : { opacity: scrimOpacity }}
          />

          {/* Interactive Sheet Surface */}
          <motion.div
            ref={sheetRef}
            id={sheetId}
            role="dialog"
            aria-modal="true"
            aria-label={ariaLabel}
            aria-labelledby={ariaLabelledBy}
            onClick={(e) => e.stopPropagation()}
            initial={prefersReducedMotion ? { opacity: 0 } : false}
            animate={prefersReducedMotion ? { opacity: 1 } : undefined}
            exit={
              prefersReducedMotion
                ? { opacity: 0 }
                : dismissedByDragRef.current
                ? { opacity: 0, transition: { duration: 0.01 } }
                : { y: getOffscreenY() }
            }
            transition={exitTransition}
            onAnimationComplete={(definition) => {
              if (
                !isOpen &&
                !dismissedByDragRef.current &&
                definition !== 'animate'
              ) {
                NativeApp.triggerHaptic('light');
              }
            }}
            style={prefersReducedMotion ? undefined : { y }}
            className={`relative z-10 w-full max-w-lg bg-[#FFFFFF] dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08] rounded-t-[28px] ${
              centerOnDesktop ? 'sm:rounded-[28px]' : ''
            } shadow-2xl flex flex-col overflow-hidden will-change-transform ${className}`}
          >
            {/* Draggable Grab Handle + Optional Header Region */}
            {(showGrabHandle || header) && (
              <div
                onPointerDown={handleDragPointerDown}
                onPointerMove={handleDragPointerMove}
                onPointerUp={finishDrag}
                onPointerCancel={finishDrag}
                className="shrink-0 touch-none select-none cursor-grab active:cursor-grabbing"
              >
                {showGrabHandle && (
                  <div className="pt-2.5 pb-1.5 flex justify-center">
                    <div
                      aria-hidden="true"
                      className="w-10 h-1 rounded-full bg-black/20 dark:bg-white/25"
                    />
                  </div>
                )}
                {header}
              </div>
            )}

            {/* Sheet Body & Footer */}
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
};
