import { describe, it, expect } from 'vitest';
import {
  isPrivateOrReservedIp,
  validateExternalUrlSyntax,
  readBodyWithLimit,
} from '../urlSafety';

describe('isPrivateOrReservedIp', () => {
  it('blocks private, loopback, metadata, CGNAT, and reserved IPv4 addresses', () => {
    const blocked = [
      '0.0.0.0',
      '0.1.2.3',
      '10.0.0.1',
      '10.255.255.254',
      '100.64.0.1',
      '100.127.255.254',
      '127.0.0.1',
      '127.10.20.30',
      '169.254.169.254',
      '172.16.0.1',
      '172.31.255.254',
      '192.168.0.1',
      '192.168.100.25',
      '224.0.0.1',
      '240.0.0.1',
      '255.255.255.255',
    ];
    for (const ip of blocked) {
      expect(isPrivateOrReservedIp(ip), `expected ${ip} to be blocked`).toBe(true);
    }
  });

  it('allows public IPv4 addresses including boundaries outside private ranges', () => {
    const allowed = [
      '1.1.1.1',
      '8.8.8.8',
      '9.255.255.255',
      '100.63.255.255',
      '100.128.0.1',
      '172.15.255.255',
      '172.32.0.1',
      '192.167.1.1',
      '223.255.255.254',
    ];
    for (const ip of allowed) {
      expect(isPrivateOrReservedIp(ip), `expected ${ip} to be allowed`).toBe(false);
    }
  });

  it('blocks private, loopback, link-local, multicast, and IPv4-mapped IPv6 addresses', () => {
    const blocked = [
      '::',
      '::1',
      '[::1]',
      'fc00::1',
      'fd12:3456:789a::1',
      'fe80::1',
      'fe80::1%eth0',
      'ff02::1',
      '::ffff:127.0.0.1',
      '::ffff:169.254.169.254',
      '::ffff:10.0.0.1',
      '::ffff:7f00:1',
    ];
    for (const ip of blocked) {
      expect(isPrivateOrReservedIp(ip), `expected ${ip} to be blocked`).toBe(true);
    }
  });

  it('allows public IPv6 and public IPv4-mapped IPv6 addresses', () => {
    expect(isPrivateOrReservedIp('2606:4700:4700::1111')).toBe(false);
    expect(isPrivateOrReservedIp('2001:4860:4860::8888')).toBe(false);
    expect(isPrivateOrReservedIp('::ffff:8.8.8.8')).toBe(false);
  });
});

describe('validateExternalUrlSyntax', () => {
  it('accepts valid public http and https URLs', () => {
    const parsed = validateExternalUrlSyntax('https://databases.cined.com/camera/sony-fx3');
    expect(parsed.hostname).toBe('databases.cined.com');
    expect(parsed.protocol).toBe('https:');

    const httpUrl = validateExternalUrlSyntax('http://example.com/image.jpg');
    expect(httpUrl.protocol).toBe('http:');
  });

  it('rejects non-http protocols', () => {
    expect(() => validateExternalUrlSyntax('file:///etc/passwd')).toThrow();
    expect(() => validateExternalUrlSyntax('ftp://example.com/file.jpg')).toThrow();
    expect(() => validateExternalUrlSyntax('javascript:alert(1)')).toThrow();
  });

  it('rejects URLs with embedded credentials', () => {
    expect(() => validateExternalUrlSyntax('https://user:pass@example.com/img.png')).toThrow();
    expect(() => validateExternalUrlSyntax('https://token@example.com/img.png')).toThrow();
  });

  it('rejects localhost, internal domains, metadata hosts, and private IPs', () => {
    const badUrls = [
      'http://localhost/admin',
      'http://api.localhost:3000/test',
      'http://printer.local/status',
      'http://service.internal/secret',
      'http://metadata.google.internal/computeMetadata/v1/',
      'http://127.0.0.1:8080/',
      'http://169.254.169.254/latest/meta-data/',
      'http://192.168.1.1/',
      'http://[::1]/',
      'http://2130706433/',
    ];

    for (const url of badUrls) {
      expect(() => validateExternalUrlSyntax(url), `expected ${url} to throw`).toThrow();
    }
  });
});

describe('readBodyWithLimit', () => {
  it('reads bodies within the byte limit', async () => {
    const response = new Response('hello lightbag', {
      headers: { 'content-length': '14' },
    });
    const buffer = await readBodyWithLimit(response, 64);
    expect(buffer.toString('utf8')).toBe('hello lightbag');
  });

  it('rejects when content-length exceeds maxBytes', async () => {
    const response = new Response('short', {
      headers: { 'content-length': '1024' },
    });
    await expect(readBodyWithLimit(response, 100)).rejects.toThrow(/exceeds maximum/);
  });

  it('rejects when streamed body exceeds maxBytes without content-length', async () => {
    const chunk = new Uint8Array(64).fill(65);
    const stream = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(chunk);
        controller.enqueue(chunk);
        controller.close();
      },
    });
    const response = new Response(stream);
    await expect(readBodyWithLimit(response, 100)).rejects.toThrow(/exceeds maximum/);
  });
});
