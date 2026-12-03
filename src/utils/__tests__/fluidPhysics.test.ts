import { describe, it, expect } from 'vitest';
import {
  project,
  rubberband,
  APPLE_SPRING_DEFAULT,
  APPLE_SPRING_SHEET,
  APPLE_SPRING_FLICK,
} from '../fluidPhysics';

describe('fluidPhysics', () => {
  describe('project()', () => {
    it('returns 0 for zero velocity', () => {
      expect(project(0)).toBe(0);
      expect(Object.is(project(0), -0)).toBe(false);
    });

    it('projects positive flick velocity using exponential deceleration', () => {
      // (1000 / 1000) * 0.998 / (1 - 0.998) = 499
      expect(project(1000)).toBeCloseTo(499, 6);
      expect(project(500)).toBeCloseTo(249.5, 6);
    });

    it('projects negative flick velocity symmetrically', () => {
      const positive = project(1200, 0.995);
      const negative = project(-1200, 0.995);
      expect(negative).toBeLessThan(0);
      expect(negative).toBeCloseTo(-positive, 6);
    });

    it('yields shorter travel under faster deceleration (0.990 vs 0.998)', () => {
      const normalDecelTravel = project(1000, 0.998);
      const fastDecelTravel = project(1000, 0.99);
      const sheetDecelTravel = project(1000, 0.995);

      expect(fastDecelTravel).toBeLessThan(sheetDecelTravel);
      expect(sheetDecelTravel).toBeLessThan(normalDecelTravel);
    });
  });

  describe('rubberband()', () => {
    it('returns 0 for zero overshoot or non-positive dimension', () => {
      expect(rubberband(0, 500)).toBe(0);
      expect(rubberband(100, 0)).toBe(0);
      expect(rubberband(100, -200)).toBe(0);
    });

    it('applies monotonic progressive resistance always strictly less than raw overshoot', () => {
      const dimension = 400;
      const inputs = [10, 40, 100, 250, 600];
      const outputs = inputs.map((x) => rubberband(x, dimension));

      for (let i = 0; i < inputs.length; i++) {
        expect(outputs[i]).toBeGreaterThan(0);
        expect(outputs[i]).toBeLessThan(inputs[i]);
        if (i > 0) {
          expect(outputs[i]).toBeGreaterThan(outputs[i - 1]);
          // Resistance increases progressively (secant slope strictly decreases)
          const prevRatio = outputs[i - 1] / inputs[i - 1];
          const currRatio = outputs[i] / inputs[i];
          expect(currRatio).toBeLessThan(prevRatio);
        }
      }
    });

    it('handles negative overshoot symmetrically', () => {
      const dimension = 500;
      for (const delta of [15, 80, 320]) {
        const pos = rubberband(delta, dimension);
        const neg = rubberband(-delta, dimension);
        expect(neg).toBeCloseTo(-pos, 8);
        expect(Math.abs(neg)).toBeLessThan(delta);
      }
    });
  });

  describe('Apple spring presets', () => {
    it('exposes critically damped default/sheet springs and subtle bounce flick spring', () => {
      expect(APPLE_SPRING_DEFAULT).toEqual({
        type: 'spring',
        bounce: 0,
        duration: 0.38,
      });
      expect(APPLE_SPRING_SHEET).toEqual({
        type: 'spring',
        bounce: 0,
        duration: 0.35,
      });
      expect(APPLE_SPRING_FLICK).toEqual({
        type: 'spring',
        bounce: 0.16,
        duration: 0.36,
      });
    });
  });
});
