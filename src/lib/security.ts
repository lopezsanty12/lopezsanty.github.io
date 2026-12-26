export const MAX_UPLOAD_BYTES = 6 * 1024 * 1024;

export type VerifiedUploadMime = 'application/pdf' | 'image/jpeg' | 'image/png' | 'image/webp';

const SAFE_STORAGE_PATH_PATTERN =
  /^public\/(?:media\/(?:[a-z0-9_-]+\/)?[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}\.(?:jpg|jpeg|png|webp)|cv\/[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}\.pdf)$/;

const SAFE_LOCAL_ASSET_PATTERN = /^\/assets\/[a-zA-Z0-9][a-zA-Z0-9._-]{0,120}$/;

const STRICT_EMAIL_PATTERN =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const CONTROL_CHARS_ALL = /[\u0000-\u001F\u007F]/g;
const CONTROL_CHARS_KEEP_NEWLINES = /[\u0000-\u0009\u000B-\u001F\u007F]/g;

/**
 * Validates an S3 storage object key against strict prefix, traversal, encoding,
 * control character, and extension allowlists.
 */
export function isSafeStoragePath(path: string): boolean {
  if (!path || typeof path !== 'string') return false;
  if (path.length > 200) return false;
  if (path.includes('..') || path.includes('\\') || path.includes('//') || path.includes('%')) {
    return false;
  }
  if (CONTROL_CHARS_ALL.test(path)) {
    CONTROL_CHARS_ALL.lastIndex = 0;
    return false;
  }
  return SAFE_STORAGE_PATH_PATTERN.test(path);
}

/**
 * Detects real MIME type strictly from file header magic bytes.
 * Rejects SVG, HTML, scripts, and arbitrary binaries to prevent stored XSS and spoofing.
 */
export function detectVerifiedMimeType(bytes: Uint8Array): VerifiedUploadMime | null {
  if (!bytes || bytes.length < 4) return null;

  // PDF: %PDF- (0x25 0x50 0x44 0x46 0x2D)
  if (
    bytes.length >= 5 &&
    bytes[0] === 0x25 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x44 &&
    bytes[3] === 0x46 &&
    bytes[4] === 0x2d
  ) {
    return 'application/pdf';
  }

  // JPEG: 0xFF 0xD8 0xFF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg';
  }

  // PNG: 0x89 0x50 0x4E 0x47 0x0D 0x0A 0x1A 0x0A
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return 'image/png';
  }

  // WebP: RIFF....WEBP
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && // R
    bytes[1] === 0x49 && // I
    bytes[2] === 0x46 && // F
    bytes[3] === 0x46 && // F
    bytes[8] === 0x57 && // W
    bytes[9] === 0x45 && // E
    bytes[10] === 0x42 && // B
    bytes[11] === 0x50 // P
  ) {
    return 'image/webp';
  }

  return null;
}

/**
 * Ensures the detected magic-byte MIME matches the allowed S3 storage namespace.
 */
export function isMimeCompatibleWithPath(path: string, mime: VerifiedUploadMime): boolean {
  if (!isSafeStoragePath(path)) return false;
  if (path.startsWith('public/cv/')) {
    return mime === 'application/pdf';
  }
  if (path.startsWith('public/media/')) {
    return mime === 'image/jpeg' || mime === 'image/png' || mime === 'image/webp';
  }
  return false;
}

/**
 * Allows only explicit http: and https: URLs. Blocks javascript:, data:, vbscript:, etc.
 */
export function sanitizeHttpUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Allows safe local /assets/<file> paths or strict https: URLs.
 */
export function sanitizeAssetUrl(url: string | null | undefined): string {
  if (!url || typeof url !== 'string') return '';
  const trimmed = url.trim();
  if (!trimmed) return '';
  if (trimmed.startsWith('//')) return '';
  if (trimmed.startsWith('/')) {
    if (trimmed.includes('..') || trimmed.includes('\\') || CONTROL_CHARS_ALL.test(trimmed)) {
      CONTROL_CHARS_ALL.lastIndex = 0;
      return '';
    }
    return SAFE_LOCAL_ASSET_PATTERN.test(trimmed) ? trimmed : '';
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return '';
    }
    return parsed.toString();
  } catch {
    return '';
  }
}

/**
 * Validates recipient email strictly and strips CRLF from subject before building mailto:.
 */
export function sanitizeMailtoHref(email: string, subject?: string, body?: string): string {
  if (!email || typeof email !== 'string') return '#';
  const trimmedEmail = email.trim();
  if (trimmedEmail.length > 180 || !STRICT_EMAIL_PATTERN.test(trimmedEmail)) {
    return '#';
  }

  const params = new URLSearchParams();
  if (subject) {
    const cleanSubject = subject.replace(/[\r\n]+/g, ' ').trim();
    if (cleanSubject) {
      params.set('subject', cleanSubject);
    }
  }
  if (body) {
    const cleanBody = body.replace(/\u0000/g, '').trim();
    if (cleanBody) {
      params.set('body', cleanBody);
    }
  }

  const query = params.toString();
  return query ? `mailto:${trimmedEmail}?${query}` : `mailto:${trimmedEmail}`;
}

/**
 * Removes NUL and ASCII control characters from user-supplied text.
 */
export function stripControlChars(value: string, allowNewlines = false): string {
  if (!value || typeof value !== 'string') return '';
  const normalized = allowNewlines ? value.replace(/\r\n?/g, '\n') : value;
  const pattern = allowNewlines ? CONTROL_CHARS_KEEP_NEWLINES : CONTROL_CHARS_ALL;
  pattern.lastIndex = 0;
  return normalized.replace(pattern, '');
}

/**
 * Escapes JSON-LD payloads so embedded sequences like </script> cannot break out of the tag.
 */
export function escapeJsonLd(data: unknown): string {
  return JSON.stringify(data)
    .replace(/</g, '\\u003c')
    .replace(/>/g, '\\u003e')
    .replace(/&/g, '\\u0026')
    .replace(/\u2028/g, '\\u2028')
    .replace(/\u2029/g, '\\u2029');
}

export interface PasswordStrengthResult {
  score: 0 | 1 | 2 | 3 | 4;
  label: string;
  checks: {
    length12: boolean;
    upperLower: boolean;
    digit: boolean;
    symbol: boolean;
  };
}

/**
 * Evaluates password strength against minimum 12-character policy and character diversity.
 */
export function evaluatePasswordStrength(password: string): PasswordStrengthResult {
  const value = typeof password === 'string' ? password : '';
  const checks = {
    length12: value.length >= 12,
    upperLower: /[a-z]/.test(value) && /[A-Z]/.test(value),
    digit: /\d/.test(value),
    symbol: /[^a-zA-Z0-9\s]/.test(value),
  };

  if (!value) {
    return { score: 0, label: 'Sin ingresar', checks };
  }

  let passed = 0;
  if (checks.length12) passed += 1;
  if (checks.upperLower) passed += 1;
  if (checks.digit) passed += 1;
  if (checks.symbol) passed += 1;

  // Cap score at 1 if the mandatory 12-char length requirement isn't met yet.
  const rawScore = checks.length12 ? passed : Math.min(passed, 1);
  const score = Math.max(1, Math.min(4, rawScore)) as 0 | 1 | 2 | 3 | 4;

  const labels: Record<0 | 1 | 2 | 3 | 4, string> = {
    0: 'Sin ingresar',
    1: 'Débil',
    2: 'Aceptable',
    3: 'Fuerte',
    4: 'Excelente',
  };

  return { score, label: labels[score], checks };
}

export interface RateLimitDecision {
  allowed: boolean;
  remaining: number;
  retryAfterSec: number;
}

export interface SlidingWindowLimiter {
  check: (key: string, now?: number) => RateLimitDecision;
  size: () => number;
}

/**
 * Bounded in-memory sliding-window rate limiter with FIFO/oldest eviction.
 */
export function createSlidingWindowLimiter(opts: {
  maxRequests: number;
  windowMs: number;
  maxKeys?: number;
}): SlidingWindowLimiter {
  const maxRequests = Math.max(1, Math.floor(opts.maxRequests));
  const windowMs = Math.max(1, Math.floor(opts.windowMs));
  const maxKeys = Math.max(1, Math.floor(opts.maxKeys ?? 1000));
  const buckets = new Map<string, number[]>();

  function pruneExpired(now: number) {
    const cutoff = now - windowMs;
    for (const [k, timestamps] of buckets) {
      const fresh = timestamps.filter((t) => t > cutoff);
      if (fresh.length === 0) {
        buckets.delete(k);
      } else if (fresh.length !== timestamps.length) {
        buckets.set(k, fresh);
      }
    }
  }

  return {
    check(key: string, now = Date.now()): RateLimitDecision {
      const safeKey = key || 'unknown';
      const cutoff = now - windowMs;

      if (buckets.size >= maxKeys && !buckets.has(safeKey)) {
        pruneExpired(now);
        while (buckets.size >= maxKeys) {
          const oldestKey = buckets.keys().next().value;
          if (oldestKey === undefined) break;
          buckets.delete(oldestKey);
        }
      }

      const existing = buckets.get(safeKey) ?? [];
      const active = existing.filter((t) => t > cutoff);

      if (active.length >= maxRequests) {
        buckets.set(safeKey, active);
        const oldestActive = active[0] ?? now;
        const retryAfterMs = Math.max(1, oldestActive + windowMs - now);
        return {
          allowed: false,
          remaining: 0,
          retryAfterSec: Math.ceil(retryAfterMs / 1000),
        };
      }

      active.push(now);
      buckets.set(safeKey, active);
      return {
        allowed: true,
        remaining: Math.max(0, maxRequests - active.length),
        retryAfterSec: 0,
      };
    },
    size(): number {
      return buckets.size;
    },
  };
}

const CSV_FORMULA_TRIGGER = /^[\s\u0000-\u001F]*[=+\-@\t\r]/;

/**
 * Neutralizes OWASP CSV / Spreadsheet Formula Injection (CWE-1236) by prefixing
 * values starting with =, +, -, @, tab, or CR (even after whitespace) with a single quote.
 */
export function sanitizeCsvCell(value: unknown): string {
  const raw = value === null || value === undefined ? '' : String(value);
  const normalized = raw.replace(/\r\n?/g, '\n').replace(/\u0000/g, '');
  const neutralized = CSV_FORMULA_TRIGGER.test(normalized) ? `'${normalized}` : normalized;
  const escaped = neutralized.replace(/"/g, '""');
  return `"${escaped}"`;
}

export interface CsvExportableMessage {
  createdAt?: string;
  status: string;
  name: string;
  email: string;
  organization?: string;
  serviceInterest?: string;
  locale: string;
  message: string;
  adminNotes?: string;
}

/**
 * Serializes admin contact messages into an Excel-safe UTF-8 CSV with BOM
 * and formula-injection neutralization on every cell.
 */
export function serializeMessagesToSafeCsv(messages: CsvExportableMessage[]): string {
  const header = [
    'Fecha',
    'Estado',
    'Nombre',
    'Correo',
    'Organización',
    'Servicio',
    'Idioma',
    'Mensaje',
    'Notas',
  ]
    .map(sanitizeCsvCell)
    .join(',');

  const rows = messages.map((msg) =>
    [
      msg.createdAt ?? '',
      msg.status,
      msg.name,
      msg.email,
      msg.organization ?? '',
      msg.serviceInterest ?? '',
      msg.locale,
      msg.message,
      msg.adminNotes ?? '',
    ]
      .map(sanitizeCsvCell)
      .join(',')
  );

  return `\uFEFF${[header, ...rows].join('\r\n')}`;
}

function isPrivateOrReservedIpv4(hostname: string): boolean {
  const match = hostname.match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/);
  if (!match) return false;
  const octets = match.slice(1).map(Number);
  if (octets.some((n) => n < 0 || n > 255)) return true;
  const [a, b] = octets;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 192 && b === 168) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 100 && b >= 64 && b <= 127) return true;
  return false;
}

/**
 * Validates outbound webhook URLs against SSRF targets: requires strict https:,
 * no embedded credentials, port empty or 443, and blocks localhost / internal /
 * loopback / link-local / private IP literals.
 */
export function isSafeExternalWebhookUrl(rawUrl: string | null | undefined): boolean {
  if (!rawUrl || typeof rawUrl !== 'string') return false;
  const trimmed = rawUrl.trim();
  if (!trimmed) return false;

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return false;
  }

  if (parsed.protocol !== 'https:') return false;
  if (parsed.username || parsed.password) return false;
  if (parsed.port && parsed.port !== '443') return false;

  const host = parsed.hostname.toLowerCase().replace(/\.$/, '');
  if (!host) return false;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return false;
  }
  // Reject IPv6 literals (including bracketed [::1], [fc..], [fe80..])
  if (host.includes(':') || host.startsWith('[') || host.endsWith(']')) {
    return false;
  }
  // Reject hex or integer IP obfuscation (e.g. 0x7f000001, 2130706433)
  if (/^0x/i.test(host) || /^\d+$/.test(host)) {
    return false;
  }
  if (isPrivateOrReservedIpv4(host)) {
    return false;
  }

  return true;
}
