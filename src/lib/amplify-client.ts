'use client';

import { Amplify } from 'aws-amplify';
import { generateClient } from 'aws-amplify/data';
import { getUrl, remove, uploadData } from 'aws-amplify/storage';
import type { Schema } from '@amplify/data/resource';
import { amplifyOutputs, isAmplifyConfigured, isStorageConfigured } from './amplify-config';

let configured = false;

export function ensureClientAmplifyConfigured(): boolean {
  if (!isAmplifyConfigured) {
    return false;
  }
  if (!configured) {
    Amplify.configure(amplifyOutputs as unknown as Parameters<typeof Amplify.configure>[0], {
      ssr: true,
    });
    configured = true;
  }
  return true;
}

export function getPublicDataClient() {
  ensureClientAmplifyConfigured();
  return generateClient<Schema>({ authMode: 'apiKey' });
}

export function getAdminDataClient() {
  ensureClientAmplifyConfigured();
  return generateClient<Schema>({ authMode: 'userPool' });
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
  if (isS3StoragePath(path) && isStorageConfigured && ensureClientAmplifyConfigured()) {
    try {
      const { url } = await getUrl({
        path,
        options: {
          expiresIn: 3600,
        },
      });
      return url.toString();
    } catch (error) {
      console.warn('[storage] Failed to resolve presigned URL for path:', path, error);
      return '';
    }
  }
  return '';
}

export async function uploadPortfolioAsset(
  path: string,
  file: File,
  contentType?: string,
  onProgress?: (percent: number) => void
): Promise<string> {
  if (!isStorageConfigured || !ensureClientAmplifyConfigured()) {
    throw new Error('Amplify Storage (S3) is not deployed in this environment.');
  }

  const task = uploadData({
    path,
    data: file,
    options: {
      contentType: contentType || file.type || 'application/octet-stream',
      onProgress: ({ transferredBytes, totalBytes }) => {
        if (onProgress && totalBytes) {
          onProgress(Math.round((transferredBytes / totalBytes) * 100));
        }
      },
    },
  });

  const result = await task.result;
  return result.path;
}

export async function removePortfolioAsset(path: string): Promise<void> {
  if (!isStorageConfigured || !ensureClientAmplifyConfigured() || !isS3StoragePath(path)) {
    return;
  }
  await remove({ path });
}
