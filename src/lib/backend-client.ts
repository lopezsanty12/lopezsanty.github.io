'use client';

import { createClient } from '@aws-amplifygen3/backend-client-js';
import { BACKEND_PUBLISHABLE_KEY, BACKEND_URL } from './backend-config';

const ADMIN_SESSION_HINT_KEY = 'portfolio-admin-session-hint';

let browserClient: ReturnType<typeof createClient> | null = null;

export function hasAdminSessionHint(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(ADMIN_SESSION_HINT_KEY) === '1';
  } catch {
    return false;
  }
}

export function setAdminSessionHint(active: boolean): void {
  if (typeof window === 'undefined') return;
  try {
    if (active) {
      window.localStorage.setItem(ADMIN_SESSION_HINT_KEY, '1');
    } else {
      window.localStorage.removeItem(ADMIN_SESSION_HINT_KEY);
    }
  } catch {
    // Ignore storage quota or privacy mode errors.
  }
}

export function getBackendClient() {
  if (!BACKEND_URL || !BACKEND_PUBLISHABLE_KEY) {
    throw new Error('AWS Amplify Gen 3 backend is not configured in this environment.');
  }
  if (!browserClient) {
    browserClient = createClient(BACKEND_URL, BACKEND_PUBLISHABLE_KEY);
  }
  return browserClient;
}

export function isS3StoragePath(path: string | null | undefined): boolean {
  if (!path) return false;
  return path.startsWith('public/media/') || path.startsWith('public/cv/');
}

export async function resolveAssetUrl(path: string | null | undefined): Promise<string> {
  if (!path) return '';
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('/')) {
    return path;
  }
  if (!isS3StoragePath(path)) {
    return '';
  }

  try {
    const response = await fetch(`/api/storage/url?path=${encodeURIComponent(path)}`, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!response.ok) {
      return '';
    }
    const data = (await response.json()) as { url?: string };
    return data.url ?? '';
  } catch (error) {
    console.warn('[storage] Failed to resolve presigned URL for path:', path, error);
    return '';
  }
}

async function getAuthHeaders(): Promise<Record<string, string>> {
  try {
    const { data } = await getBackendClient().auth.getSession();
    const token = data.session?.access_token;
    if (token) {
      return { Authorization: `Bearer ${token}` };
    }
  } catch {
    // Fall back to cookie credentials if session lookup fails.
  }
  return {};
}

export async function uploadPortfolioAsset(
  path: string,
  file: File,
  contentType?: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  onProgress?.(20);

  const formData = new FormData();
  formData.append('path', path);
  formData.append('file', file);
  if (contentType) {
    formData.append('contentType', contentType);
  }

  onProgress?.(45);

  const response = await fetch('/api/storage/upload', {
    method: 'POST',
    credentials: 'include',
    headers: await getAuthHeaders(),
    body: formData,
  });

  if (!response.ok) {
    let message = 'No se pudo subir el archivo a Amazon S3.';
    try {
      const payload = (await response.json()) as { error?: string };
      if (payload?.error) message = payload.error;
    } catch {
      // Keep default error message
    }
    throw new Error(message);
  }

  onProgress?.(100);
  const data = (await response.json()) as { path: string };
  return data.path;
}

export async function removePortfolioAsset(path: string): Promise<void> {
  if (!isS3StoragePath(path)) {
    return;
  }
  const response = await fetch(`/api/storage/delete?path=${encodeURIComponent(path)}`, {
    method: 'DELETE',
    credentials: 'include',
    headers: await getAuthHeaders(),
  });
  if (!response.ok) {
    throw new Error('No se pudo eliminar el archivo de Amazon S3.');
  }
}
