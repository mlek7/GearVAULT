import { useState, useEffect, useCallback } from 'react';
import type { PurchasesPackage } from '@revenuecat/purchases-capacitor';
import {
  PaywallTriggerReason,
  SubscriptionState,
  SubscriptionTier,
} from '../types';
import {
  SubscriptionService,
  SubscriptionOfferingsResult,
  PurchaseResult,
} from '../services/subscriptionService';

export interface UseSubscriptionReturn {
  subscription: SubscriptionState;
  offerings: SubscriptionOfferingsResult;
  isLoading: boolean;
  isActionLoading: boolean;
  error: string | null;
  clearError: () => void;
  purchase: (
    pkg: PurchasesPackage | null,
    fallbackTier?: SubscriptionTier
  ) => Promise<PurchaseResult>;
  restore: () => Promise<PurchaseResult>;
  openManageSubscriptions: () => Promise<{ url: string; opened: boolean }>;
  setDevPreviewTier: (tier: SubscriptionTier) => void;
  isDevPreviewAvailable: boolean;
  paywallOpen: boolean;
  paywallTrigger: PaywallTriggerReason;
  openPaywall: (triggerReason?: PaywallTriggerReason) => void;
  closePaywall: () => void;
}

const INITIAL_OFFERINGS: SubscriptionOfferingsResult = {
  current: null,
  packages: [],
  byProductId: {},
  source: 'fallback',
};

export function useSubscription(uid?: string | null): UseSubscriptionReturn {
  const [subscription, setSubscription] = useState<SubscriptionState>({
    tier: 'free',
    isActive: false,
    source: SubscriptionService.isNative() ? 'revenuecat' : 'web-preview',
  });
  const [offerings, setOfferings] =
    useState<SubscriptionOfferingsResult>(INITIAL_OFFERINGS);
  const [isLoading, setIsLoading] = useState(true);
  const [isActionLoading, setIsActionLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [paywallOpen, setPaywallOpen] = useState(false);
  const [paywallTrigger, setPaywallTrigger] =
    useState<PaywallTriggerReason>('general');

  useEffect(() => {
    let cancelled = false;

    async function syncSubscription() {
      setIsLoading(true);
      try {
        if (!uid) {
          const state = await SubscriptionService.logOut();
          if (!cancelled) {
            setSubscription(state);
          }
          return;
        }

        const state = await SubscriptionService.initialize(uid);
        const loadedOfferings = await SubscriptionService.getOfferings();
        if (!cancelled) {
          setSubscription(state);
          setOfferings(loadedOfferings);
        }
      } catch (err: any) {
        console.warn('[useSubscription] Sync error:', err);
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }

    syncSubscription();
    return () => {
      cancelled = true;
    };
  }, [uid]);

  const clearError = useCallback(() => setError(null), []);

  const openPaywall = useCallback(
    (triggerReason: PaywallTriggerReason = 'general') => {
      setError(null);
      setPaywallTrigger(triggerReason);
      setPaywallOpen(true);
    },
    []
  );

  const closePaywall = useCallback(() => {
    setPaywallOpen(false);
    setError(null);
  }, []);

  const purchase = useCallback(
    async (
      pkg: PurchasesPackage | null,
      fallbackTier?: SubscriptionTier
    ): Promise<PurchaseResult> => {
      setIsActionLoading(true);
      setError(null);
      try {
        const result = await SubscriptionService.purchasePackage(
          pkg,
          fallbackTier
        );
        setSubscription(result.state);
        if (!result.success && result.error) {
          setError(result.error);
        } else if (result.success) {
          setPaywallOpen(false);
        }
        return result;
      } finally {
        setIsActionLoading(false);
      }
    },
    []
  );

  const restore = useCallback(async (): Promise<PurchaseResult> => {
    setIsActionLoading(true);
    setError(null);
    try {
      const result = await SubscriptionService.restorePurchases();
      setSubscription(result.state);
      if (!result.success && result.error) {
        setError(result.error);
      } else if (result.success) {
        setPaywallOpen(false);
      }
      return result;
    } finally {
      setIsActionLoading(false);
    }
  }, []);

  const openManageSubscriptions = useCallback(async () => {
    return SubscriptionService.openManageSubscriptions();
  }, []);

  const setDevPreviewTier = useCallback((tier: SubscriptionTier) => {
    const updated = SubscriptionService.setDevPreviewTier(tier);
    setSubscription(updated);
  }, []);

  return {
    subscription,
    offerings,
    isLoading,
    isActionLoading,
    error,
    clearError,
    purchase,
    restore,
    openManageSubscriptions,
    setDevPreviewTier,
    isDevPreviewAvailable: SubscriptionService.isDevPreviewAvailable(),
    paywallOpen,
    paywallTrigger,
    openPaywall,
    closePaywall,
  };
}
