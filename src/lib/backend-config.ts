export const BACKEND_URL = (process.env.AMPLIFY_BACKEND_URL ?? '').replace(/\/+$/, '');
export const BACKEND_PUBLISHABLE_KEY = process.env.AMPLIFY_BACKEND_PUBLISHABLE_KEY ?? '';

export const isBackendConfigured = Boolean(BACKEND_URL && BACKEND_PUBLISHABLE_KEY);
