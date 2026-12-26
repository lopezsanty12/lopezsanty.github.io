'use server';

import { revalidatePath } from 'next/cache';
import { headers } from 'next/headers';
import { isBackendConfigured } from '@/lib/backend-config';
import {
  getServerBackendClient,
  verifyAdminCookieHeader,
  verifyAdminToken,
} from '@/lib/backend-server';
import { notifyNewContactLead } from '@/lib/notifications';
import { createSlidingWindowLimiter, stripControlChars } from '@/lib/security';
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
  errorCode?:
    'INVALID_NAME' | 'INVALID_EMAIL' | 'INVALID_MESSAGE' | 'RATE_LIMITED' | 'SERVER_ERROR';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const contactRateLimiter = createSlidingWindowLimiter({
  maxRequests: 5,
  windowMs: 10 * 60 * 1000,
  maxKeys: 1000,
});

function extractClientIp(headerList: Headers): string {
  const forwarded = headerList.get('x-forwarded-for');
  if (forwarded) {
    const first = forwarded.split(',')[0]?.trim();
    if (first) return first;
  }
  const realIp = headerList.get('x-real-ip')?.trim();
  return realIp || 'unknown';
}

export async function submitContactMessageAction(
  input: ContactSubmissionInput
): Promise<ContactSubmissionResult> {
  // Quietly succeed for bots filling the hidden honeypot field.
  if (input.website && input.website.trim().length > 0) {
    return { ok: true, mode: isBackendConfigured ? 'live' : 'preview' };
  }

  const headerList = await headers();
  const clientIp = extractClientIp(headerList);
  const limit = contactRateLimiter.check(clientIp);
  if (!limit.allowed) {
    return { ok: false, errorCode: 'RATE_LIMITED' };
  }

  const name = stripControlChars(input.name ?? '', false).trim();
  const email = stripControlChars(input.email ?? '', false).trim();
  const organization = stripControlChars(input.organization ?? '', false)
    .trim()
    .slice(0, 120);
  const serviceInterest = stripControlChars(input.serviceInterest ?? '', false)
    .trim()
    .slice(0, 120);
  const message = stripControlChars(input.message ?? '', true).trim();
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

  if (!isBackendConfigured) {
    return { ok: true, mode: 'preview' };
  }

  const client = getServerBackendClient();
  if (!client) {
    return { ok: false, errorCode: 'SERVER_ERROR' };
  }

  try {
    // Do NOT chain .select() after insert: anon has INSERT-only grant on contact_messages.
    const { error } = await client.from('contact_messages').insert({
      name,
      email,
      organization,
      service_interest: serviceInterest,
      message,
      locale,
      status: 'NEW',
    });

    if (error) {
      console.error('[actions] PostgREST insert contact_messages error:', error);
      return { ok: false, errorCode: 'SERVER_ERROR' };
    }

    await notifyNewContactLead({
      name,
      email,
      organization,
      serviceInterest,
      locale,
      message,
    });

    return { ok: true, mode: 'live' };
  } catch (error) {
    console.error('[actions] Failed to persist contact_messages row:', error);
    return { ok: false, errorCode: 'SERVER_ERROR' };
  }
}

export async function revalidatePortfolioAction(accessToken?: string): Promise<{ ok: boolean }> {
  if (isBackendConfigured) {
    let authorized = false;
    if (accessToken && accessToken.trim()) {
      authorized = await verifyAdminToken(accessToken);
    }
    if (!authorized) {
      const headerList = await headers();
      const cookieHeader = headerList.get('cookie') ?? '';
      authorized = await verifyAdminCookieHeader(cookieHeader);
    }
    if (!authorized) {
      return { ok: false };
    }
  }

  revalidatePath('/');
  revalidatePath('/projects', 'layout');
  revalidatePath('/sitemap.xml');
  return { ok: true };
}
