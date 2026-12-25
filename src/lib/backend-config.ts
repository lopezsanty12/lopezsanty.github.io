// Server-side: read from private env vars (not exposed to browser bundle).
// Client-side: read from NEXT_PUBLIC_ vars (safe to expose — publishable key only).
export const BACKEND_URL = (
  process.env.AMPLIFY_BACKEND_URL ??
  process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_URL ??
  ''
).replace(/\/+$/, '');

export const BACKEND_PUBLISHABLE_KEY =
  process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ??
  process.env.NEXT_PUBLIC_AMPLIFY_BACKEND_PUBLISHABLE_KEY ??
  '';

export const isBackendConfigured = Boolean(BACKEND_URL && BACKEND_PUBLISHABLE_KEY);

// Warn once at startup (server-side only) when env vars are partially set.
if (typeof window === 'undefined') {
  const hasUrl = Boolean(BACKEND_URL);
  const hasKey = Boolean(BACKEND_PUBLISHABLE_KEY);

  if (hasUrl && !hasKey) {
    console.warn(
      '[backend-config] AMPLIFY_BACKEND_URL is set but AMPLIFY_BACKEND_PUBLISHABLE_KEY is missing. ' +
        'The site will fall back to seed data until both variables are configured.'
    );
  } else if (!hasUrl && hasKey) {
    console.warn(
      '[backend-config] AMPLIFY_BACKEND_PUBLISHABLE_KEY is set but AMPLIFY_BACKEND_URL is missing. ' +
        'The site will fall back to seed data until both variables are configured.'
    );
  }
}
