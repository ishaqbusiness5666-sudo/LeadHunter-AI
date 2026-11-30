import dns from 'node:dns/promises';
import net from 'node:net';
import axios from 'axios';

const BLOCKED_HOSTS = [
  'localhost',
  'metadata.google.internal',
  'metadata',
  'instance-data',
  '169.254.169.254',
];

const PRIVATE_RANGES = [
  ['10.0.0.0', 8],
  ['172.16.0.0', 12],
  ['192.168.0.0', 16],
  ['127.0.0.0', 8],
  ['169.254.0.0', 16],
  ['0.0.0.0', 8],
  ['100.64.0.0', 10],
];

const ipv4ToInt = (ip) =>
  ip.split('.').reduce((acc, octet) => (acc << 8) + Number(octet), 0) >>> 0;

const inRange = (ip, base, bits) => {
  const mask = bits === 0 ? 0 : (~0 << (32 - bits)) >>> 0;
  return (ipv4ToInt(ip) & mask) === (ipv4ToInt(base) & mask);
};

export class UnsafeUrlError extends Error {
  constructor(message) {
    super(message);
    this.name = 'UnsafeUrlError';
  }
}

const isPrivateIp = (ip) => {
  if (net.isIPv4(ip)) {
    if (PRIVATE_RANGES.some(([base, bits]) => inRange(ip, base, bits))) return true;
    return false;
  }
  if (net.isIPv6(ip)) {
    const lower = ip.toLowerCase();
    return (
      lower === '::1' ||
      lower === '::' ||
      lower.startsWith('fc') ||
      lower.startsWith('fd') ||
      lower.startsWith('fe80') ||
      lower.startsWith('::ffff:127.') ||
      lower.startsWith('::ffff:10.') ||
      lower.startsWith('::ffff:192.168.')
    );
  }
  return true;
};

export const assertSafeUrl = async (rawUrl) => {
  let url;
  try {
    url = new URL(rawUrl);
  } catch {
    throw new UnsafeUrlError('Enter a valid website URL.');
  }
  if (!['http:', 'https:'].includes(url.protocol)) {
    throw new UnsafeUrlError('Only http and https URLs can be analyzed.');
  }
  if (url.username || url.password) {
    throw new UnsafeUrlError('URLs with embedded credentials are not allowed.');
  }
  const host = url.hostname.toLowerCase();
  if (BLOCKED_HOSTS.includes(host)) {
    throw new UnsafeUrlError('This URL points to a blocked internal address.');
  }
  if (net.isIP(host)) {
    if (isPrivateIp(host)) throw new UnsafeUrlError('Private network addresses are blocked.');
  } else {
    let records;
    try {
      records = await dns.lookup(host, { all: true });
    } catch {
      throw new UnsafeUrlError('Could not resolve the website hostname.');
    }
    if (!records.length || records.some((r) => isPrivateIp(r.address))) {
      throw new UnsafeUrlError('The website resolves to a private or blocked address.');
    }
  }
  return url;
};

export const safeFetchPage = async (rawUrl, { timeout = 10000, maxBytes = 1_500_000 } = {}) => {
  let current = rawUrl;
  for (let hop = 0; hop < 4; hop += 1) {
    const url = await assertSafeUrl(current);
    const response = await axios.get(url.toString(), {
      timeout,
      maxRedirects: 0,
      maxContentLength: maxBytes,
      responseType: 'text',
      validateStatus: (status) => status >= 200 && status < 400,
      headers: {
        'User-Agent': 'LeadHunterAI-Analyzer/1.0 (+https://example.com/bot)',
        Accept: 'text/html,application/xhtml+xml',
      },
    });
    if (response.status >= 300 && response.status < 400 && response.headers.location) {
      current = new URL(response.headers.location, url).toString();
      continue;
    }
    return { url: url.toString(), html: response.data, headers: response.headers };
  }
  throw new UnsafeUrlError('Website redirected too many times.');
};

export default { assertSafeUrl, safeFetchPage, UnsafeUrlError };
