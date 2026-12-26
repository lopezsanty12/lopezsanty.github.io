import test from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_UPLOAD_BYTES,
  createSlidingWindowLimiter,
  detectVerifiedMimeType,
  escapeJsonLd,
  evaluatePasswordStrength,
  isMimeCompatibleWithPath,
  isSafeExternalWebhookUrl,
  isSafeStoragePath,
  sanitizeAssetUrl,
  sanitizeCsvCell,
  sanitizeHttpUrl,
  sanitizeMailtoHref,
  serializeMessagesToSafeCsv,
  stripControlChars,
} from '../src/lib/security.ts';

test('MAX_UPLOAD_BYTES is 6 MiB', () => {
  assert.equal(MAX_UPLOAD_BYTES, 6 * 1024 * 1024);
});

test('isSafeStoragePath allows valid media and cv keys', () => {
  assert.equal(isSafeStoragePath('public/cv/cv-santiago-lopez.pdf'), true);
  assert.equal(isSafeStoragePath('public/media/projects/1234-rsh-platform.jpg'), true);
  assert.equal(isSafeStoragePath('public/media/projects/cover.png'), true);
  assert.equal(isSafeStoragePath('public/media/avatar_v2.webp'), true);
});

test('isSafeStoragePath blocks traversal, encoding, SVG/HTML, and bad prefixes', () => {
  const invalidPaths = [
    '',
    '../../etc/passwd',
    'public/cv/../media/a.jpg',
    'public/media/..\\secret.png',
    'public/media//double.jpg',
    'public/media/%2e%2e/a.jpg',
    'public/media/xss.svg',
    'public/media/evil.html',
    'public/cv/malware.exe',
    'public/cv/cover.jpg',
    'public/media/doc.pdf',
    'private/cv/doc.pdf',
    'public/media/bad\u0000name.jpg',
    `public/media/${'a'.repeat(210)}.jpg`,
  ];
  for (const candidate of invalidPaths) {
    assert.equal(isSafeStoragePath(candidate), false, `expected rejected: ${candidate}`);
  }
});

test('detectVerifiedMimeType verifies real magic bytes and rejects spoofed files', () => {
  assert.equal(
    detectVerifiedMimeType(new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x37])),
    'application/pdf'
  );
  assert.equal(detectVerifiedMimeType(new Uint8Array([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg');
  assert.equal(
    detectVerifiedMimeType(new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    'image/png'
  );
  assert.equal(
    detectVerifiedMimeType(
      new Uint8Array([0x52, 0x49, 0x46, 0x46, 0x10, 0x00, 0x00, 0x00, 0x57, 0x45, 0x42, 0x50])
    ),
    'image/webp'
  );

  // SVG / HTML / script payloads disguised as image or PDF
  const svgBytes = new TextEncoder().encode('<svg onload="alert(1)"></svg>');
  const htmlBytes = new TextEncoder().encode('<!doctype html><script>alert(1)</script>');
  assert.equal(detectVerifiedMimeType(svgBytes), null);
  assert.equal(detectVerifiedMimeType(htmlBytes), null);
  assert.equal(detectVerifiedMimeType(new Uint8Array([0x00, 0x01])), null);
});

test('isMimeCompatibleWithPath enforces namespace MIME separation', () => {
  assert.equal(isMimeCompatibleWithPath('public/cv/cv.pdf', 'application/pdf'), true);
  assert.equal(isMimeCompatibleWithPath('public/cv/cv.pdf', 'image/png'), false);
  assert.equal(isMimeCompatibleWithPath('public/media/projects/a.jpg', 'image/jpeg'), true);
  assert.equal(isMimeCompatibleWithPath('public/media/projects/a.jpg', 'image/webp'), true);
  assert.equal(isMimeCompatibleWithPath('public/media/projects/a.jpg', 'application/pdf'), false);
});

test('sanitizeHttpUrl allows only http/https and strips dangerous schemes', () => {
  assert.equal(
    sanitizeHttpUrl('https://github.com/lopezsanty12'),
    'https://github.com/lopezsanty12'
  );
  assert.equal(sanitizeHttpUrl('http://lopezsanty.com'), 'http://lopezsanty.com/');
  assert.equal(sanitizeHttpUrl('javascript:alert(1)'), '');
  assert.equal(sanitizeHttpUrl('data:text/html,<script>alert(1)</script>'), '');
  assert.equal(sanitizeHttpUrl('vbscript:msgbox(1)'), '');
  assert.equal(sanitizeHttpUrl('not a url'), '');
  assert.equal(sanitizeHttpUrl(''), '');
});

test('sanitizeAssetUrl allows safe local /assets paths and strict https URLs only', () => {
  assert.equal(sanitizeAssetUrl('/assets/project-web-infra.jpg'), '/assets/project-web-infra.jpg');
  assert.equal(
    sanitizeAssetUrl('https://bucket.s3.us-east-1.amazonaws.com/img.jpg'),
    'https://bucket.s3.us-east-1.amazonaws.com/img.jpg'
  );
  assert.equal(sanitizeAssetUrl('http://insecure.example/img.jpg'), '');
  assert.equal(sanitizeAssetUrl('//evil.example/img.jpg'), '');
  assert.equal(sanitizeAssetUrl('/assets/../secret.jpg'), '');
  assert.equal(sanitizeAssetUrl('javascript:alert(1)'), '');
});

test('sanitizeMailtoHref validates email and neutralizes CRLF header injection', () => {
  assert.equal(sanitizeMailtoHref('slopez@lopezsanty.com'), 'mailto:slopez@lopezsanty.com');
  const href = sanitizeMailtoHref(
    'user@example.com',
    'Hello\r\nBcc: evil@attacker.com',
    'Line 1\nLine 2'
  );
  assert.ok(href.startsWith('mailto:user@example.com?'));
  assert.ok(!href.includes('\r'));
  assert.ok(!href.includes('\n'));
  assert.ok(!href.toLowerCase().includes('%0d%0a'));
  assert.equal(sanitizeMailtoHref('user@example.com\r\nBcc:evil@x.com'), '#');
  assert.equal(sanitizeMailtoHref('javascript:alert(1)'), '#');
  assert.equal(sanitizeMailtoHref('<script>@example.com'), '#');
});

test('stripControlChars strips ASCII control bytes safely', () => {
  assert.equal(stripControlChars('Hello\u0000\u0007World\nTest', false), 'HelloWorldTest');
  assert.equal(stripControlChars('Line1\r\nLine2\u0000!\tEnd', true), 'Line1\nLine2!End');
});

test('escapeJsonLd prevents script tag breakout', () => {
  const escaped = escapeJsonLd({ name: '</script><script>alert(1)</script>&test\u2028\u2029' });
  assert.ok(!escaped.includes('</script>'));
  assert.ok(!escaped.includes('<'));
  assert.ok(!escaped.includes('>'));
  assert.ok(!escaped.includes('&'));
  assert.ok(escaped.includes('\\u003c/script\\u003e'));
  assert.ok(escaped.includes('\\u2028'));
  assert.ok(escaped.includes('\\u2029'));
});

test('evaluatePasswordStrength scores empty, weak, acceptable, strong, and excellent', () => {
  assert.equal(evaluatePasswordStrength('').score, 0);
  assert.equal(evaluatePasswordStrength('Short1!').score, 1);
  assert.equal(evaluatePasswordStrength('short1!').checks.length12, false);
  assert.equal(evaluatePasswordStrength('alllowercase12').score, 2);
  assert.equal(evaluatePasswordStrength('MixedCase1234').score, 3);
  const strong = evaluatePasswordStrength('Strong#Pass2026');
  assert.equal(strong.score, 4);
  assert.equal(strong.label, 'Excelente');
  assert.deepEqual(strong.checks, {
    length12: true,
    upperLower: true,
    digit: true,
    symbol: true,
  });
});

test('createSlidingWindowLimiter enforces limits, slides window, and bounds memory', () => {
  const limiter = createSlidingWindowLimiter({ maxRequests: 2, windowMs: 1000, maxKeys: 3 });

  assert.equal(limiter.check('ip-1', 100).allowed, true);
  assert.equal(limiter.check('ip-1', 200).remaining, 0);
  const blocked = limiter.check('ip-1', 300);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.retryAfterSec, 1);

  // After window expires, requests are allowed again.
  assert.equal(limiter.check('ip-1', 1101).allowed, true);

  // Bounded eviction check
  limiter.check('ip-2', 1200);
  limiter.check('ip-3', 1200);
  limiter.check('ip-4', 1200);
  assert.ok(limiter.size() <= 3);
});

test('sanitizeCsvCell neutralizes OWASP formula injection and escapes quotes', () => {
  assert.equal(sanitizeCsvCell('=CMD|"/C calc"!A0'), '"\'=CMD|""/C calc""!A0"');
  assert.equal(sanitizeCsvCell('+1+1'), '"\'+1+1"');
  assert.equal(sanitizeCsvCell('-2+3'), '"\'-2+3"');
  assert.equal(sanitizeCsvCell('@SUM(1+1)'), '"\'@SUM(1+1)"');
  assert.equal(sanitizeCsvCell('  =HYPERLINK("http://evil")'), '"\'  =HYPERLINK(""http://evil"")"');
  assert.equal(sanitizeCsvCell('\t=1+1'), '"\'\t=1+1"');
  assert.equal(sanitizeCsvCell('Normal "quoted", text\nline2'), '"Normal ""quoted"", text\nline2"');
  assert.equal(sanitizeCsvCell(null), '""');
});

test('serializeMessagesToSafeCsv prepends UTF-8 BOM, headers, and neutralized rows', () => {
  const csv = serializeMessagesToSafeCsv([
    {
      createdAt: '2026-12-26T10:00:00Z',
      status: 'NEW',
      name: '=evil',
      email: 'test@example.com',
      organization: 'Org, Inc.',
      serviceInterest: 'Cloud & DevOps',
      locale: 'es',
      message: 'Hola\nMundo',
      adminNotes: '+note',
    },
  ]);
  assert.ok(csv.startsWith('\uFEFF'));
  const lines = csv.slice(1).split('\r\n');
  assert.equal(
    lines[0],
    '"Fecha","Estado","Nombre","Correo","Organización","Servicio","Idioma","Mensaje","Notas"'
  );
  assert.ok(lines[1].includes('"\'=evil"'));
  assert.ok(lines[1].includes('"Org, Inc."'));
  assert.ok(lines[1].includes('"\'+note"'));
});

test('isSafeExternalWebhookUrl permits public https webhooks and blocks SSRF targets', () => {
  assert.equal(isSafeExternalWebhookUrl('https://hooks.slack.com/services/T0/B0/XX'), true);
  assert.equal(isSafeExternalWebhookUrl('https://discord.com/api/webhooks/123/abc'), true);
  assert.equal(isSafeExternalWebhookUrl('https://notify.example.com:443/hook'), true);

  const blocked = [
    '',
    'http://hooks.slack.com/services/T0/B0/XX',
    'https://localhost/hook',
    'https://sub.localhost/hook',
    'https://service.local/hook',
    'https://metadata.internal/hook',
    'https://127.0.0.1/hook',
    'https://0.0.0.0/hook',
    'https://169.254.169.254/latest/meta-data',
    'https://10.0.0.1/hook',
    'https://172.16.0.5/hook',
    'https://172.31.255.10/hook',
    'https://192.168.1.10/hook',
    'https://100.64.0.1/hook',
    'https://[::1]/hook',
    'https://[fe80::1]/hook',
    'https://2130706433/hook',
    'https://0x7f000001/hook',
    'https://user:pass@hooks.slack.com/services/T0',
    'https://hooks.slack.com:8443/services/T0',
    'not-a-url',
  ];
  for (const candidate of blocked) {
    assert.equal(isSafeExternalWebhookUrl(candidate), false, `expected blocked: ${candidate}`);
  }
});
