import { describe, it, expect } from 'vitest';
import { lightbagGearDb } from '../lightbagGearDb';

describe('lightbagGearDb', () => {
  it('loads gear records from the local Lightbag gear database JSON', () => {
    const items = lightbagGearDb.getItems();
    expect(Array.isArray(items)).toBe(true);
    expect(items.length).toBeGreaterThan(0);
    expect(items[0]).toHaveProperty('id');
    expect(items[0]).toHaveProperty('brand');
    expect(items[0]).toHaveProperty('model');
  });

  it('finds items by brand and model query', () => {
    const results = lightbagGearDb.search('Aputure', 'all', 20);
    expect(results.length).toBeGreaterThan(0);
    expect(results.some((item) => item.brand.toLowerCase().includes('aputure'))).toBe(true);
  });

  it('normalizes plural category names like lights, monitors, and tripods', () => {
    const lightsPlural = lightbagGearDb.search('', 'lights', 50);
    const lightsSingular = lightbagGearDb.search('', 'light', 50);
    expect(lightsPlural.length).toBeGreaterThan(0);
    expect(lightsPlural.length).toBe(lightsSingular.length);
    expect(lightsPlural.every((i) => i.category === 'light')).toBe(true);

    const monitors = lightbagGearDb.search('', 'monitors', 50);
    expect(monitors.length).toBeGreaterThan(0);
    expect(monitors.every((i) => i.category === 'monitor')).toBe(true);
  });

  it('respects the limit parameter and returns empty array for non-matching queries', () => {
    const limited = lightbagGearDb.search('', 'all', 3);
    expect(limited.length).toBeLessThanOrEqual(3);

    const none = lightbagGearDb.search('definitely-not-a-real-camera-gear-xyz-9999', 'all', 20);
    expect(none).toEqual([]);
  });

  it('matches multi-word queries regardless of spacing or punctuation', () => {
    const results = lightbagGearDb.search('DJI Mic 2', 'audio', 10);
    expect(results.length).toBeGreaterThan(0);
    expect(results[0].brand.toLowerCase()).toBe('dji');
  });
});
