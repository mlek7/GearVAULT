import React from 'react';
import {
  Camera,
  Layers,
  Sun,
  Mic,
  Monitor,
  Compass,
  RotateCw,
  Navigation,
} from 'lucide-react';
import { GearCategory, GearDbSearchResult } from '../../types';

export const GEAR_CHIPS = [
  { id: 'all', label: 'All' },
  { id: 'camera', label: 'Cameras' },
  { id: 'lens', label: 'Lenses' },
  { id: 'light', label: 'Lights' },
  { id: 'audio', label: 'Audio' },
  { id: 'monitor', label: 'Monitors' },
  { id: 'tripod', label: 'Tripods' },
  { id: 'gimbal', label: 'Gimbals' },
  { id: 'drone', label: 'Drones' },
] as const;

export type GearChipId = (typeof GEAR_CHIPS)[number]['id'];

export const POPULAR_SEARCHES = [
  'Sony FX3',
  'Canon 24-70',
  'Aputure 600d',
  'DJI Mic 2',
  'Ninja V',
  'DJI RS 4',
  'Mini 4 Pro',
  'Peak Design Tripod',
];

export const CATEGORY_FALLBACK_IMAGES: Record<string, string> = {
  'Camera Body': 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80',
  'Lens': 'https://images.unsplash.com/photo-1617005082133-548c4dd27f35?auto=format&fit=crop&w=600&q=80',
  'Lighting': 'https://images.unsplash.com/photo-1520390138845-fd2d229dd553?auto=format&fit=crop&w=600&q=80',
  'Audio': 'https://images.unsplash.com/photo-1590602847861-f357a9332bbc?auto=format&fit=crop&w=600&q=80',
  'Monitor': 'https://images.unsplash.com/photo-1547658719-da2b51169166?auto=format&fit=crop&w=600&q=80',
  'Tripod': 'https://images.unsplash.com/photo-1495745966610-2a67f2297e5e?auto=format&fit=crop&w=600&q=80',
  'Gimbal': 'https://images.unsplash.com/photo-1579783902614-a3fb3927b675?auto=format&fit=crop&w=600&q=80',
  'Drone': 'https://images.unsplash.com/photo-1508614589041-895b88991e3e?auto=format&fit=crop&w=600&q=80',
  'Accessories': 'https://images.unsplash.com/photo-1495745966610-2a67f2297e5e?auto=format&fit=crop&w=600&q=80',
};

export const PRESET_IMAGES: { label: string; url: string; category: GearCategory }[] = [
  {
    label: 'Sony A1 Camera',
    url: 'https://images.unsplash.com/photo-1516035069371-29a1b244cc32?auto=format&fit=crop&w=600&q=80',
    category: 'Camera Body',
  },
  {
    label: 'Mirrorless Body',
    url: 'https://images.unsplash.com/photo-1502920917128-1aa500764cbd?auto=format&fit=crop&w=600&q=80',
    category: 'Camera Body',
  },
  {
    label: 'G Master Zoom',
    url: 'https://images.unsplash.com/photo-1617005082133-548c4dd27f35?auto=format&fit=crop&w=600&q=80',
    category: 'Lens',
  },
  {
    label: 'Prime Portrait Lens',
    url: 'https://images.unsplash.com/photo-1512790182412-b19e6d62bc39?auto=format&fit=crop&w=600&q=80',
    category: 'Lens',
  },
  {
    label: 'Studio Strobe Monolight',
    url: 'https://images.unsplash.com/photo-1520390138845-fd2d229dd553?auto=format&fit=crop&w=600&q=80',
    category: 'Lighting',
  },
  {
    label: 'Carbon Tripod',
    url: 'https://images.unsplash.com/photo-1495745966610-2a67f2297e5e?auto=format&fit=crop&w=600&q=80',
    category: 'Accessories',
  },
];

export function getCategoryIcon(
  cat: GearCategory | string,
  className = 'w-4 h-4 text-[#8E8E93]'
) {
  switch (cat) {
    case 'Camera Body':
    case 'camera':
      return <Camera className={className} />;
    case 'Lens':
    case 'lens':
      return <Layers className={className} />;
    case 'Lighting':
    case 'light':
      return <Sun className={className} />;
    case 'Audio':
    case 'audio':
      return <Mic className={className} />;
    case 'Monitor':
    case 'monitor':
      return <Monitor className={className} />;
    case 'Tripod':
    case 'tripod':
      return <Compass className={className} />;
    case 'Gimbal':
    case 'gimbal':
      return <RotateCw className={className} />;
    case 'Drone':
    case 'drone':
      return <Navigation className={className} />;
    default:
      return <Camera className={className} />;
  }
}

export function getSearchResultMetaLine(item: GearDbSearchResult): string {
  if (item.source === 'cined') {
    if (item.type === 'camera') {
      return (
        [
          item.sensor,
          item.mounts?.length ? `${item.mounts.join('/')} mount` : null,
          item.weightG ? `${item.weightG}g` : null,
        ]
          .filter(Boolean)
          .join(' · ') || 'Camera Body'
      );
    } else {
      return (
        [
          item.focalLength,
          item.aperture,
          item.mounts?.length ? `${item.mounts.join('/')} mount` : null,
        ]
          .filter(Boolean)
          .join(' · ') || 'Optical Lens'
      );
    }
  } else {
    // Lightbag DB
    const parts: string[] = [];
    if (item.subcategory) parts.push(item.subcategory);
    if (item.keySpecs) {
      if (item.keySpecs.power) parts.push(String(item.keySpecs.power));
      if (item.keySpecs.cct) parts.push(String(item.keySpecs.cct));
      if (item.keySpecs.type && !item.subcategory) parts.push(String(item.keySpecs.type));
      if (item.keySpecs.screenSize) parts.push(String(item.keySpecs.screenSize));
      if (item.keySpecs.maxPayload) parts.push(`Payload: ${item.keySpecs.maxPayload}`);
      if (item.keySpecs.maxFlightTime) parts.push(String(item.keySpecs.maxFlightTime));
      if (item.keySpecs.polarPattern) parts.push(String(item.keySpecs.polarPattern));
    }
    if (item.weight) parts.push(String(item.weight));
    return parts.filter(Boolean).slice(0, 3).join(' · ') || item.category;
  }
}
