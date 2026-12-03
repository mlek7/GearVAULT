import { SubscriptionTier } from '../types';

export const FREE_MAX_GEAR_ITEMS = 10;
export const FREE_MAX_ACTIVE_SHOOTS = 2;
export const FREE_MAX_MOODBOARD_ITEMS = 6;

export type ProFeature =
  | 'exif_verify'
  | 'insurance_export'
  | 'web_extract'
  | 'morning_alerts'
  | 'kit_card_unbranded';

export type StudioFeature =
  | 'kit_templates'
  | 'shared_packing'
  | 'client_moodboards';

const PRO_FEATURES = new Set<ProFeature>([
  'exif_verify',
  'insurance_export',
  'web_extract',
  'morning_alerts',
  'kit_card_unbranded',
]);

const STUDIO_FEATURES = new Set<StudioFeature>([
  'kit_templates',
  'shared_packing',
  'client_moodboards',
]);

export function isPaidTier(tier: SubscriptionTier): boolean {
  return tier === 'pro' || tier === 'studio';
}

export function canAddGear(
  tier: SubscriptionTier,
  currentGearCount: number
): boolean {
  if (isPaidTier(tier)) return true;
  return Math.max(0, currentGearCount) < FREE_MAX_GEAR_ITEMS;
}

export function canAddShoot(
  tier: SubscriptionTier,
  currentShootCount: number
): boolean {
  if (isPaidTier(tier)) return true;
  return Math.max(0, currentShootCount) < FREE_MAX_ACTIVE_SHOOTS;
}

export function canAddMoodboardItem(
  tier: SubscriptionTier,
  currentMoodboardCount: number
): boolean {
  if (isPaidTier(tier)) return true;
  return Math.max(0, currentMoodboardCount) < FREE_MAX_MOODBOARD_ITEMS;
}

export function hasProFeature(
  tier: SubscriptionTier,
  feature: ProFeature
): boolean {
  if (!PRO_FEATURES.has(feature)) return false;
  return tier === 'pro' || tier === 'studio';
}

export function hasStudioFeature(
  tier: SubscriptionTier,
  feature: StudioFeature
): boolean {
  if (!STUDIO_FEATURES.has(feature)) return false;
  return tier === 'studio';
}

export function getTierDisplayName(tier: SubscriptionTier): string {
  switch (tier) {
    case 'studio':
      return 'Studio';
    case 'pro':
      return 'Pro';
    default:
      return 'Free';
  }
}
