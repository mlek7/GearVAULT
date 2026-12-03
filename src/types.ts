export type GearCategory =
  | 'Camera Body'
  | 'Lens'
  | 'Lighting'
  | 'Audio'
  | 'Monitor'
  | 'Tripod'
  | 'Gimbal'
  | 'Drone'
  | 'Batteries/Memory Cards'
  | 'Accessories';

export const GEAR_CATEGORIES: GearCategory[] = [
  'Camera Body',
  'Lens',
  'Lighting',
  'Audio',
  'Monitor',
  'Tripod',
  'Gimbal',
  'Drone',
  'Batteries/Memory Cards',
  'Accessories',
];

export interface GearExifMetadata {
  cameraMake?: string;
  cameraModel?: string;
  lensModel?: string;
  lensSerialNumber?: string;
  bodySerialNumber?: string;
  shutterCount?: number;
  firmwareVersion?: string;
  focalLength?: string;
  maxAperture?: string;
  iso?: number;
  shutterSpeed?: string;
  verifiedAt?: string;
  rawTags?: Record<string, any>;
}

export interface CineDGearItem {
  id: string;
  type: 'camera' | 'lens';
  brand: string;
  model: string;
  sensor?: string | null;
  sensorWidth?: string | null;
  sensorHeight?: string | null;
  mounts: string[];
  focalLength?: string | null;
  aperture?: string | null;
  weightG?: number | null;
  dimensions?: string | null;
  filterThread?: string | null;
  releaseDate?: string | null;
  imageUrl?: string | null;
  sourceUrl: string;
}

export interface GearSpecs {
  sensor?: string | null;
  sensorWidth?: string | null;
  sensorHeight?: string | null;
  mounts?: string[];
  focalLength?: string | null;
  aperture?: string | null;
  weightG?: number | null;
  dimensions?: string | null;
  filterThread?: string | null;
  releaseDate?: string | null;
  [key: string]: any;
}

export interface GearItem {
  id: string;
  name: string;
  category: GearCategory;
  subcategory?: string;
  serialNumber: string;
  image: string;
  notes: string;
  brand?: string;
  createdAt: string;
  exifMetadata?: GearExifMetadata;
  specs?: GearSpecs;
  keySpecs?: Record<string, any>;
  source?: 'cined' | 'lightbag-db' | 'manual' | 'exif';
  sourceId?: string;
  sourceUrl?: string;
  officialUrl?: string;
  purchaseValue?: number;
  purchaseDate?: string;
}

export interface GearDbSearchResult {
  id: string;
  type: string;
  category: GearCategory;
  subcategory?: string;
  brand: string;
  model: string;
  keySpecs?: Record<string, any>;
  specs?: GearSpecs;
  sensor?: string | null;
  mounts?: string[];
  focalLength?: string | null;
  aperture?: string | null;
  weightG?: number | null;
  weight?: string | number | null;
  dimensions?: string | null;
  filterThread?: string | null;
  releaseDate?: string | null;
  imageUrl?: string | null;
  sourceUrl?: string;
  officialUrl?: string;
  source: 'cined' | 'lightbag-db';
}

export type ShootType =
  | 'Wedding'
  | 'Portrait'
  | 'Commercial'
  | 'Fashion'
  | 'Event'
  | 'Editorial'
  | 'Landscape';

export const SHOOT_TYPES: ShootType[] = [
  'Wedding',
  'Portrait',
  'Commercial',
  'Fashion',
  'Event',
  'Editorial',
  'Landscape',
];

export interface Shoot {
  id: string;
  title: string;
  clientName: string;
  dateTime: string; // ISO format: YYYY-MM-DDTHH:mm
  location: string;
  shootType: ShootType | string;
  generalNotes: string;
  createdAt: string;
}

export type PackingStatus = 'Needed' | 'Packed' | 'Missing';

export interface PackingItem {
  id: string;
  shootId: string;
  gearId: string;
  status: PackingStatus;
  customNotes?: string;
}

export interface MoodboardItem {
  id: string;
  shootId: string;
  imageUrl: string;
  caption: string;
  externalLink?: string;
  colorPalette?: string[];
  category?: 'Posing' | 'Lighting' | 'Styling' | 'Color/Grade' | 'Location';
  createdAt: string;
}

export interface AlertNotification {
  id: string;
  shootId: string;
  shootTitle: string;
  type: 'morning_review' | 'two_hour_critical' | 'custom_check';
  title: string;
  message: string;
  timestamp: string;
  missingItems?: string[];
  read: boolean;
  priority: 'normal' | 'high' | 'critical';
}

export type AuthProvider = 'github' | 'google' | 'apple' | 'email';

export interface GitHubSyncMetadata {
  gistId?: string;
  gistUrl?: string;
  rawUrl?: string;
  lastSyncedAt?: string;
  lastCommitSha?: string;
  autoSyncEnabled?: boolean;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
  avatarUrl?: string;
  provider: AuthProvider;
  role?: string;
  studioName?: string;
  createdAt?: string;
  lastLoginAt?: string;
  emailVerified?: boolean;
}

export interface VaultBackupPayload {
  version: string;
  exportedAt: string;
  photographer: {
    name: string;
    studioName?: string;
    email: string;
    githubUsername?: string;
  };
  gear: GearItem[];
  shoots: Shoot[];
  packing: PackingItem[];
  moodboards: MoodboardItem[];
  settings: AppSettings;
}

export interface AuthState {
  user: UserProfile | null;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export type ThemeMode = 'light' | 'dark' | 'system';
export type TempUnit = 'C' | 'F';
export type TimeFormat = '24h' | '12h';
export type DateFormat = 'dd/mm/yyyy' | 'mm/dd/yyyy' | 'yyyy-mm-dd';

export interface AppSettings {
  theme?: ThemeMode;
  tempUnit?: TempUnit;
  timeFormat?: TimeFormat;
  dateFormat?: DateFormat;
  morningAlertTime: string; // e.g. "06:00"
  enableMorningAlerts: boolean;
  enableTwoHourCriticalAlert: boolean;
  photographerName: string;
  studioName: string;
  soundEnabled: boolean;
  selectedCity?: string;
  enableGitHubAutoSync?: boolean;
}

export type NavigationTab = 'dashboard' | 'calendar' | 'weather' | 'gear_vault' | 'moodboards' | 'settings';

export type WeatherConditionCode = 'sunny' | 'partly-cloudy' | 'cloudy' | 'rain' | 'windy' | 'fog';

export interface WeatherHourlyItem {
  time: string;
  tempF: number;
  conditionCode: WeatherConditionCode;
  conditionText: string;
  isGoldenHour?: boolean;
  isBlueHour?: boolean;
  rainProb: number;
  lightType: string;
}

export interface WeatherDailyItem {
  dayName: string;
  dateStr: string;
  tempHighF: number;
  tempLowF: number;
  conditionCode: WeatherConditionCode;
  conditionText: string;
  goldenHour: string;
  rainProb: number;
}

export interface WeatherForecastData {
  locationName: string;
  shootDate?: string;
  temperatureF: number;
  temperatureC: number;
  conditionText: string;
  conditionCode: WeatherConditionCode;
  precipitationProb: number;
  windSpeedMph: number;
  windGustMph: number;
  humidity: number;
  uvIndex: number;
  sunrise: string;
  sunset: string;
  goldenHourMorning: string;
  goldenHourEvening: string;
  blueHourEvening: string;
  lightingQuality: 'Peak Golden Hour' | 'Soft Diffused' | 'Direct Harsh Sun' | 'Moody Overcast' | 'Blue Hour Drama';
  gearRecommendations: string[];
  hourly: WeatherHourlyItem[];
  daily: WeatherDailyItem[];
}

export type SubscriptionTier = 'free' | 'pro' | 'studio';

export type BillingPeriod = 'monthly' | 'annual' | 'lifetime';

export interface SubscriptionState {
  tier: SubscriptionTier;
  isActive: boolean;
  billingPeriod?: BillingPeriod;
  expiresAt?: string;
  willRenew?: boolean;
  isTrial?: boolean;
  source: 'revenuecat' | 'web-preview' | 'none';
}

export type PaywallTriggerReason =
  | 'gear_limit'
  | 'shoot_limit'
  | 'moodboard_limit'
  | 'insurance_export'
  | 'exif_verify'
  | 'web_extract'
  | 'morning_alerts'
  | 'kit_card_unbranded'
  | 'studio_feature'
  | 'settings_upgrade'
  | 'general';

