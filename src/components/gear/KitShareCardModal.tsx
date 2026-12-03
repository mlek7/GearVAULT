import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Capacitor } from '@capacitor/core';
import { Share } from '@capacitor/share';
import {
  X,
  Download,
  Share2,
  Crown,
  Check,
  Sparkles,
  Sun,
  Moon,
} from 'lucide-react';
import { GearItem, PaywallTriggerReason, SubscriptionTier } from '../../types';
import { hasProFeature } from '../../utils/entitlements';

interface KitShareCardModalProps {
  isOpen: boolean;
  onClose: () => void;
  gear: GearItem[];
  studioName?: string;
  photographerName?: string;
  subscriptionTier: SubscriptionTier;
  onRequestUpgrade: (reason: PaywallTriggerReason) => void;
}

type CardAspect = '4:5' | '9:16';
type CardTheme = 'dark' | 'light';

interface GroupedKitSection {
  label: string;
  items: string[];
}

function buildKitSections(gear: GearItem[], maxPerGroup: number): GroupedKitSection[] {
  const buckets: { label: string; categories: Set<string>; items: string[] }[] = [
    { label: 'BODIES', categories: new Set(['Camera Body']), items: [] },
    { label: 'LENSES', categories: new Set(['Lens']), items: [] },
    { label: 'LIGHTING', categories: new Set(['Lighting']), items: [] },
    { label: 'AUDIO', categories: new Set(['Audio']), items: [] },
    {
      label: 'SUPPORT & RIG',
      categories: new Set([
        'Tripod',
        'Gimbal',
        'Monitor',
        'Drone',
        'Batteries/Memory Cards',
        'Accessories',
      ]),
      items: [],
    },
  ];

  for (const item of gear) {
    const label = item.brand && !item.name.toLowerCase().startsWith(item.brand.toLowerCase())
      ? `${item.brand} ${item.name}`
      : item.name;
    const bucket = buckets.find((b) => b.categories.has(item.category)) || buckets[4];
    bucket.items.push(label);
  }

  return buckets
    .filter((b) => b.items.length > 0)
    .map((b) => {
      const sliced = b.items.slice(0, maxPerGroup);
      const remaining = b.items.length - sliced.length;
      if (remaining > 0) {
        sliced.push(`+${remaining} more`);
      }
      return { label: b.label, items: sliced };
    });
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + width - radius, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + radius);
  ctx.lineTo(x + width, y + height - radius);
  ctx.quadraticCurveTo(x + width, y + height, x + width - radius, y + height);
  ctx.lineTo(x + radius, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function truncateText(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string {
  if (ctx.measureText(text).width <= maxWidth) return text;
  let clipped = text;
  while (clipped.length > 3 && ctx.measureText(`${clipped}…`).width > maxWidth) {
    clipped = clipped.slice(0, -1);
  }
  return `${clipped}…`;
}

export const KitShareCardModal: React.FC<KitShareCardModalProps> = ({
  isOpen,
  onClose,
  gear,
  studioName,
  photographerName,
  subscriptionTier,
  onRequestUpgrade,
}) => {
  const [aspect, setAspect] = useState<CardAspect>('4:5');
  const [theme, setTheme] = useState<CardTheme>('dark');
  const [hideWatermark, setHideWatermark] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  const canRemoveWatermark = hasProFeature(subscriptionTier, 'kit_card_unbranded');

  useEffect(() => {
    if (!canRemoveWatermark && hideWatermark) {
      setHideWatermark(false);
    }
  }, [canRemoveWatermark, hideWatermark]);

  useEffect(() => {
    if (!isOpen) return;
    setStatusMessage(null);
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  const sections = useMemo(
    () => buildKitSections(gear, aspect === '9:16' ? 5 : 4),
    [gear, aspect]
  );

  // Render crisp social card on HTML5 Canvas
  useEffect(() => {
    if (!isOpen) return;
    const canvas = canvasRef.current;
    if (!canvas) return;

    const width = 1080;
    const height = aspect === '9:16' ? 1920 : 1350;
    canvas.width = width;
    canvas.height = height;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const isDark = theme === 'dark';
    const bg = isDark ? '#09090B' : '#F4F4F6';
    const cardBg = isDark ? '#141417' : '#FFFFFF';
    const borderCol = isDark ? 'rgba(255,255,255,0.10)' : 'rgba(0,0,0,0.08)';
    const primaryText = isDark ? '#FFFFFF' : '#09090B';
    const mutedText = isDark ? '#8E8E93' : '#636366';
    const accent = '#FF2D20';

    // Background fill
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, width, height);

    // Subtle top accent bar
    ctx.fillStyle = accent;
    ctx.fillRect(72, 72, 96, 8);

    // Header
    const displayStudio = (studioName || photographerName || 'My Camera Kit').trim();
    const subline =
      studioName && photographerName && studioName !== photographerName
        ? photographerName.trim()
        : `${gear.length} ${gear.length === 1 ? 'Item' : 'Items'} in Vault`;

    ctx.fillStyle = accent;
    ctx.font = '600 24px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText("WHAT'S IN MY BAG", 72, 132);

    ctx.fillStyle = primaryText;
    ctx.font = '700 62px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(truncateText(ctx, displayStudio, width - 144), 72, 206);

    ctx.fillStyle = mutedText;
    ctx.font = '500 28px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
    ctx.fillText(truncateText(ctx, subline, width - 144), 72, 252);

    // Divider
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, 294);
    ctx.lineTo(width - 72, 294);
    ctx.stroke();

    // Content Cards
    const contentTop = 330;
    const footerHeight = 128;
    const availableHeight = height - contentTop - footerHeight;

    if (sections.length === 0) {
      drawRoundedRect(ctx, 72, contentTop, width - 144, 240, 28);
      ctx.fillStyle = cardBg;
      ctx.fill();
      ctx.strokeStyle = borderCol;
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = mutedText;
      ctx.font = '500 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      ctx.fillText('Add gear to your vault to generate your kit card.', 112, contentTop + 130);
    } else {
      const gap = 22;
      let currentY = contentTop;

      for (const section of sections) {
        const lineHeight = aspect === '9:16' ? 48 : 42;
        const cardPaddingY = 28;
        const headerOffset = 44;
        const cardHeight =
          cardPaddingY * 2 + headerOffset + section.items.length * lineHeight;

        if (currentY + cardHeight > contentTop + availableHeight) {
          break;
        }

        drawRoundedRect(ctx, 72, currentY, width - 144, cardHeight, 26);
        ctx.fillStyle = cardBg;
        ctx.fill();
        ctx.strokeStyle = borderCol;
        ctx.lineWidth = 2;
        ctx.stroke();

        // Category label
        ctx.fillStyle = accent;
        ctx.font = '700 22px ui-monospace, SFMono-Regular, Menlo, monospace';
        ctx.fillText(section.label, 108, currentY + cardPaddingY + 20);

        // Items
        ctx.fillStyle = primaryText;
        ctx.font = '500 32px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
        section.items.forEach((itemLabel, idx) => {
          const itemY = currentY + cardPaddingY + headerOffset + 26 + idx * lineHeight;
          const isOverflowLine = itemLabel.startsWith('+');
          ctx.fillStyle = isOverflowLine ? mutedText : primaryText;
          ctx.fillText(
            truncateText(ctx, isOverflowLine ? itemLabel : `•  ${itemLabel}`, width - 220),
            108,
            itemY
          );
        });

        currentY += cardHeight + gap;
      }
    }

    // Footer Bar
    const footerY = height - 68;
    ctx.strokeStyle = borderCol;
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(72, footerY - 36);
    ctx.lineTo(width - 72, footerY - 36);
    ctx.stroke();

    ctx.fillStyle = mutedText;
    ctx.font = '500 24px ui-monospace, SFMono-Regular, Menlo, monospace';
    ctx.fillText(
      `${gear.length} GEAR ITEMS • ${new Date().getFullYear()}`,
      72,
      footerY
    );

    if (!hideWatermark || !canRemoveWatermark) {
      const wmText = 'Built with Lightbag';
      ctx.font = '600 24px -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';
      const wmWidth = ctx.measureText(wmText).width;
      ctx.fillStyle = mutedText;
      ctx.fillText(wmText, width - 72 - wmWidth, footerY);

      // Red dot indicator before watermark
      ctx.fillStyle = accent;
      ctx.beginPath();
      ctx.arc(width - 72 - wmWidth - 18, footerY - 8, 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [isOpen, aspect, theme, hideWatermark, canRemoveWatermark, gear, sections, studioName, photographerName]);

  if (!isOpen) return null;

  const getPngBlob = (): Promise<Blob | null> => {
    return new Promise((resolve) => {
      const canvas = canvasRef.current;
      if (!canvas) {
        resolve(null);
        return;
      }
      canvas.toBlob((blob) => resolve(blob), 'image/png', 1);
    });
  };

  const handleDownloadPng = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const dataUrl = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `lightbag-kit-${aspect.replace(':', 'x')}.png`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setStatusMessage('PNG saved to your device.');
  };

  const handleShareCard = async () => {
    setStatusMessage(null);
    const title = `${studioName || photographerName || 'My'} Camera Kit`;
    const summaryText = sections
      .map((s) => `${s.label}: ${s.items.join(', ')}`)
      .join('\n');

    try {
      const blob = await getPngBlob();
      if (
        blob &&
        typeof navigator !== 'undefined' &&
        typeof navigator.share === 'function' &&
        typeof File !== 'undefined'
      ) {
        const file = new File([blob], `lightbag-kit-${aspect.replace(':', 'x')}.png`, {
          type: 'image/png',
        });
        const navWithCanShare = navigator as Navigator & {
          canShare?: (data: ShareData) => boolean;
        };
        if (!navWithCanShare.canShare || navWithCanShare.canShare({ files: [file] })) {
          await navigator.share({
            title,
            text: `${title}\n${summaryText}`,
            files: [file],
          });
          setStatusMessage('Shared kit card.');
          return;
        }
      }

      if (Capacitor.isNativePlatform()) {
        await Share.share({
          title,
          text: `${title}\n\n${summaryText}${
            hideWatermark && canRemoveWatermark ? '' : '\n\nBuilt with Lightbag'
          }`,
          dialogTitle: 'Share Your Camera Kit',
        });
        setStatusMessage('Opened share sheet.');
        return;
      }

      handleDownloadPng();
    } catch (err: any) {
      if (String(err?.name || '').toLowerCase() === 'aborterror') return;
      handleDownloadPng();
    }
  };

  const handleWatermarkToggle = () => {
    if (!canRemoveWatermark) {
      onRequestUpgrade('kit_card_unbranded');
      return;
    }
    setHideWatermark((prev) => !prev);
  };

  return (
    <div
      id="kit-share-modal-backdrop"
      role="dialog"
      aria-modal="true"
      aria-labelledby="kit-share-modal-title"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-xs p-0 sm:p-4 animate-in fade-in duration-200"
    >
      <div
        id="kit-share-modal-content"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-[#FFFFFF] dark:bg-[#121212] border border-black/[0.08] dark:border-white/[0.08] rounded-t-[28px] sm:rounded-[28px] max-h-[94vh] flex flex-col overflow-hidden shadow-2xl"
      >
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-black/[0.06] dark:border-white/[0.06] shrink-0">
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.08em] text-[#FF2D20] flex items-center gap-1">
              <Sparkles className="w-3 h-3" />
              <span>Shareable Kit Card</span>
            </span>
            <h2
              id="kit-share-modal-title"
              className="text-base font-bold text-black dark:text-white mt-0.5"
            >
              What’s in My Bag
            </h2>
          </div>
          <button
            type="button"
            aria-label="Close kit share card"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-[#EBEBEB] dark:bg-[#1E1E1E] flex items-center justify-center text-[#6E6E73] dark:text-[#8E8E93] hover:text-black dark:hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4 scrollbar-none">
          {/* Controls Row */}
          <div className="flex items-center justify-between gap-2 flex-wrap">
            {/* Aspect Ratio Toggle */}
            <div className="inline-flex p-1 rounded-full bg-[#EBEBEB] dark:bg-[#1E1E1E] border border-black/[0.06] dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setAspect('4:5')}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-all ${
                  aspect === '4:5'
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-[#6E6E73] dark:text-[#8E8E93]'
                }`}
              >
                4:5 Feed
              </button>
              <button
                type="button"
                onClick={() => setAspect('9:16')}
                className={`px-3 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer transition-all ${
                  aspect === '9:16'
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-[#6E6E73] dark:text-[#8E8E93]'
                }`}
              >
                9:16 Story
              </button>
            </div>

            {/* Theme Toggle */}
            <div className="inline-flex p-1 rounded-full bg-[#EBEBEB] dark:bg-[#1E1E1E] border border-black/[0.06] dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => setTheme('dark')}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer flex items-center gap-1 ${
                  theme === 'dark'
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-[#6E6E73] dark:text-[#8E8E93]'
                }`}
              >
                <Moon className="w-3 h-3" />
                <span>Dark</span>
              </button>
              <button
                type="button"
                onClick={() => setTheme('light')}
                className={`px-2.5 py-1.5 rounded-full text-[11px] font-semibold cursor-pointer flex items-center gap-1 ${
                  theme === 'light'
                    ? 'bg-black text-white dark:bg-white dark:text-black'
                    : 'text-[#6E6E73] dark:text-[#8E8E93]'
                }`}
              >
                <Sun className="w-3 h-3" />
                <span>Light</span>
              </button>
            </div>
          </div>

          {/* Canvas Preview */}
          <div className="flex justify-center bg-[#F2F2F2] dark:bg-[#0A0A0C] rounded-[22px] p-3 border border-black/[0.06] dark:border-white/[0.06]">
            <canvas
              ref={canvasRef}
              className={`rounded-2xl shadow-lg max-h-[42vh] w-auto ${
                aspect === '9:16' ? 'aspect-[9/16]' : 'aspect-[4/5]'
              }`}
            />
          </div>

          {/* Watermark Toggle (Pro unlocks removal) */}
          <button
            type="button"
            onClick={handleWatermarkToggle}
            className="w-full p-3.5 rounded-[18px] bg-[#F2F2F2] dark:bg-[#1E1E1E] border border-black/[0.06] dark:border-white/[0.06] flex items-center justify-between text-left cursor-pointer"
          >
            <div>
              <div className="text-xs font-semibold text-black dark:text-white flex items-center gap-1.5">
                <span>Hide “Built with Lightbag” watermark</span>
                {!canRemoveWatermark && (
                  <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded-full bg-[#FF2D20]/15 text-[#FF2D20] text-[10px] font-mono uppercase">
                    <Crown className="w-2.5 h-2.5" />
                    PRO
                  </span>
                )}
              </div>
              <p className="text-[11px] text-[#6E6E73] dark:text-[#8E8E93] mt-0.5">
                {canRemoveWatermark
                  ? 'Export clean studio-branded kit cards.'
                  : 'Upgrade to Pro to remove the watermark.'}
              </p>
            </div>

            <div
              className={`w-10 h-6 rounded-full p-0.5 transition-colors shrink-0 ${
                hideWatermark && canRemoveWatermark
                  ? 'bg-[#FF2D20]'
                  : 'bg-black/15 dark:bg-white/15'
              }`}
            >
              <div
                className={`w-5 h-5 rounded-full bg-white shadow-xs transition-transform ${
                  hideWatermark && canRemoveWatermark ? 'translate-x-4' : 'translate-x-0'
                }`}
              />
            </div>
          </button>

          {statusMessage && (
            <div className="px-3.5 py-2 rounded-2xl bg-emerald-500/10 border border-emerald-500/20 text-xs text-emerald-700 dark:text-emerald-400 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0" />
              <span>{statusMessage}</span>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-6 pt-3 pb-[calc(1.25rem+env(safe-area-inset-bottom))] border-t border-black/[0.06] dark:border-white/[0.06] grid grid-cols-2 gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleDownloadPng}
            className="min-h-[46px] py-2.5 px-4 rounded-full bg-[#EBEBEB] dark:bg-[#1E1E1E] text-black dark:text-white font-semibold text-xs flex items-center justify-center gap-1.5 hover:bg-black/10 dark:hover:bg-white/10 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Download PNG</span>
          </button>
          <button
            type="button"
            onClick={handleShareCard}
            className="min-h-[46px] py-2.5 px-4 rounded-full bg-[#FF2D20] hover:bg-[#E02619] text-white font-semibold text-xs flex items-center justify-center gap-1.5 active:scale-[0.98] transition-all cursor-pointer"
          >
            <Share2 className="w-4 h-4" />
            <span>Share Card</span>
          </button>
        </div>
      </div>
    </div>
  );
};
