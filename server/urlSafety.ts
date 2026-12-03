import dns from 'node:dns/promises';
import net from 'node:net';

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  'localhost.localdomain',
  'metadata.google.internal',
  'metadata',
]);

const BLOCKED_SUFFIXES = ['.localhost', '.local', '.internal'];

function stripBracketsAndZone(ip: string): string {
  let normalized = ip.trim().toLowerCase();
  if (normalized.startsWith('[') && normalized.endsWith(']')) {
    normalized = normalized.slice(1, -1);
  }
  const zoneIndex = normalized.indexOf('%');
  if (zoneIndex !== -1) {
    normalized = normalized.slice(0, zoneIndex);
  }
  return normalized;
}

function isPrivateOrReservedIpv4(ip: string): boolean {
  const parts = ip.split('.');
  if (parts.length !== 4) return true;
  const octets = parts.map((part) => Number(part));
  if (octets.some((n) => !Number.isInteger(n) || n < 0 || n > 255)) {
    return true;
  }

  const [a, b] = octets;

  // 0.0.0.0/8 ("this network")
  if (a === 0) return true;
  // 10.0.0.0/8 (RFC1918 private)
  if (a === 10) return true;
  // 100.64.0.0/10 (CGNAT / shared address space)
  if (a === 100 && b >= 64 && b <= 127) return true;
  // 127.0.0.0/8 (loopback)
  if (a === 127) return true;
  // 169.254.0.0/16 (link-local / cloud metadata)
  if (a === 169 && b === 254) return true;
  // 172.16.0.0/12 (RFC1918 private)
  if (a === 172 && b >= 16 && b <= 31) return true;
  // 192.168.0.0/16 (RFC1918 private)
  if (a === 192 && b === 168) return true;
  // >= 224.0.0.0 (multicast, reserved, broadcast)
  if (a >= 224) return true;

  return false;
}

function expandIpv6ToWords(ip: string): number[] | null {
  // Handle embedded IPv4 suffix (e.g. ::ffff:127.0.0.1)
  let work = ip;
  const lastColon = work.lastIndexOf(':');
  if (lastColon !== -1 && work.slice(lastColon + 1).includes('.')) {
    const ipv4Part = work.slice(lastColon + 1);
    if (net.isIPv4(ipv4Part)) {
      const [a, b, c, d] = ipv4Part.split('.').map(Number);
      const hi = ((a << 8) | b).toString(16);
      const lo = ((c << 8) | d).toString(16);
      work = `${work.slice(0, lastColon)}:${hi}:${lo}`;
    } else {
      return null;
    }
  }

  const doubleColonParts = work.split('::');
  if (doubleColonParts.length > 2) return null;

  let left: string[] = [];
  let right: string[] = [];

  if (doubleColonParts.length === 2) {
    left = doubleColonParts[0] ? doubleColonParts[0].split(':') : [];
    right = doubleColonParts[1] ? doubleColonParts[1].split(':') : [];
    const missing = 8 - (left.length + right.length);
    if (missing < 1) return null;
    const expanded = [...left, ...Array<string>(missing).fill('0'), ...right];
    const words = expanded.map((group) => parseInt(group, 16));
    if (words.some((w) => Number.isNaN(w) || w < 0 || w > 0xffff)) return null;
    return words;
  }

  const groups = work.split(':');
  if (groups.length !== 8) return null;
  const words = groups.map((group) => parseInt(group, 16));
  if (words.some((w) => Number.isNaN(w) || w < 0 || w > 0xffff)) return null;
  return words;
}

export function isPrivateOrReservedIp(ip: string): boolean {
  const normalized = stripBracketsAndZone(ip);
  const ipVersion = net.isIP(normalized);

  if (ipVersion === 4) {
    return isPrivateOrReservedIpv4(normalized);
  }

  if (ipVersion === 6) {
    const words = expandIpv6ToWords(normalized);
    if (!words) return true;

    const allZero = words.every((w) => w === 0);
    // :: (unspecified)
    if (allZero) return true;

    // ::1 (loopback)
    if (
      words[0] === 0 &&
      words[1] === 0 &&
      words[2] === 0 &&
      words[3] === 0 &&
      words[4] === 0 &&
      words[5] === 0 &&
      words[6] === 0 &&
      words[7] === 1
    ) {
      return true;
    }

    // IPv4-mapped IPv6 ::ffff:0:0/96
    if (
      words[0] === 0 &&
      words[1] === 0 &&
      words[2] === 0 &&
      words[3] === 0 &&
      words[4] === 0 &&
      words[5] === 0xffff
    ) {
      const a = (words[6] >> 8) & 0xff;
      const b = words[6] & 0xff;
      const c = (words[7] >> 8) & 0xff;
      const d = words[7] & 0xff;
      return isPrivateOrReservedIpv4(`${a}.${b}.${c}.${d}`);
    }

    // fc00::/7 (Unique Local Addresses)
    if ((words[0] & 0xfe00) === 0xfc00) return true;

    // fe80::/10 (Link-local unicast)
    if ((words[0] & 0xffc0) === 0xfe80) return true;

    // ff00::/8 (Multicast)
    if ((words[0] & 0xff00) === 0xff00) return true;

    return false;
  }

  return true;
}

export function validateExternalUrlSyntax(rawUrl: string): URL {
  if (typeof rawUrl !== 'string' || !rawUrl.trim()) {
    throw new Error('URL is required');
  }

  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new Error('Invalid URL syntax');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error(`Unsupported URL protocol: ${parsed.protocol}`);
  }

  if (parsed.username || parsed.password) {
    throw new Error('URLs with embedded credentials are not allowed');
  }

  const hostname = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!hostname) {
    throw new Error('URL hostname is required');
  }

  if (
    BLOCKED_HOSTNAMES.has(hostname) ||
    BLOCKED_SUFFIXES.some((suffix) => hostname.endsWith(suffix))
  ) {
    throw new Error(`Blocked hostname: ${hostname}`);
  }

  const unbracketedHost = stripBracketsAndZone(hostname);
  if (net.isIP(unbracketedHost)) {
    if (isPrivateOrReservedIp(unbracketedHost)) {
      throw new Error(`Private or reserved IP address is not allowed: ${unbracketedHost}`);
    }
  }

  return parsed;
}

export async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  const parsed = validateExternalUrlSyntax(rawUrl);
  const hostname = stripBracketsAndZone(parsed.hostname.toLowerCase().replace(/\.$/, ''));

  if (net.isIP(hostname)) {
    if (isPrivateOrReservedIp(hostname)) {
      throw new Error(`Private or reserved IP address is not allowed: ${hostname}`);
    }
    return parsed;
  }

  let addresses: Array<{ address: string; family: number }>;
  try {
    addresses = await dns.lookup(hostname, { all: true });
  } catch {
    throw new Error(`Failed to resolve hostname: ${hostname}`);
  }

  if (!addresses.length) {
    throw new Error(`No DNS records found for hostname: ${hostname}`);
  }

  for (const entry of addresses) {
    if (isPrivateOrReservedIp(entry.address)) {
      throw new Error(`Hostname resolves to private or reserved IP: ${hostname}`);
    }
  }

  return parsed;
}

export interface SafeFetchOptions {
  headers?: Record<string, string>;
  timeoutMs?: number;
  maxRedirects?: number;
}

export interface SafeFetchResult {
  response: Response;
  finalUrl: string;
}

const REDIRECT_STATUSES = new Set([301, 302, 303, 307, 308]);

export async function safeFetch(
  rawUrl: string,
  options: SafeFetchOptions = {}
): Promise<SafeFetchResult> {
  const { headers, timeoutMs = 10000, maxRedirects = 5 } = options;

  let currentUrl = (await assertSafeExternalUrl(rawUrl)).toString();

  for (let redirectCount = 0; redirectCount <= maxRedirects; redirectCount++) {
    const response = await fetch(currentUrl, {
      headers,
      redirect: 'manual',
      signal: AbortSignal.timeout(timeoutMs),
    });

    if (REDIRECT_STATUSES.has(response.status)) {
      const location = response.headers.get('location');
      if (!location) {
        return { response, finalUrl: currentUrl };
      }

      // Drain/cancel body to avoid leaking sockets before following redirect
      try {
        await response.body?.cancel();
      } catch {
        // ignore cancel errors
      }

      if (redirectCount === maxRedirects) {
        throw new Error(`Too many redirects (max ${maxRedirects})`);
      }

      const nextUrl = new URL(location, currentUrl).toString();
      currentUrl = (await assertSafeExternalUrl(nextUrl)).toString();
      continue;
    }

    return { response, finalUrl: currentUrl };
  }

  throw new Error(`Too many redirects (max ${maxRedirects})`);
}

export async function readBodyWithLimit(
  response: Response,
  maxBytes: number
): Promise<Buffer> {
  const contentLengthHeader = response.headers.get('content-length');
  if (contentLengthHeader) {
    const declaredBytes = Number(contentLengthHeader);
    if (Number.isFinite(declaredBytes) && declaredBytes > maxBytes) {
      try {
        await response.body?.cancel();
      } catch {
        // ignore
      }
      throw new Error(`Response body exceeds maximum allowed size of ${maxBytes} bytes`);
    }
  }

  if (!response.body) {
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > maxBytes) {
      throw new Error(`Response body exceeds maximum allowed size of ${maxBytes} bytes`);
    }
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let totalBytes = 0;

  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        totalBytes += value.byteLength;
        if (totalBytes > maxBytes) {
          await reader.cancel();
          throw new Error(`Response body exceeds maximum allowed size of ${maxBytes} bytes`);
        }
        chunks.push(value);
      }
    }
  } finally {
    reader.releaseLock();
  }

  return Buffer.concat(chunks, totalBytes);
}
