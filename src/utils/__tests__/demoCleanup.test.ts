import { describe, it, expect } from 'vitest';
import {
  isDemoGear,
  isDemoShoot,
  isDemoPacking,
  isDemoMoodboard,
  isDemoNotification,
  sanitizeGearList,
  sanitizeShootsList,
  sanitizePackingList,
  sanitizeMoodboardsList,
  sanitizeNotificationsList,
  sanitizeSettings,
} from '../demoCleanup';
import type { GearItem, Shoot, PackingItem, MoodboardItem, AlertNotification } from '../../types';

describe('demoCleanup gear rules', () => {
  it('flags seeded demo gear IDs, serial numbers, and demo names', () => {
    expect(isDemoGear({ id: 'gear-1', name: 'Anything' })).toBe(true);
    expect(isDemoGear({ id: 'custom-1', name: 'Camera', serialNumber: 'SN-S1-904821' })).toBe(true);
    expect(
      isDemoGear({ id: 'custom-2', name: 'Sony Alpha 1 Flagship Mirrorless Body' })
    ).toBe(true);
  });

  it('never removes user Fujifilm or X-T3 items', () => {
    expect(isDemoGear({ id: 'gear-1', name: 'Fujifilm X-T3', brand: 'Fujifilm' })).toBe(false);
    expect(isDemoGear({ id: 'custom-fuji', name: 'My X-T3 Body' })).toBe(false);
  });

  it('keeps user-added items from CineD or Lightbag DB with non-seed IDs', () => {
    expect(
      isDemoGear({
        id: 'gear-1700000000',
        name: 'Sony FX3 Cinema Line Camera',
        source: 'cined',
      })
    ).toBe(false);

    expect(
      isDemoGear({
        id: 'gear-1700000001',
        name: 'DJI Mic 2 Wireless Microphone (2 TX + 1 RX)',
        source: 'lightbag-db',
      })
    ).toBe(false);
  });

  it('filters demo items out of sanitizeGearList while preserving real user gear', () => {
    const items: GearItem[] = [
      {
        id: 'gear-2',
        name: 'Sony FX3 Cinema Line Camera',
        category: 'Camera Body',
        serialNumber: 'SN-FX-339102',
        image: '',
        notes: '',
        createdAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'gear-1760000000',
        name: 'Leica Q3',
        category: 'Camera Body',
        serialNumber: 'SN-USER-001',
        image: '',
        notes: '',
        createdAt: '2026-01-02T00:00:00Z',
      },
    ];

    const sanitized = sanitizeGearList(items);
    expect(sanitized).toHaveLength(1);
    expect(sanitized[0].id).toBe('gear-1760000000');
  });
});

describe('demoCleanup shoots, packing, moodboards, notifications, and settings', () => {
  it('filters demo shoots, packing items, moodboards, and notifications', () => {
    const shoots: Shoot[] = [
      {
        id: 'shoot-1',
        title: 'Autumn Golden Hour Editorial',
        clientName: 'Demo',
        dateTime: '2026-10-10T10:00:00',
        location: 'SF',
        shootType: 'Editorial',
        generalNotes: '',
        createdAt: '2026-01-01T00:00:00Z',
      },
      {
        id: 'shoot-1760000000',
        title: 'Client Brand Campaign',
        clientName: 'Real Client',
        dateTime: '2026-10-20T10:00:00',
        location: 'Paris',
        shootType: 'Commercial',
        generalNotes: '',
        createdAt: '2026-01-02T00:00:00Z',
      },
    ];
    expect(isDemoShoot(shoots[0])).toBe(true);
    expect(sanitizeShootsList(shoots).map((s) => s.id)).toEqual(['shoot-1760000000']);

    const packing: PackingItem[] = [
      { id: 'pack-1-1', shootId: 'shoot-1', gearId: 'gear-1', status: 'Needed', customNotes: '' },
      { id: 'pack-real-1', shootId: 'shoot-1760000000', gearId: 'gear-1760000000', status: 'Packed', customNotes: '' },
    ];
    expect(isDemoPacking(packing[0])).toBe(true);
    expect(sanitizePackingList(packing).map((p) => p.id)).toEqual(['pack-real-1']);

    const moodboards: MoodboardItem[] = [
      { id: 'mb-1-99', shootId: 'shoot-1', imageUrl: 'https://example.com/a.jpg', caption: 'Demo', createdAt: '2026-01-01' },
      { id: 'mb-real-1', shootId: 'shoot-1760000000', imageUrl: 'https://example.com/b.jpg', caption: 'Ref', createdAt: '2026-01-02' },
    ];
    expect(isDemoMoodboard(moodboards[0])).toBe(true);
    expect(sanitizeMoodboardsList(moodboards).map((m) => m.id)).toEqual(['mb-real-1']);

    const alerts: AlertNotification[] = [
      {
        id: 'sim-critical-1',
        shootId: 'shoot-1',
        shootTitle: 'Autumn Golden Hour Editorial',
        type: 'two_hour_critical',
        priority: 'critical',
        title: 'Critical',
        message: 'Pack Profoto now',
        timestamp: '2026-01-01',
        read: false,
      },
      {
        id: 'alert-real-1',
        shootId: 'shoot-1760000000',
        shootTitle: 'Client Brand Campaign',
        type: 'morning_review',
        priority: 'high',
        title: 'Morning Call',
        message: 'Review your gear list',
        timestamp: '2026-01-02',
        read: false,
      },
    ];
    expect(isDemoNotification(alerts[0])).toBe(true);
    expect(sanitizeNotificationsList(alerts).map((a) => a.id)).toEqual(['alert-real-1']);
  });

  it('cleans legacy demo photographer and studio names from settings', () => {
    expect(
      sanitizeSettings({
        photographerName: 'Alex Rivera',
        studioName: 'Lumina Studio SF',
        selectedCity: 'Paris',
      })
    ).toEqual({
      photographerName: '',
      studioName: '',
      selectedCity: 'Paris',
    });

    expect(
      sanitizeSettings({
        photographerName: 'Melek',
        studioName: 'Lightbag Studio',
      })
    ).toEqual({
      photographerName: 'Melek',
      studioName: 'Lightbag Studio',
    });
  });
});
