'use server';

import { revalidatePath } from 'next/cache';
import { getCookieBasedServerClient } from '@/lib/amplify-server';
import { isAmplifyConfigured } from '@/lib/amplify-config';
import type { Locale } from '@/lib/types';

export interface ContactSubmissionInput {
  name: string;
  email: string;
  organization?: string;
  serviceInterest?: string;
  message: string;
  locale: Locale;
  website?: string; // Honeypot field for automated bots
}

export interface ContactSubmissionResult {
  ok: boolean;
  mode?: 'live' | 'preview';
  errorCode?: 'INVALID_NAME' | 'INVALID_EMAIL' | 'INVALID_MESSAGE' | 'SERVER_ERROR';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export async function submitContactMessageAction(
  input: ContactSubmissionInput
): Promise<ContactSubmissionResult> {
  // Quietly succeed for bots filling the hidden honeypot field.
  if (input.website && input.website.trim().length > 0) {
    return { ok: true, mode: isAmplifyConfigured ? 'live' : 'preview' };
  }

  const name = (input.name ?? '').trim();
  const email = (input.email ?? '').trim();
  const organization = (input.organization ?? '').trim();
  const serviceInterest = (input.serviceInterest ?? '').trim();
  const message = (input.message ?? '').trim();
  const locale: Locale = input.locale === 'en' ? 'en' : 'es';

  if (name.length < 2 || name.length > 120) {
    return { ok: false, errorCode: 'INVALID_NAME' };
  }
  if (!EMAIL_PATTERN.test(email) || email.length > 180) {
    return { ok: false, errorCode: 'INVALID_EMAIL' };
  }
  if (message.length < 15 || message.length > 3000) {
    return { ok: false, errorCode: 'INVALID_MESSAGE' };
  }

  if (!isAmplifyConfigured) {
    return { ok: true, mode: 'preview' };
  }

  const client = getCookieBasedServerClient();
  if (!client) {
    return { ok: false, errorCode: 'SERVER_ERROR' };
  }

  try {
    const { errors } = await client.models.ContactMessage.create(
      {
        name,
        email,
        organization: organization || undefined,
        serviceInterest: serviceInterest || undefined,
        message,
        locale,
        status: 'NEW',
      },
      { authMode: 'apiKey' }
    );

    if (errors && errors.length > 0) {
      console.error('[actions] AppSync create ContactMessage errors:', errors);
      return { ok: false, errorCode: 'SERVER_ERROR' };
    }

    return { ok: true, mode: 'live' };
  } catch (error) {
    console.error('[actions] Failed to persist ContactMessage:', error);
    return { ok: false, errorCode: 'SERVER_ERROR' };
  }
}

export async function revalidatePortfolioAction(): Promise<void> {
  revalidatePath('/');
}
