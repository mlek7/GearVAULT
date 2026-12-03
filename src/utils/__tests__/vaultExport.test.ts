import { describe, expect, it } from 'vitest';
import { GearItem } from '../../types';
import {
  VAULT_CSV_HEADERS,
  calculateVaultValuation,
  escapeCsvField,
  escapeHtml,
  generateInsuranceReportHtml,
  generateVaultCsv,
} from '../vaultExport';

const sampleGear: GearItem[] = [
  {
    id: 'gear-1',
    name: 'A7 IV "Cinema" Body',
    brand: 'Sony',
    category: 'Camera Body',
    serialNumber: 'SN-123,456',
    image: '',
    notes: 'Primary body,\nkept in Pelican 1510',
    createdAt: '2026-01-10T10:00:00.000Z',
    purchaseValue: 2498.5,
    purchaseDate: '2025-05-14',
    exifMetadata: {
      shutterCount: 14820,
      verifiedAt: '2026-02-01T08:00:00.000Z',
    },
  },
  {
    id: 'gear-2',
    name: 'FE 50mm f/1.2 GM',
    brand: 'Sony',
    category: 'Lens',
    serialNumber: 'SN-LENS-99',
    image: '',
    notes: 'Mint condition',
    createdAt: '2026-01-11T10:00:00.000Z',
    purchaseValue: 1998,
    purchaseDate: '2025-06-01',
  },
  {
    id: 'gear-3',
    name: 'Carbon Tripod',
    category: 'Tripod',
    serialNumber: '',
    image: '',
    notes: '',
    createdAt: '2026-01-12T10:00:00.000Z',
  },
];

describe('vaultExport utilities', () => {
  describe('escapeCsvField (RFC-4180)', () => {
    it('returns plain strings unchanged when no special chars exist', () => {
      expect(escapeCsvField('Sony A7 IV')).toBe('Sony A7 IV');
      expect(escapeCsvField(14820)).toBe('14820');
      expect(escapeCsvField(null)).toBe('');
      expect(escapeCsvField(undefined)).toBe('');
    });

    it('quotes fields containing commas, quotes, or newlines and doubles quotes', () => {
      expect(escapeCsvField('SN-123,456')).toBe('"SN-123,456"');
      expect(escapeCsvField('A7 IV "Cinema"')).toBe('"A7 IV ""Cinema"""');
      expect(escapeCsvField('Line 1\nLine 2')).toBe('"Line 1\nLine 2"');
      expect(escapeCsvField('Line 1\r\nLine 2')).toBe('"Line 1\r\nLine 2"');
    });
  });

  describe('calculateVaultValuation', () => {
    it('totals valid positive purchase values and counts verified items', () => {
      const summary = calculateVaultValuation(sampleGear);
      expect(summary.totalItems).toBe(3);
      expect(summary.valuedItems).toBe(2);
      expect(summary.verifiedItems).toBe(1);
      expect(summary.totalValue).toBe(4496.5);
    });

    it('handles empty arrays and invalid/non-positive values gracefully', () => {
      expect(calculateVaultValuation([])).toEqual({
        totalItems: 0,
        valuedItems: 0,
        verifiedItems: 0,
        totalValue: 0,
      });

      const edgeGear: GearItem[] = [
        { ...sampleGear[2], purchaseValue: 0 },
        { ...sampleGear[2], id: 'g-neg', purchaseValue: -100 },
        { ...sampleGear[2], id: 'g-nan', purchaseValue: Number.NaN },
      ];
      expect(calculateVaultValuation(edgeGear).totalValue).toBe(0);
      expect(calculateVaultValuation(edgeGear).valuedItems).toBe(0);
    });
  });

  describe('generateVaultCsv', () => {
    it('produces exact required headers and properly escaped rows', () => {
      const csv = generateVaultCsv(sampleGear);
      const lines = csv.split('\r\n');

      expect(lines[0]).toBe(VAULT_CSV_HEADERS.join(','));
      expect(lines[0]).toBe(
        'Brand,Model/Name,Category,Serial Number,Shutter Count (EXIF),Purchase Value,Purchase Date,Notes,Verified At'
      );

      // Row 1 contains embedded newline in notes, so verify substrings across full CSV
      expect(csv).toContain(
        'Sony,"A7 IV ""Cinema"" Body",Camera Body,"SN-123,456",14820,2498.50,2025-05-14,"Primary body,\nkept in Pelican 1510",2026-02-01T08:00:00.000Z'
      );
      expect(csv).toContain(
        'Sony,FE 50mm f/1.2 GM,Lens,SN-LENS-99,,1998.00,2025-06-01,Mint condition,'
      );
      expect(csv).toContain(',Carbon Tripod,Tripod,,,,,,');
    });
  });

  describe('escapeHtml and generateInsuranceReportHtml', () => {
    it('escapes dangerous HTML characters', () => {
      expect(escapeHtml(`<script>alert("xss")</script> & 'test'`)).toBe(
        '&lt;script&gt;alert(&quot;xss&quot;)&lt;/script&gt; &amp; &#39;test&#39;'
      );
    });

    it('renders valuation totals and escapes untrusted user input in report HTML', () => {
      const untrustedGear: GearItem[] = [
        {
          ...sampleGear[0],
          name: '<img src=x onerror=alert(1)>',
          notes: '<script>evil()</script>',
        },
      ];

      const html = generateInsuranceReportHtml(untrustedGear, {
        studioName: 'Studio <b>Alpha</b>',
        photographerName: 'Alex & Co',
        exportedAt: new Date('2026-03-15T12:00:00Z'),
      });

      expect(html).toContain('Studio &lt;b&gt;Alpha&lt;/b&gt;');
      expect(html).toContain('Alex &amp; Co');
      expect(html).toContain('&lt;img src=x onerror=alert(1)&gt;');
      expect(html).toContain('&lt;script&gt;evil()&lt;/script&gt;');
      expect(html).not.toContain('<script>evil()</script>');
      expect(html).toContain('$2,498.50');
      expect(html).toContain('14,820');
    });
  });
});
