import { spawn } from 'node:child_process';
import assert from 'node:assert/strict';
import path from 'node:path';

const PORT = 3100;
const BASE_URL = `http://127.0.0.1:${PORT}`;
const START_TIMEOUT_MS = 25_000;
const NEXT_BIN = path.resolve(process.cwd(), 'node_modules', 'next', 'dist', 'bin', 'next');

async function waitForServer(url, timeoutMs) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(url, { redirect: 'manual' });
      if (res.status >= 200 && res.status < 500) {
        return;
      }
    } catch {
      // Server not ready yet.
    }
    await new Promise((resolve) => setTimeout(resolve, 250));
  }
  throw new Error(`Timed out waiting for Next.js production server at ${url}`);
}

function killProcessGroup(child, signal) {
  if (!child || !child.pid) return;
  try {
    process.kill(-child.pid, signal);
  } catch {
    try {
      child.kill(signal);
    } catch {
      // Process already exited.
    }
  }
}

async function stopServer(child) {
  if (!child) return;
  killProcessGroup(child, 'SIGTERM');

  await new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      resolve();
    };
    const timer = setTimeout(() => {
      killProcessGroup(child, 'SIGKILL');
      finish();
    }, 2000);
    child.once('exit', () => {
      clearTimeout(timer);
      finish();
    });
    if (child.exitCode !== null) {
      clearTimeout(timer);
      finish();
    }
  });

  child.stdout?.destroy();
  child.stderr?.destroy();
  child.unref();
}

function assertOwaspHeaders(headers, routeLabel) {
  const required = [
    ['content-security-policy', (v) => v && v.includes("default-src 'self'")],
    ['strict-transport-security', (v) => v && v.includes('max-age=63072000')],
    ['x-frame-options', (v) => v === 'DENY'],
    ['x-content-type-options', (v) => v === 'nosniff'],
    ['referrer-policy', (v) => v === 'strict-origin-when-cross-origin'],
    ['permissions-policy', (v) => v && v.includes('camera=()')],
    ['cross-origin-opener-policy', (v) => v === 'same-origin'],
  ];

  for (const [name, check] of required) {
    const value = headers.get(name);
    assert.ok(check(value), `[${routeLabel}] Missing or invalid header ${name}: ${value}`);
  }

  assert.equal(
    headers.get('x-powered-by'),
    null,
    `[${routeLabel}] Expected X-Powered-By header to be stripped`
  );
}

async function main() {
  // Spawn Next.js binary directly inside its own process group (no npx wrapper)
  // so shutdown always reaps the server cleanly without orphaned open pipes.
  const server = spawn(
    process.execPath,
    [NEXT_BIN, 'start', '-H', '127.0.0.1', '-p', String(PORT)],
    {
      detached: true,
      env: { ...process.env, NODE_ENV: 'production', NEXT_TELEMETRY_DISABLED: '1' },
      stdio: ['ignore', 'pipe', 'pipe'],
    }
  );

  let serverLogs = '';
  server.stdout?.on('data', (chunk) => {
    serverLogs += chunk.toString();
  });
  server.stderr?.on('data', (chunk) => {
    serverLogs += chunk.toString();
  });

  let exitCode = 0;
  try {
    await waitForServer(`${BASE_URL}/`, START_TIMEOUT_MS);

    const results = [];
    async function runCheck(label, fn) {
      await fn();
      results.push(label);
      console.log(`PASS: ${label}`);
    }

    await runCheck(
      '1. GET / returns 200 with all 7 OWASP headers, no X-Powered-By, and no /admin link',
      async () => {
        const res = await fetch(`${BASE_URL}/`);
        assert.equal(res.status, 200);
        assertOwaspHeaders(res.headers, 'GET /');
        const html = await res.text();
        assert.ok(!html.includes('href="/admin"'), 'Public home HTML must not link to /admin');
      }
    );

    await runCheck(
      '2. GET /admin returns 200 with OWASP headers, no-store, noindex, and no internal leakage',
      async () => {
        const res = await fetch(`${BASE_URL}/admin`);
        assert.equal(res.status, 200);
        assertOwaspHeaders(res.headers, 'GET /admin');
        const cc = res.headers.get('cache-control') ?? '';
        assert.ok(cc.includes('no-store'), `Expected no-store Cache-Control, got: ${cc}`);
        const robots = res.headers.get('x-robots-tag') ?? '';
        assert.ok(robots.includes('noindex'), `Expected noindex X-Robots-Tag, got: ${robots}`);
        const html = await res.text();
        assert.ok(
          html.includes('Servicio temporalmente no disponible'),
          'Expected neutral production fallback on /admin'
        );
        const forbidden = [
          'AMPLIFY AUTH',
          'AMPLIFY_BACKEND_URL',
          'aws amplifygen3',
          'redesign/amplify-nextjs',
          'enter-admin-preview-btn',
          'placeholder="slopez@lopezsanty.com"',
        ];
        for (const token of forbidden) {
          assert.ok(!html.includes(token), `Production /admin leaked forbidden text: ${token}`);
        }
      }
    );

    await runCheck('3. GET /robots.txt disallows /admin and /api', async () => {
      const res = await fetch(`${BASE_URL}/robots.txt`);
      assert.equal(res.status, 200);
      const body = await res.text();
      assert.ok(body.includes('/admin'), `robots.txt missing /admin: ${body}`);
      assert.ok(body.includes('/api'), `robots.txt missing /api: ${body}`);
    });

    await runCheck('4. POST /api/qr returns 404 (open endpoint removed)', async () => {
      const res = await fetch(`${BASE_URL}/api/qr`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ uri: 'otpauth://totp/test' }),
      });
      assert.equal(res.status, 404);
    });

    await runCheck(
      '5. POST /api/storage/upload unauthenticated returns 401 + no-store',
      async () => {
        const res = await fetch(`${BASE_URL}/api/storage/upload`, { method: 'POST' });
        assert.equal(res.status, 401);
        assert.ok((res.headers.get('cache-control') ?? '').includes('no-store'));
      }
    );

    await runCheck(
      '6. DELETE /api/storage/delete unauthenticated returns 401 + no-store',
      async () => {
        const res = await fetch(`${BASE_URL}/api/storage/delete?path=public/cv/test.pdf`, {
          method: 'DELETE',
        });
        assert.equal(res.status, 401);
        assert.ok((res.headers.get('cache-control') ?? '').includes('no-store'));
      }
    );

    await runCheck(
      '7. GET /api/storage/url blocks path traversal (../../etc/passwd -> 400)',
      async () => {
        const res = await fetch(`${BASE_URL}/api/storage/url?path=../../etc/passwd`);
        assert.equal(res.status, 400);
      }
    );

    await runCheck('8. GET /api/storage/url blocks SVG upload/read (xss.svg -> 400)', async () => {
      const res = await fetch(`${BASE_URL}/api/storage/url?path=public/media/xss.svg`);
      assert.equal(res.status, 400);
    });

    await runCheck(
      '9. GET /api/storage/url blocks HTML upload/read (evil.html -> 400)',
      async () => {
        const res = await fetch(`${BASE_URL}/api/storage/url?path=public/media/evil.html`);
        assert.equal(res.status, 400);
      }
    );

    await runCheck('10. GET /_next/image open proxy is disabled (400 or 404)', async () => {
      const res = await fetch(`${BASE_URL}/_next/image?url=https://example.com/a.jpg&w=64&q=75`);
      assert.ok(
        res.status === 400 || res.status === 404,
        `Expected 400 or 404 from disabled image optimizer, got ${res.status}`
      );
    });

    await runCheck(
      '11. GET /.well-known/security.txt returns RFC 9116 disclosure file',
      async () => {
        const res = await fetch(`${BASE_URL}/.well-known/security.txt`);
        assert.equal(res.status, 200);
        assertOwaspHeaders(res.headers, 'GET /.well-known/security.txt');
        const body = await res.text();
        assert.ok(body.includes('Contact: mailto:slopez@lopezsanty.com'));
        assert.ok(body.includes('Expires:'));
      }
    );

    await runCheck('12. GET /assets/og-brand-card.png serves valid PNG magic bytes', async () => {
      const res = await fetch(`${BASE_URL}/assets/og-brand-card.png`);
      assert.equal(res.status, 200);
      assert.ok((res.headers.get('content-type') ?? '').includes('image/png'));
      const bytes = new Uint8Array(await res.arrayBuffer());
      assert.ok(bytes.length > 10_000, `Expected non-trivial PNG size, got ${bytes.length}`);
      assert.equal(bytes[0], 0x89);
      assert.equal(bytes[1], 0x50);
      assert.equal(bytes[2], 0x4e);
      assert.equal(bytes[3], 0x47);
    });

    await runCheck(
      '13. GET /sitemap.xml lists home plus all published /projects/[slug] pages',
      async () => {
        const res = await fetch(`${BASE_URL}/sitemap.xml`);
        assert.equal(res.status, 200);
        const xml = await res.text();
        assert.ok(xml.includes('https://lopezsanty.com'));
        assert.ok(xml.includes('/projects/rsh-data-streaming-platform'));
        const locCount = (xml.match(/<loc>/g) ?? []).length;
        assert.ok(locCount >= 5, `Expected at least 5 sitemap URLs, got ${locCount}`);
      }
    );

    await runCheck(
      '14. GET /projects/rsh-data-streaming-platform returns 200 with CreativeWork JSON-LD & OWASP headers',
      async () => {
        const res = await fetch(`${BASE_URL}/projects/rsh-data-streaming-platform`);
        assert.equal(res.status, 200);
        assertOwaspHeaders(res.headers, 'GET /projects/rsh-data-streaming-platform');
        const html = await res.text();
        assert.ok(html.includes('application/ld+json'));
        assert.ok(html.includes('CreativeWork'));
        assert.ok(html.includes('og:title'));
      }
    );

    await runCheck('15. GET /projects/slug-que-no-existe-404 returns 404', async () => {
      const res = await fetch(`${BASE_URL}/projects/slug-que-no-existe-404`);
      assert.equal(res.status, 404);
    });

    console.log(`\nALL ${results.length}/15 HTTP SECURITY & SEO ASSERTIONS PASSED`);
  } catch (err) {
    exitCode = 1;
    console.error('\nHTTP SECURITY VERIFICATION FAILED:\n', err);
    if (serverLogs) {
      console.error('\n--- Server logs ---\n', serverLogs.slice(-2000));
    }
  } finally {
    await stopServer(server);
    process.exit(exitCode);
  }
}

main();
