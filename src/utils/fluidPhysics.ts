/**
 * Apple WWDC "Designing Fluid Interfaces" Physics Primitives
 *
 * Pure, deterministic helpers for exponential momentum projection,
 * rubberband boundary resistance, and perceptual spring presets.
 */

/**
 * Projects the resting displacement (in px) from an initial gesture velocity
 * using exponential deceleration (Apple UIScrollView projection formula).
 *
 * @param initialVelocityPxPerSec Release velocity in pixels per second.
 * @param decelerationRate Per-millisecond velocity retention factor
 *   (default 0.998 = UIScrollView normal; 0.990 = fast deceleration / shorter travel).
 */
export function project(
  initialVelocityPxPerSec: number,
  decelerationRate: number = 0.998
): number {
  if (initialVelocityPxPerSec === 0) return 0;
  return (
    ((initialVelocityPxPerSec / 1000) * decelerationRate) /
    (1 - decelerationRate)
  );
}

/**
 * Applies soft logarithmic-like boundary resistance when dragging past a limit
 * (Apple UIScrollView rubber-banding formula).
 *
 * @param overshoot Distance dragged past the boundary (positive or negative, in px).
 * @param dimension Reference container dimension (in px, must be > 0).
 * @param constant Resistance coefficient (Apple default = 0.55).
 */
export function rubberband(
  overshoot: number,
  dimension: number,
  constant: number = 0.55
): number {
  if (overshoot === 0 || dimension <= 0) return 0;
  return (
    (overshoot * dimension * constant) /
    (dimension + constant * Math.abs(overshoot))
  );
}

/** Critically damped, zero-overshoot spring for menus, tabs, and repositioning */
export const APPLE_SPRING_DEFAULT = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.38,
};

/** Interruptible critically damped spring for sheet presentation and snapping */
export const APPLE_SPRING_SHEET = {
  type: 'spring' as const,
  bounce: 0,
  duration: 0.35,
};

/** Subtle perceptual bounce reserved for momentum-driven flick transitions */
export const APPLE_SPRING_FLICK = {
  type: 'spring' as const,
  bounce: 0.16,
  duration: 0.36,
};
