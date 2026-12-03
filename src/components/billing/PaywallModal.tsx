import React, { useEffect, useMemo, useState } from 'react';
import type { PurchasesPackage } from '@revenuecat/purchases-capacitor';
import {
  X,
  Check,
  Sparkles,
  ShieldCheck,
  Crown,
  Loader2,
  RotateCcw,
  Infinity as InfinityIcon,
  Lock,
} from 'lucide-react';
import {
  BillingPeriod,
  PaywallTriggerReason,
  SubscriptionState,
  SubscriptionTier,
} from '../../types';
import {
  REVENUECAT_PRODUCT_IDS,
  SubscriptionOfferingsResult,
} from '../../services/subscriptionService';
import {
  FREE_MAX_ACTIVE_SHOOTS,
  FREE_MAX_GEAR_ITEMS,
  FREE_MAX_MOODBOARD_ITEMS,
} from '../../utils/entitlements';

interface PaywallModalProps {
  isOpen: boolean;
  onClose: () => void;
  triggerReason: PaywallTriggerReason;
  subscription: SubscriptionState;
  offerings: SubscriptionOfferingsResult;
  isActionLoading: boolean;
  error: string | null;
  onPurchase: (
    pkg: PurchasesPackage | null,
    fallbackTier?: SubscriptionTier
  ) => Promise<unknown>;
  onRestore: () => Promise<unknown>;
  onOpenLegal?: (type: 'privacy' | 'terms') => void;
}

const TRIGGER_COPY: Record<
  PaywallTriggerReason,
  { eyebrow: string; title: string; subtitle: string }
> = {
  gear_limit: {
    eyebrow: `Free plan limit (${FREE_MAX_GEAR_ITEMS} items)`,
    title: 'Unlock unlimited gear inventory',
    subtitle:
      'Your kit has outgrown the Free vault. Upgrade to track every body, lens, light, and serial number without limits.',
  },
  shoot_limit: {
    eyebrow: `Free plan limit (${FREE_MAX_ACTIVE_SHOOTS} active shoots)`,
    title: 'Schedule unlimited shoots',
    subtitle:
      'Keep your entire booking calendar, packing checklists, and shoot-day briefs synced across every job.',
  },
  moodboard_limit: {
    eyebrow: `Free plan limit (${FREE_MAX_MOODBOARD_ITEMS} references)`,
    title: 'Build unlimited visual moodboards',
    subtitle:
      'Save unlimited lighting references, posing guides, and Pinterest pulls for every client shoot.',
  },
  insurance_export: {
    eyebrow: 'Lightbag Pro Feature',
    title: 'Insurance-ready vault exports',
    subtitle:
      'Generate itemized CSV schedules and printable valuation reports with serial numbers and EXIF verification in one tap.',
  },
  exif_verify: {
    eyebrow: 'Lightbag Pro Feature',
    title: 'EXIF shutter & serial verification',
    subtitle:
      'Inspect RAW and JPEG metadata to verify actuation counts, firmware, and camera serial numbers automatically.',
  },
  web_extract: {
    eyebrow: 'Lightbag Pro Feature',
    title: 'One-tap web & Pinterest extraction',
    subtitle:
      'Paste any Pinterest pin or reference URL to pull high-res inspiration straight into your shoot moodboard.',
  },
  morning_alerts: {
    eyebrow: 'Lightbag Pro Feature',
    title: 'Automated shoot-day alerts',
    subtitle:
      'Get morning gear reviews and 2-hour critical missing-item warnings before you ever leave the studio.',
  },
  kit_card_unbranded: {
    eyebrow: 'Lightbag Pro Feature',
    title: 'Clean, unbranded kit cards',
    subtitle:
      'Export studio-branded "What’s in My Bag" cards without the Lightbag watermark for Instagram, Threads, and clients.',
  },
  studio_feature: {
    eyebrow: 'Lightbag Studio',
    title: 'Built for production teams',
    subtitle:
      'Unlock reusable kit templates, shared crew packing lists, and client-facing moodboards.',
  },
  settings_upgrade: {
    eyebrow: 'Lightbag Membership',
    title: 'Upgrade your photography workflow',
    subtitle:
      'Protect your gear, pack faster on shoot mornings, and sync your entire studio vault offline and across devices.',
  },
  general: {
    eyebrow: 'Lightbag Pro',
    title: 'Everything you need on set',
    subtitle:
      'Unlimited gear tracking, EXIF verification, insurance-ready exports, and automated shoot prep.',
  },
};

const PRO_BENEFITS = [
  'Unlimited gear items, active shoots & moodboards',
  'Insurance-ready CSV & printable PDF valuation reports',
  'EXIF shutter count & serial number verification',
  'One-tap Pinterest & web moodboard image extraction',
  'Unbranded "What’s in My Bag" social share cards',
];

const STUDIO_BENEFITS = [
  'Everything in Lightbag Pro included',
  'Reusable shoot kit templates (Wedding, Commercial, Portrait)',
  'Shared crew packing checklists & readiness sync',
  'Client-ready moodboard sharing workflows',
  'Priority support for multi-shooter studios',
];

export const PaywallModal: React.FC<PaywallModalProps> = ({
  isOpen,
  onClose,
  triggerReason,
  subscription,
  offerings,
  isActionLoading,
  error,
  onPurchase,
  onRestore,
  onOpenLegal,
}) => {
  const [selectedTier, setSelectedTier] = useState<'pro' | 'studio'>('pro');
  const [selectedBilling, setSelectedBilling] = useState<BillingPeriod>('annual');
  const [restoreNote, setRestoreNote] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setSelectedTier(triggerReason === 'studio_feature' ? 'studio' : 'pro');
    setSelectedBilling('annual');
    setRestoreNote(null);
  }, [isOpen, triggerReason]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isActionLoading) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isActionLoading, onClose]);

  const prices = useMemo(() => {
    const byId = offerings.byProductId;
    return {
      proAnnual:
        byId[REVENUECAT_PRODUCT_IDS.proAnnual]?.product?.priceString || '$69.99',
      proMonthly:
        byId[REVENUECAT_PRODUCT_IDS.proMonthly]?.product?.priceString || '$8.99',
      studioAnnual:
        byId[REVENUECAT_PRODUCT_IDS.studioAnnual]?.product?.priceString || '$169.99',
      studioMonthly:
        byId[REVENUECAT_PRODUCT_IDS.studioMonthly]?.product?.priceString || '$19.99',
      founderLifetime:
        byId[REVENUECAT_PRODUCT_IDS.founderLifetime]?.product?.priceString || '$189',
    };
  }, [offerings]);

  if (!isOpen) return null;

  const copy = TRIGGER_COPY[triggerReason] || TRIGGER_COPY.general;

  const resolveSelectedProductId = (): string => {
    if (selectedBilling === 'lifetime') {
      return REVENUECAT_PRODUCT_IDS.founderLifetime;
    }
    if (selectedTier === 'studio') {
      return selectedBilling === 'annual'
        ? REVENUECAT_PRODUCT_IDS.studioAnnual
        : REVENUECAT_PRODUCT_IDS.studioMonthly;
    }
    return selectedBilling === 'annual'
      ? REVENUECAT_PRODUCT_IDS.proAnnual
      : REVENUECAT_PRODUCT_IDS.proMonthly;
  };

  const selectedProductId = resolveSelectedProductId();
  const selectedPackage = offerings.byProductId[selectedProductId] || null;
  const effectiveTier: SubscriptionTier =
    selectedBilling === 'lifetime' ? 'pro' : selectedTier;

  const primaryCtaLabel = () => {
    if (selectedBilling === 'lifetime') {
      return `Unlock Founder Lifetime • ${prices.founderLifetime}`;
    }
    if (selectedTier === 'pro' && selectedBilling === 'annual') {
      return `Start 7-Day Free Trial • ${prices.proAnnual}/yr`;
    }
    if (selectedTier === 'pro') {
      return `Continue with Pro • ${prices.proMonthly}/mo`;
    }
    if (selectedBilling === 'annual') {
      return `Continue with Studio • ${prices.studioAnnual}/yr`;
    }
    return `Continue with Studio • ${prices.studioMonthly}/mo`;
  };

  const handlePrimaryPurchase = async () => {
    setRestoreNote(null);
    await onPurchase(selectedPackage, effectiveTier);
  };

  const handleRestoreClick = async () => {
    setRestoreNote(null);
    const result = (await onRestore()) as { success?: boolean } | undefined;
    if (result?.success) {
      setRestoreNote('Purchases restored.');
    }
  };

  const handleLegalClick = (
    e: React.MouseEvent<HTMLAnchorElement>,
    type: 'privacy' | 'terms'
  ) => {
    if (onOpenLegal) {
      e.preventDefault();
      onOpenLegal(type);
    }
  };

  const benefits = selectedTier === 'studio' && selectedBilling !== 'lifetime'
    ? STUDIO_BENEFITS
    : PRO_BENEFITS;

  return (
    <div
      id="paywall-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="paywall-modal-title"
      onClick={() => {
        if (!isActionLoading) onClose();
      }}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200"
    >
      <div
        id="paywall-modal-content"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#FFFFFF] dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08] rounded-t-[28px] sm:rounded-[28px] max-h-[94vh] flex flex-col overflow-hidden shadow-2xl animate-in slide-in-from-bottom-4 duration-200"
      >
        {/* Top Bar */}
        <div className="flex items-center justify-between px-6 pt-5 pb-3 border-b border-black/[0.06] dark:border-white/[0.06] shrink-0">
          <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase tracking-[0.08em] text-[#FF2D20]">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{copy.eyebrow}</span>
          </div>
          <button
            type="button"
            aria-label="Close paywall"
            disabled={isActionLoading}
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#EBEBEB] dark:bg-[#1E1E1E] flex items-center justify-center text-[#6E6E73] dark:text-[#8E8E93] hover:text-black dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5 scrollbar-none">
          {/* Context-aware Headline */}
          <div>
            <h2
              id="paywall-modal-title"
              className="text-2xl font-bold tracking-tight text-black dark:text-white font-display leading-tight"
            >
              {copy.title}
            </h2>
            <p className="text-xs text-[#6E6E73] dark:text-[#8E8E93] mt-1.5 leading-relaxed">
              {copy.subtitle}
            </p>
          </div>

          {/* Tier Selector (Pro vs Studio) */}
          <div className="grid grid-cols-2 p-1 rounded-full bg-[#EBEBEB] dark:bg-[#1E1E1E] border border-black/[0.06] dark:border-white/[0.06]">
            <button
              type="button"
              onClick={() => {
                setSelectedTier('pro');
                if (selectedBilling === 'lifetime') setSelectedBilling('annual');
              }}
              className={`min-h-[40px] rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                selectedTier === 'pro' && selectedBilling !== 'lifetime'
                  ? 'bg-black text-white dark:bg-white dark:text-black shadow-xs'
                  : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-black dark:hover:text-white'
              }`}
            >
              <Crown className="w-3.5 h-3.5" />
              <span>Lightbag Pro</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setSelectedTier('studio');
                if (selectedBilling === 'lifetime') setSelectedBilling('annual');
              }}
              className={`min-h-[40px] rounded-full text-xs font-semibold transition-all cursor-pointer flex items-center justify-center gap-1.5 ${
                selectedTier === 'studio' && selectedBilling !== 'lifetime'
                  ? 'bg-black text-white dark:bg-white dark:text-black shadow-xs'
                  : 'text-[#6E6E73] dark:text-[#8E8E93] hover:text-black dark:hover:text-white'
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Lightbag Studio</span>
            </button>
          </div>

          {/* Billing Period Cards (Annual vs Monthly) */}
          <div className="grid grid-cols-2 gap-2.5">
            {/* Annual */}
            <button
              type="button"
              onClick={() => setSelectedBilling('annual')}
              className={`relative p-3.5 rounded-[20px] border text-left transition-all cursor-pointer ${
                selectedBilling === 'annual'
                  ? 'border-[#FF2D20] bg-[#FF2D20]/[0.06] dark:bg-[#FF2D20]/[0.12]'
                  : 'border-black/[0.08] dark:border-white/[0.08] bg-[#F2F2F2]/70 dark:bg-[#1E1E1E]/70 hover:border-black/20 dark:hover:border-white/20'
              }`}
            >
              <span className="inline-block px-2 py-0.5 rounded-full bg-[#FF2D20] text-white text-[10px] font-semibold mb-2">
                Save 35% — Best Value
              </span>
              <div className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93]">
                Annual
              </div>
              <div className="text-lg font-bold text-black dark:text-white font-mono mt-0.5">
                {selectedTier === 'studio' ? prices.studioAnnual : prices.proAnnual}
                <span className="text-[11px] font-normal text-[#6E6E73] dark:text-[#8E8E93]">
                  /yr
                </span>
              </div>
              <div className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] mt-1">
                {selectedTier === 'pro'
                  ? '7-day free trial • ~$5.83/mo'
                  : '~$14.17/mo billed yearly'}
              </div>
            </button>

            {/* Monthly */}
            <button
              type="button"
              onClick={() => setSelectedBilling('monthly')}
              className={`p-3.5 rounded-[20px] border text-left transition-all cursor-pointer flex flex-col justify-between ${
                selectedBilling === 'monthly'
                  ? 'border-[#FF2D20] bg-[#FF2D20]/[0.06] dark:bg-[#FF2D20]/[0.12]'
                  : 'border-black/[0.08] dark:border-white/[0.08] bg-[#F2F2F2]/70 dark:bg-[#1E1E1E]/70 hover:border-black/20 dark:hover:border-white/20'
              }`}
            >
              <span className="inline-block px-2 py-0.5 rounded-full bg-black/[0.06] dark:bg-white/[0.08] text-[#6E6E73] dark:text-[#8E8E93] text-[10px] font-medium mb-2 w-fit">
                Flexible
              </span>
              <div>
                <div className="text-xs font-medium text-[#6E6E73] dark:text-[#8E8E93]">
                  Monthly
                </div>
                <div className="text-lg font-bold text-black dark:text-white font-mono mt-0.5">
                  {selectedTier === 'studio' ? prices.studioMonthly : prices.proMonthly}
                  <span className="text-[11px] font-normal text-[#6E6E73] dark:text-[#8E8E93]">
                    /mo
                  </span>
                </div>
                <div className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] mt-1">
                  Cancel anytime
                </div>
              </div>
            </button>
          </div>

          {/* Optional Founder Lifetime Pass */}
          <button
            type="button"
            onClick={() => {
              setSelectedTier('pro');
              setSelectedBilling('lifetime');
            }}
            className={`w-full p-3.5 rounded-[20px] border text-left transition-all cursor-pointer flex items-center justify-between gap-3 ${
              selectedBilling === 'lifetime'
                ? 'border-[#FF2D20] bg-[#FF2D20]/[0.06] dark:bg-[#FF2D20]/[0.12]'
                : 'border-black/[0.08] dark:border-white/[0.08] bg-[#F2F2F2]/60 dark:bg-[#1E1E1E]/50 hover:border-black/20 dark:hover:border-white/20'
            }`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="w-9 h-9 rounded-full bg-black dark:bg-white text-white dark:text-black flex items-center justify-center shrink-0">
                <InfinityIcon className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <div className="text-xs font-semibold text-black dark:text-white">
                  Founder Lifetime Pass
                </div>
                <div className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
                  All Lightbag Pro features forever • No recurring fees
                </div>
              </div>
            </div>
            <div className="text-right shrink-0">
              <div className="text-sm font-bold font-mono text-black dark:text-white">
                {prices.founderLifetime}
              </div>
              <div className="text-[10px] font-mono uppercase text-[#6E6E73] dark:text-[#8E8E93]">
                one-time
              </div>
            </div>
          </button>

          {/* Included Features */}
          <div className="p-4 rounded-[20px] bg-[#F2F2F2] dark:bg-[#1E1E1E] border border-black/[0.06] dark:border-white/[0.06] space-y-2.5">
            <div className="text-[11px] font-mono uppercase tracking-[0.08em] text-[#6E6E73] dark:text-[#8E8E93]">
              {selectedBilling === 'lifetime'
                ? 'Included with Founder Lifetime (Pro)'
                : selectedTier === 'studio'
                ? 'Included with Lightbag Studio'
                : 'Included with Lightbag Pro'}
            </div>
            <ul className="space-y-2">
              {benefits.map((benefit) => (
                <li key={benefit} className="flex items-start gap-2.5 text-xs text-black dark:text-white">
                  <span className="w-4 h-4 rounded-full bg-[#FF2D20]/15 text-[#FF2D20] flex items-center justify-center shrink-0 mt-0.5">
                    <Check className="w-3 h-3 stroke-[2.5]" />
                  </span>
                  <span className="leading-snug">{benefit}</span>
                </li>
              ))}
            </ul>
          </div>

          {/* Current plan indicator if already subscribed */}
          {subscription.isActive && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                You currently have an active{' '}
                <strong className="capitalize">{subscription.tier}</strong> plan.
              </span>
            </div>
          )}

          {/* Error or Restore Notice */}
          {error && (
            <div
              role="alert"
              className="px-3.5 py-2.5 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-xs text-rose-600 dark:text-rose-400 leading-relaxed"
            >
              {error}
            </div>
          )}
          {restoreNote && !error && (
            <div className="px-3.5 py-2.5 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400">
              {restoreNote}
            </div>
          )}
        </div>

        {/* Sticky Footer CTA & Legal Compliance */}
        <div className="px-6 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-black/[0.06] dark:border-white/[0.06] bg-[#FFFFFF] dark:bg-[#121212] space-y-3 shrink-0">
          <button
            id="paywall-primary-cta"
            type="button"
            disabled={isActionLoading}
            onClick={handlePrimaryPurchase}
            className="w-full min-h-[48px] py-3 px-5 rounded-full bg-[#FF2D20] hover:bg-[#E02619] text-white font-semibold text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition-all cursor-pointer disabled:opacity-60 shadow-sm"
          >
            {isActionLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Processing…</span>
              </>
            ) : (
              <span>{primaryCtaLabel()}</span>
            )}
          </button>

          {/* Restore + Legal Links */}
          <div className="flex items-center justify-center gap-4 text-[11px] text-[#6E6E73] dark:text-[#8E8E93]">
            <button
              type="button"
              disabled={isActionLoading}
              onClick={handleRestoreClick}
              className="inline-flex items-center gap-1 font-medium hover:text-black dark:hover:text-white transition-colors cursor-pointer disabled:opacity-50"
            >
              <RotateCcw className="w-3 h-3" />
              <span>Restore Purchases</span>
            </button>
            <span aria-hidden="true">•</span>
            <a
              href="/terms"
              onClick={(e) => handleLegalClick(e, 'terms')}
              className="hover:text-black dark:hover:text-white underline underline-offset-2"
            >
              Terms of Use
            </a>
            <span aria-hidden="true">•</span>
            <a
              href="/privacy"
              onClick={(e) => handleLegalClick(e, 'privacy')}
              className="hover:text-black dark:hover:text-white underline underline-offset-2"
            >
              Privacy Policy
            </a>
          </div>

          {/* Apple Guideline 3.1.2 / Google Play Disclosure */}
          <p className="text-[10px] leading-relaxed text-[#8E8E93] text-center flex items-start justify-center gap-1">
            <Lock className="w-3 h-3 shrink-0 mt-0.5 opacity-70" />
            <span>
              {selectedBilling === 'lifetime'
                ? 'One-time purchase billed through your Apple ID or Google Play account. No recurring subscription renewal.'
                : 'Payment is charged to your Apple ID or Google Play account at confirmation of purchase (or after any 7-day free trial). Subscriptions auto-renew unless cancelled at least 24 hours before the end of the current period. Manage or cancel anytime in your App Store or Google Play account settings.'}
            </span>
          </p>
        </div>
      </div>
    </div>
  );
};
