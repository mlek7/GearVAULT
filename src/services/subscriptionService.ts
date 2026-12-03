import { Capacitor } from '@capacitor/core';
import {
  Purchases,
  type CustomerInfo,
  type PurchasesOffering,
  type PurchasesPackage,
} from '@revenuecat/purchases-capacitor';
import { BillingPeriod, SubscriptionState, SubscriptionTier } from '../types';

export const REVENUECAT_PRODUCT_IDS = {
  proMonthly: 'lightbag_pro_monthly',
  proAnnual: 'lightbag_pro_annual',
  studioMonthly: 'lightbag_studio_monthly',
  studioAnnual: 'lightbag_studio_annual',
  founderLifetime: 'lightbag_founder_lifetime',
} as const;

export const REVENUECAT_ENTITLEMENTS = {
  pro: 'pro',
  studio: 'studio',
} as const;

export interface SubscriptionOfferingsResult {
  current: PurchasesOffering | null;
  packages: PurchasesPackage[];
  byProductId: Record<string, PurchasesPackage>;
  source: 'revenuecat' | 'fallback';
}

export interface PurchaseResult {
  success: boolean;
  cancelled?: boolean;
  state: SubscriptionState;
  error?: string;
}

const DEV_PREVIEW_STORAGE_KEY = 'lightbag_dev_subscription_tier';

const DEFAULT_FREE_STATE: SubscriptionState = {
  tier: 'free',
  isActive: false,
  source: 'none',
};

let isConfigured = false;
let configuredUid: string | null = null;
let cachedManagementUrl: string | null = null;

function isDevMode(): boolean {
  try {
    return Boolean(import.meta.env?.DEV);
  } catch {
    return false;
  }
}

function getDevPreviewState(): SubscriptionState {
  if (!isDevMode() || typeof window === 'undefined') {
    return { ...DEFAULT_FREE_STATE };
  }
  try {
    const saved = window.localStorage.getItem(DEV_PREVIEW_STORAGE_KEY) as SubscriptionTier | null;
    if (saved === 'pro' || saved === 'studio') {
      return {
        tier: saved,
        isActive: true,
        billingPeriod: 'annual',
        willRenew: true,
        isTrial: false,
        source: 'web-preview',
      };
    }
  } catch {
    // ignore storage errors
  }
  return {
    tier: 'free',
    isActive: false,
    source: 'web-preview',
  };
}

function inferBillingPeriod(productId?: string | null): BillingPeriod | undefined {
  if (!productId) return undefined;
  const lower = productId.toLowerCase();
  if (lower.includes('lifetime') || lower.includes('founder')) return 'lifetime';
  if (lower.includes('annual') || lower.includes('year')) return 'annual';
  if (lower.includes('month')) return 'monthly';
  return undefined;
}

function mapCustomerInfoToState(info: CustomerInfo): SubscriptionState {
  cachedManagementUrl = info.managementURL || null;

  const active = info.entitlements?.active || {};
  const studioEntitlement = active[REVENUECAT_ENTITLEMENTS.studio];
  const proEntitlement = active[REVENUECAT_ENTITLEMENTS.pro];
  const chosen = studioEntitlement || proEntitlement;

  if (!chosen) {
    return {
      tier: 'free',
      isActive: false,
      source: 'revenuecat',
    };
  }

  const tier: SubscriptionTier = studioEntitlement ? 'studio' : 'pro';
  const billingPeriod = inferBillingPeriod(chosen.productIdentifier);
  const isTrial = chosen.periodType === 'TRIAL';

  return {
    tier,
    isActive: Boolean(chosen.isActive),
    billingPeriod,
    expiresAt: chosen.expirationDate || undefined,
    willRenew: Boolean(chosen.willRenew),
    isTrial,
    source: 'revenuecat',
  };
}

function getNativeApiKey(): string {
  const platform = Capacitor.getPlatform();
  if (platform === 'ios') {
    return (import.meta.env?.VITE_REVENUECAT_IOS_KEY as string | undefined)?.trim() || '';
  }
  if (platform === 'android') {
    return (import.meta.env?.VITE_REVENUECAT_ANDROID_KEY as string | undefined)?.trim() || '';
  }
  return '';
}

export const SubscriptionService = {
  isNative(): boolean {
    return Capacitor.isNativePlatform();
  },

  isDevPreviewAvailable(): boolean {
    return !Capacitor.isNativePlatform() && isDevMode();
  },

  setDevPreviewTier(tier: SubscriptionTier): SubscriptionState {
    if (!this.isDevPreviewAvailable() || typeof window === 'undefined') {
      return getDevPreviewState();
    }
    try {
      if (tier === 'free') {
        window.localStorage.removeItem(DEV_PREVIEW_STORAGE_KEY);
      } else {
        window.localStorage.setItem(DEV_PREVIEW_STORAGE_KEY, tier);
      }
    } catch {
      // ignore storage errors
    }
    return getDevPreviewState();
  },

  async initialize(uid?: string | null): Promise<SubscriptionState> {
    if (!Capacitor.isNativePlatform()) {
      return getDevPreviewState();
    }

    const apiKey = getNativeApiKey();
    if (!apiKey) {
      console.warn(
        '[SubscriptionService] RevenueCat API key is not configured for this platform.'
      );
      return { ...DEFAULT_FREE_STATE };
    }

    try {
      if (!isConfigured) {
        await Purchases.configure({
          apiKey,
          appUserID: uid || undefined,
        });
        isConfigured = true;
        configuredUid = uid || null;
      } else if (uid && configuredUid !== uid) {
        const result = await Purchases.logIn({ appUserID: uid });
        configuredUid = uid;
        return mapCustomerInfoToState(result.customerInfo);
      }

      return await this.getSubscriptionState();
    } catch (err) {
      console.warn('[SubscriptionService] Initialization failed:', err);
      return { ...DEFAULT_FREE_STATE };
    }
  },

  async logOut(): Promise<SubscriptionState> {
    if (!Capacitor.isNativePlatform()) {
      return getDevPreviewState();
    }
    if (!isConfigured) {
      return { ...DEFAULT_FREE_STATE };
    }

    try {
      const { customerInfo } = await Purchases.logOut();
      configuredUid = null;
      return mapCustomerInfoToState(customerInfo);
    } catch (err) {
      console.warn('[SubscriptionService] Log out warning:', err);
      configuredUid = null;
      return { ...DEFAULT_FREE_STATE };
    }
  },

  async getSubscriptionState(): Promise<SubscriptionState> {
    if (!Capacitor.isNativePlatform()) {
      return getDevPreviewState();
    }
    if (!isConfigured) {
      return { ...DEFAULT_FREE_STATE };
    }

    try {
      const { customerInfo } = await Purchases.getCustomerInfo();
      return mapCustomerInfoToState(customerInfo);
    } catch (err) {
      console.warn('[SubscriptionService] Failed to fetch customer info:', err);
      return { ...DEFAULT_FREE_STATE };
    }
  },

  async getOfferings(): Promise<SubscriptionOfferingsResult> {
    if (!Capacitor.isNativePlatform() || !isConfigured) {
      return {
        current: null,
        packages: [],
        byProductId: {},
        source: 'fallback',
      };
    }

    try {
      const offerings = await Purchases.getOfferings();
      const current = offerings.current || null;
      const packages = current?.availablePackages || [];
      const byProductId: Record<string, PurchasesPackage> = {};

      for (const pkg of packages) {
        const productId = pkg.product?.identifier;
        if (productId) {
          byProductId[productId] = pkg;
        }
      }

      // Also index packages from any secondary offerings (e.g. Studio or Lifetime)
      if (offerings.all) {
        for (const offering of Object.values(offerings.all)) {
          for (const pkg of offering.availablePackages || []) {
            const productId = pkg.product?.identifier;
            if (productId && !byProductId[productId]) {
              byProductId[productId] = pkg;
            }
          }
        }
      }

      return {
        current,
        packages,
        byProductId,
        source: Object.keys(byProductId).length > 0 ? 'revenuecat' : 'fallback',
      };
    } catch (err) {
      console.warn('[SubscriptionService] Failed to load offerings:', err);
      return {
        current: null,
        packages: [],
        byProductId: {},
        source: 'fallback',
      };
    }
  },

  async purchasePackage(
    pkg: PurchasesPackage | null,
    fallbackTier?: SubscriptionTier
  ): Promise<PurchaseResult> {
    if (!Capacitor.isNativePlatform()) {
      if (this.isDevPreviewAvailable() && fallbackTier && fallbackTier !== 'free') {
        const state = this.setDevPreviewTier(fallbackTier);
        return { success: true, state };
      }
      return {
        success: false,
        state: getDevPreviewState(),
        error:
          'In-app purchases are completed through the Apple App Store or Google Play inside the Lightbag mobile app.',
      };
    }

    if (!isConfigured || !pkg) {
      return {
        success: false,
        state: await this.getSubscriptionState(),
        error: 'This subscription plan is not yet available in the store. Please try again shortly.',
      };
    }

    try {
      const result = await Purchases.purchasePackage({ aPackage: pkg });
      const state = mapCustomerInfoToState(result.customerInfo);
      return {
        success: state.isActive,
        state,
        error: state.isActive ? undefined : 'Purchase completed, but entitlement is still activating.',
      };
    } catch (err: any) {
      const cancelled =
        Boolean(err?.userCancelled) ||
        err?.code === 1 ||
        String(err?.message || '').toLowerCase().includes('cancel');
      const currentState = await this.getSubscriptionState();
      return {
        success: false,
        cancelled,
        state: currentState,
        error: cancelled
          ? 'Purchase cancelled.'
          : err?.message || 'Unable to complete purchase. Please try again.',
      };
    }
  },

  async restorePurchases(): Promise<PurchaseResult> {
    if (!Capacitor.isNativePlatform()) {
      const state = getDevPreviewState();
      return {
        success: state.isActive,
        state,
        error: state.isActive
          ? undefined
          : 'Restore Purchases is available in the iOS App Store and Google Play mobile apps.',
      };
    }

    if (!isConfigured) {
      return {
        success: false,
        state: { ...DEFAULT_FREE_STATE },
        error: 'Store connection is not configured yet.',
      };
    }

    try {
      const { customerInfo } = await Purchases.restorePurchases();
      const state = mapCustomerInfoToState(customerInfo);
      return {
        success: state.isActive,
        state,
        error: state.isActive
          ? undefined
          : 'No active App Store or Google Play purchases were found for this account.',
      };
    } catch (err: any) {
      return {
        success: false,
        state: await this.getSubscriptionState(),
        error: err?.message || 'Could not restore purchases right now.',
      };
    }
  },

  async openManageSubscriptions(): Promise<{ url: string; opened: boolean }> {
    const platform = Capacitor.getPlatform();
    const defaultUrl =
      platform === 'ios'
        ? 'https://apps.apple.com/account/subscriptions'
        : 'https://play.google.com/store/account/subscriptions';

    const targetUrl = cachedManagementUrl || defaultUrl;

    if (Capacitor.isNativePlatform() && isConfigured) {
      try {
        const purchasesAny = Purchases as unknown as {
          showManageSubscriptions?: () => Promise<void>;
        };
        if (typeof purchasesAny.showManageSubscriptions === 'function') {
          await purchasesAny.showManageSubscriptions();
          return { url: targetUrl, opened: true };
        }
      } catch {
        // Fall through to link navigation
      }
    }

    if (typeof document !== 'undefined') {
      const link = document.createElement('a');
      link.href = targetUrl;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      link.click();
      return { url: targetUrl, opened: true };
    }

    return { url: targetUrl, opened: false };
  },
};
