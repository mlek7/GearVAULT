import { describe, it, expect } from 'vitest';
import {
  formatShootDate,
  formatShootTime,
  formatRelativeDateLabel,
  isSameDay,
  getUpcomingShoots,
  getPastShoots,
  isMoreThan14DaysAway,
  evaluateShootAlerts,
} from '../dateUtils';
import type { AppSettings, GearItem, PackingItem, Shoot } from '../../types';

const baseSettings: AppSettings = {
  photographerName: 'Test Photographer',
  studioName: 'Test Studio',
  dateFormat: 'dd/mm/yyyy',
  timeFormat: '24h',
  tempUnit: 'C',
  theme: 'dark',
  morningAlertTime: '06:00',
  enableMorningAlerts: true,
  enableTwoHourCriticalAlert: true,
  soundEnabled: false,
  selectedCity: 'Paris',
};

describe('formatShootDate & formatShootTime', () => {
  it('formats dates in dd/mm/yyyy, mm/dd/yyyy, and yyyy-mm-dd formats', () => {
    const iso = '2026-10-15T14:30:00';
    expect(formatShootDate(iso, 'dd/mm/yyyy')).toMatch(/15\/10\/2026$/);
    expect(formatShootDate(iso, 'mm/dd/yyyy')).toMatch(/10\/15\/2026$/);
    expect(formatShootDate(iso, 'yyyy-mm-dd')).toMatch(/2026-10-15$/);
  });

  it('returns the original string for invalid dates', () => {
    expect(formatShootDate('not-a-date')).toBe('not-a-date');
    expect(formatShootTime('not-a-date')).toBe('');
  });

  it('formats time in 24h and 12h formats', () => {
    const iso = '2026-10-15T14:05:00';
    expect(formatShootTime(iso, '24h')).toBe('14:05');
    expect(formatShootTime(iso, '12h')).toMatch(/2:05\s?PM/i);
  });
});

describe('formatRelativeDateLabel', () => {
  const now = new Date('2026-10-15T12:00:00');

  it('labels future dates accurately (Today, Tomorrow, in Xd)', () => {
    expect(formatRelativeDateLabel('2026-10-15T18:00:00', now)).toEqual({
      text: 'Today',
      isPast: false,
      diffDays: 0,
    });
    expect(formatRelativeDateLabel('2026-10-16T10:00:00', now)).toEqual({
      text: 'Tomorrow',
      isPast: false,
      diffDays: 1,
    });
    expect(formatRelativeDateLabel('2026-10-18T10:00:00', now)).toEqual({
      text: 'in 3d',
      isPast: false,
      diffDays: 3,
    });
  });

  it('labels past dates accurately (Today earlier, Xd ago)', () => {
    expect(formatRelativeDateLabel('2026-10-15T08:00:00', now)).toEqual({
      text: 'Today',
      isPast: true,
      diffDays: 0,
    });
    expect(formatRelativeDateLabel('2026-10-13T09:00:00', now)).toEqual({
      text: '2d ago',
      isPast: true,
      diffDays: -2,
    });
  });

  it('handles invalid dates gracefully', () => {
    expect(formatRelativeDateLabel('invalid', now)).toEqual({
      text: 'invalid',
      isPast: false,
      diffDays: 0,
    });
  });
});

describe('shoot date filtering helpers', () => {
  const now = new Date('2026-10-15T12:00:00');
  const shoots: Shoot[] = [
    {
      id: 'past-older',
      title: 'Old Shoot',
      clientName: 'Client A',
      dateTime: '2026-10-01T10:00:00',
      location: 'Lyon',
      shootType: 'Portrait',
      generalNotes: '',
      createdAt: '2026-09-01T10:00:00',
    },
    {
      id: 'past-recent',
      title: 'Recent Shoot',
      clientName: 'Client B',
      dateTime: '2026-10-14T10:00:00',
      location: 'Paris',
      shootType: 'Commercial',
      generalNotes: '',
      createdAt: '2026-09-02T10:00:00',
    },
    {
      id: 'future-far',
      title: 'Far Shoot',
      clientName: 'Client C',
      dateTime: '2026-11-10T10:00:00',
      location: 'Nice',
      shootType: 'Wedding',
      generalNotes: '',
      createdAt: '2026-09-03T10:00:00',
    },
    {
      id: 'future-soon',
      title: 'Soon Shoot',
      clientName: 'Client D',
      dateTime: '2026-10-16T10:00:00',
      location: 'Marseille',
      shootType: 'Editorial',
      generalNotes: '',
      createdAt: '2026-09-04T10:00:00',
    },
  ];

  it('checks isSameDay properly', () => {
    expect(isSameDay(new Date('2026-10-15T01:00:00'), new Date('2026-10-15T23:59:00'))).toBe(true);
    expect(isSameDay(new Date('2026-10-15T23:59:00'), new Date('2026-10-16T00:01:00'))).toBe(false);
  });

  it('sorts upcoming shoots ascending and past shoots descending', () => {
    const upcoming = getUpcomingShoots(shoots, now);
    expect(upcoming.map((s) => s.id)).toEqual(['future-soon', 'future-far']);

    const past = getPastShoots(shoots, now);
    expect(past.map((s) => s.id)).toEqual(['past-recent', 'past-older']);
  });

  it('detects shoots more than 14 days away', () => {
    expect(isMoreThan14DaysAway('2026-11-10T10:00:00', now)).toBe(true);
    expect(isMoreThan14DaysAway('2026-10-20T10:00:00', now)).toBe(false);
  });
});

describe('evaluateShootAlerts', () => {
  it('generates critical alert when a shoot is within 2 hours and items are unpacked', () => {
    const soon = new Date(Date.now() + 45 * 60 * 1000).toISOString();
    const shoot: Shoot = {
      id: 'shoot-soon',
      title: 'Studio Portrait',
      clientName: 'Acme',
      dateTime: soon,
      location: 'Studio 1',
      shootType: 'Portrait',
      generalNotes: '',
      createdAt: new Date().toISOString(),
    };
    const gear: GearItem[] = [
      {
        id: 'g-1',
        name: 'Fujifilm X-T3',
        category: 'Camera Body',
        serialNumber: '',
        image: '',
        notes: '',
        createdAt: new Date().toISOString(),
      },
    ];
    const packing: PackingItem[] = [
      {
        id: 'p-1',
        shootId: 'shoot-soon',
        gearId: 'g-1',
        status: 'Needed',
        customNotes: '',
      },
    ];

    const alerts = evaluateShootAlerts([shoot], packing, gear, baseSettings);
    const critical = alerts.find((a) => a.type === 'two_hour_critical');
    expect(critical).toBeDefined();
    expect(critical?.missingItems).toContain('Fujifilm X-T3');
  });

  it('omits critical alert when all items are packed', () => {
    const soon = new Date(Date.now() + 45 * 60 * 1000).toISOString();
    const shoot: Shoot = {
      id: 'shoot-packed',
      title: 'Packed Shoot',
      clientName: 'Acme',
      dateTime: soon,
      location: 'Studio 1',
      shootType: 'Portrait',
      generalNotes: '',
      createdAt: new Date().toISOString(),
    };
    const packing: PackingItem[] = [
      {
        id: 'p-1',
        shootId: 'shoot-packed',
        gearId: 'g-1',
        status: 'Packed',
        customNotes: '',
      },
    ];

    const alerts = evaluateShootAlerts([shoot], packing, [], baseSettings);
    expect(alerts.find((a) => a.type === 'two_hour_critical')).toBeUndefined();
  });
});
