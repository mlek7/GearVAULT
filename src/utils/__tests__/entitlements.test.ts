import { describe, expect, it } from 'vitest';
import {
  FREE_MAX_ACTIVE_SHOOTS,
  FREE_MAX_GEAR_ITEMS,
  FREE_MAX_MOODBOARD_ITEMS,
  canAddGear,
  canAddMoodboardItem,
  canAddShoot,
  getTierDisplayName,
  hasProFeature,
  hasStudioFeature,
  isPaidTier,
  type ProFeature,
  type StudioFeature,
} from '../entitlements';

describe('entitlements limits and feature gates', () => {
  it('defines expected free-tier numeric caps', () => {
    expect(FREE_MAX_GEAR_ITEMS).toBe(10);
    expect(FREE_MAX_ACTIVE_SHOOTS).toBe(2);
    expect(FREE_MAX_MOODBOARD_ITEMS).toBe(6);
  });

  describe('canAddGear', () => {
    it('allows free users up to 10 items and blocks the 11th', () => {
      expect(canAddGear('free', 0)).toBe(true);
      expect(canAddGear('free', 9)).toBe(true);
      expect(canAddGear('free', 10)).toBe(false);
      expect(canAddGear('free', 25)).toBe(false);
    });

    it('handles negative counts safely for free users', () => {
      expect(canAddGear('free', -3)).toBe(true);
    });

    it('allows unlimited gear for pro and studio tiers', () => {
      expect(canAddGear('pro', 10)).toBe(true);
      expect(canAddGear('pro', 500)).toBe(true);
      expect(canAddGear('studio', 1000)).toBe(true);
    });
  });

  describe('canAddShoot', () => {
    it('allows free users up to 2 active shoots and blocks the 3rd', () => {
      expect(canAddShoot('free', 0)).toBe(true);
      expect(canAddShoot('free', 1)).toBe(true);
      expect(canAddShoot('free', 2)).toBe(false);
      expect(canAddShoot('free', 5)).toBe(false);
    });

    it('allows unlimited shoots for pro and studio tiers', () => {
      expect(canAddShoot('pro', 2)).toBe(true);
      expect(canAddShoot('pro', 100)).toBe(true);
      expect(canAddShoot('studio', 100)).toBe(true);
    });
  });

  describe('canAddMoodboardItem', () => {
    it('allows free users up to 6 moodboard items and blocks the 7th', () => {
      expect(canAddMoodboardItem('free', 0)).toBe(true);
      expect(canAddMoodboardItem('free', 5)).toBe(true);
      expect(canAddMoodboardItem('free', 6)).toBe(false);
      expect(canAddMoodboardItem('free', 12)).toBe(false);
    });

    it('allows unlimited moodboard items for pro and studio tiers', () => {
      expect(canAddMoodboardItem('pro', 6)).toBe(true);
      expect(canAddMoodboardItem('studio', 200)).toBe(true);
    });
  });

  describe('hasProFeature', () => {
    const proFeatures: ProFeature[] = [
      'exif_verify',
      'insurance_export',
      'web_extract',
      'morning_alerts',
      'kit_card_unbranded',
    ];

    it('blocks all Pro features for free tier', () => {
      for (const feature of proFeatures) {
        expect(hasProFeature('free', feature)).toBe(false);
      }
    });

    it('unlocks all Pro features for both pro and studio tiers', () => {
      for (const feature of proFeatures) {
        expect(hasProFeature('pro', feature)).toBe(true);
        expect(hasProFeature('studio', feature)).toBe(true);
      }
    });
  });

  describe('hasStudioFeature', () => {
    const studioFeatures: StudioFeature[] = [
      'kit_templates',
      'shared_packing',
      'client_moodboards',
    ];

    it('unlocks Studio features exclusively for studio tier', () => {
      for (const feature of studioFeatures) {
        expect(hasStudioFeature('free', feature)).toBe(false);
        expect(hasStudioFeature('pro', feature)).toBe(false);
        expect(hasStudioFeature('studio', feature)).toBe(true);
      }
    });
  });

  describe('tier display helpers', () => {
    it('identifies paid tiers and display names accurately', () => {
      expect(isPaidTier('free')).toBe(false);
      expect(isPaidTier('pro')).toBe(true);
      expect(isPaidTier('studio')).toBe(true);

      expect(getTierDisplayName('free')).toBe('Free');
      expect(getTierDisplayName('pro')).toBe('Pro');
      expect(getTierDisplayName('studio')).toBe('Studio');
    });
  });
});
