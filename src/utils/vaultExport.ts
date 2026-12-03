import { GearItem } from '../types';

export interface VaultValuationSummary {
  totalItems: number;
  valuedItems: number;
  verifiedItems: number;
  totalValue: number;
}

export interface InsuranceReportMeta {
  photographerName?: string;
  studioName?: string;
  exportedAt?: Date;
}

export const VAULT_CSV_HEADERS = [
  'Brand',
  'Model/Name',
  'Category',
  'Serial Number',
  'Shutter Count (EXIF)',
  'Purchase Value',
  'Purchase Date',
  'Notes',
  'Verified At',
] as const;

/**
 * RFC-4180 compliant CSV field escaping.
 * Wraps fields containing commas, quotes, CR, or LF in double quotes and escapes internal quotes.
 */
export function escapeCsvField(
  value: string | number | null | undefined
): string {
  if (value === null || value === undefined) return '';
  const str = String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Escapes HTML special characters so user-entered gear data can never inject markup or scripts.
 */
export function escapeHtml(
  value: string | number | null | undefined
): string {
  if (value === null || value === undefined) return '';
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

/**
 * Computes summary valuation metrics across the photographer's gear vault.
 */
export function calculateVaultValuation(gear: GearItem[]): VaultValuationSummary {
  let valuedItems = 0;
  let verifiedItems = 0;
  let totalValue = 0;

  for (const item of gear) {
    if (
      typeof item.purchaseValue === 'number' &&
      Number.isFinite(item.purchaseValue) &&
      item.purchaseValue > 0
    ) {
      valuedItems += 1;
      totalValue += item.purchaseValue;
    }
    if (item.exifMetadata) {
      verifiedItems += 1;
    }
  }

  return {
    totalItems: gear.length,
    valuedItems,
    verifiedItems,
    totalValue: Math.round(totalValue * 100) / 100,
  };
}

function formatCurrency(amount: number): string {
  return `$${amount.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

/**
 * Generates an RFC-4180 compliant CSV schedule suitable for camera equipment insurance policies.
 */
export function generateVaultCsv(gear: GearItem[]): string {
  const headerRow = VAULT_CSV_HEADERS.map(escapeCsvField).join(',');

  const rows = gear.map((item) => {
    const shutterCount =
      typeof item.exifMetadata?.shutterCount === 'number' &&
      Number.isFinite(item.exifMetadata.shutterCount)
        ? item.exifMetadata.shutterCount
        : '';

    const purchaseValue =
      typeof item.purchaseValue === 'number' &&
      Number.isFinite(item.purchaseValue) &&
      item.purchaseValue > 0
        ? item.purchaseValue.toFixed(2)
        : '';

    const verifiedAt = item.exifMetadata?.verifiedAt || '';

    const fields = [
      item.brand || '',
      item.name || '',
      item.category || '',
      item.serialNumber || '',
      shutterCount,
      purchaseValue,
      item.purchaseDate || '',
      item.notes || '',
      verifiedAt,
    ];

    return fields.map(escapeCsvField).join(',');
  });

  return [headerRow, ...rows].join('\r\n');
}

/**
 * Generates a clean, printable HTML Insurance Schedule report with full HTML escaping.
 */
export function generateInsuranceReportHtml(
  gear: GearItem[],
  meta: InsuranceReportMeta = {}
): string {
  const summary = calculateVaultValuation(gear);
  const exportedAt = meta.exportedAt || new Date();
  const formattedDate = exportedAt.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  const ownerTitle = escapeHtml(
    meta.studioName || meta.photographerName || 'Lightbag Equipment Vault'
  );
  const ownerSub =
    meta.studioName && meta.photographerName
      ? escapeHtml(meta.photographerName)
      : '';

  const rowsHtml = gear
    .map((item) => {
      const valueDisplay =
        typeof item.purchaseValue === 'number' &&
        Number.isFinite(item.purchaseValue) &&
        item.purchaseValue > 0
          ? formatCurrency(item.purchaseValue)
          : '—';
      const shutterDisplay =
        typeof item.exifMetadata?.shutterCount === 'number'
          ? item.exifMetadata.shutterCount.toLocaleString('en-US')
          : '—';
      const verifiedDisplay = item.exifMetadata
        ? item.exifMetadata.verifiedAt
          ? `EXIF Verified (${escapeHtml(
              item.exifMetadata.verifiedAt.slice(0, 10)
            )})`
          : 'EXIF Verified'
        : 'Recorded';

      return `
        <tr>
          <td>
            <div class="item-name">${escapeHtml(item.name)}</div>
            ${
              item.notes
                ? `<div class="item-notes">${escapeHtml(
                    item.notes.slice(0, 180)
                  )}</div>`
                : ''
            }
          </td>
          <td>${escapeHtml(item.brand || '—')}</td>
          <td>${escapeHtml(item.category)}</td>
          <td class="mono">${escapeHtml(item.serialNumber || '—')}</td>
          <td class="mono right">${shutterDisplay}</td>
          <td class="mono">${escapeHtml(item.purchaseDate || '—')}</td>
          <td class="mono right">${valueDisplay}</td>
          <td>${verifiedDisplay}</td>
        </tr>`;
    })
    .join('');

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <title>Lightbag Equipment Insurance Schedule</title>
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
      color: #111111;
      background: #ffffff;
      margin: 0;
      padding: 32px;
      line-height: 1.45;
    }
    .header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      border-bottom: 2px solid #111111;
      padding-bottom: 16px;
      margin-bottom: 24px;
    }
    .brand-tag {
      font-size: 11px;
      font-weight: 700;
      letter-spacing: 0.1em;
      text-transform: uppercase;
      color: #FF2D20;
      margin-bottom: 4px;
    }
    h1 {
      margin: 0;
      font-size: 22px;
      font-weight: 700;
      letter-spacing: -0.02em;
    }
    .subtitle {
      font-size: 13px;
      color: #555555;
      margin-top: 4px;
    }
    .meta-right {
      text-align: right;
      font-size: 12px;
      color: #555555;
    }
    .summary-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 12px;
      margin-bottom: 24px;
    }
    .summary-card {
      border: 1px solid #e2e2e2;
      border-radius: 10px;
      padding: 12px 14px;
      background: #fafafa;
    }
    .summary-label {
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: #666666;
      margin-bottom: 4px;
    }
    .summary-value {
      font-size: 18px;
      font-weight: 700;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      font-size: 11.5px;
    }
    th {
      text-align: left;
      font-size: 10px;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: #555555;
      border-bottom: 1.5px solid #111111;
      padding: 8px 6px;
    }
    td {
      border-bottom: 1px solid #e5e5e5;
      padding: 9px 6px;
      vertical-align: top;
    }
    .item-name {
      font-weight: 600;
      color: #111111;
    }
    .item-notes {
      font-size: 10.5px;
      color: #666666;
      margin-top: 2px;
      white-space: pre-line;
    }
    .mono {
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
    }
    .right {
      text-align: right;
    }
    .footer {
      margin-top: 28px;
      padding-top: 12px;
      border-top: 1px solid #e5e5e5;
      font-size: 10.5px;
      color: #777777;
      display: flex;
      justify-content: space-between;
    }
    @media print {
      body { padding: 12px; }
      .summary-card { -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="brand-tag">Lightbag • Equipment Insurance Schedule</div>
      <h1>${ownerTitle}</h1>
      ${ownerSub ? `<div class="subtitle">${ownerSub}</div>` : ''}
    </div>
    <div class="meta-right">
      <div><strong>Exported:</strong> ${escapeHtml(formattedDate)}</div>
      <div><strong>Items Listed:</strong> ${summary.totalItems}</div>
    </div>
  </div>

  <div class="summary-grid">
    <div class="summary-card">
      <div class="summary-label">Total Insured Value</div>
      <div class="summary-value">${formatCurrency(summary.totalValue)}</div>
    </div>
    <div class="summary-card">
      <div class="summary-label">Scheduled Items</div>
      <div class="summary-value">${summary.totalItems} (${summary.valuedItems} valued)</div>
    </div>
    <div class="summary-card">
      <div class="summary-label">EXIF Verified</div>
      <div class="summary-value">${summary.verifiedItems} / ${summary.totalItems}</div>
    </div>
  </div>

  <table>
    <thead>
      <tr>
        <th>Model / Name</th>
        <th>Brand</th>
        <th>Category</th>
        <th>Serial Number</th>
        <th class="right">Shutter</th>
        <th>Purchased</th>
        <th class="right">Value</th>
        <th>Status</th>
      </tr>
    </thead>
    <tbody>
      ${
        rowsHtml ||
        `<tr><td colspan="8" style="text-align:center;color:#777;padding:20px;">No equipment items recorded.</td></tr>`
      }
    </tbody>
  </table>

  <div class="footer">
    <span>Generated by Lightbag Gear Vault</span>
    <span>Total Declared Value: ${formatCurrency(summary.totalValue)}</span>
  </div>
</body>
</html>`;
}

/**
 * Triggers a browser download of the insurance CSV file.
 */
export function downloadVaultCsv(
  gear: GearItem[],
  filename = `lightbag-insurance-vault-${new Date().toISOString().slice(0, 10)}.csv`
): void {
  const csv = generateVaultCsv(gear);
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

/**
 * Prints the insurance report using a hidden same-origin iframe (avoids window.open popups).
 */
export function printInsuranceReport(
  gear: GearItem[],
  meta: InsuranceReportMeta = {}
): void {
  const html = generateInsuranceReportHtml(gear, meta);
  const iframe = document.createElement('iframe');
  iframe.style.position = 'fixed';
  iframe.style.width = '0';
  iframe.style.height = '0';
  iframe.style.border = '0';
  iframe.style.visibility = 'hidden';
  iframe.setAttribute('aria-hidden', 'true');

  const cleanup = () => {
    setTimeout(() => {
      if (iframe.parentNode) {
        iframe.parentNode.removeChild(iframe);
      }
    }, 1000);
  };

  iframe.onload = () => {
    try {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
    } catch {
      downloadInsuranceReportHtml(gear, meta);
    } finally {
      cleanup();
    }
  };

  iframe.srcdoc = html;
  document.body.appendChild(iframe);
}

/**
 * Downloads the standalone printable HTML report (useful fallback for mobile/offline archiving).
 */
export function downloadInsuranceReportHtml(
  gear: GearItem[],
  meta: InsuranceReportMeta = {},
  filename = `lightbag-insurance-report-${new Date().toISOString().slice(0, 10)}.html`
): void {
  const html = generateInsuranceReportHtml(gear, meta);
  const blob = new Blob([html], { type: 'text/html;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
