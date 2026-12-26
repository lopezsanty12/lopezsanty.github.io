import { isSafeExternalWebhookUrl, stripControlChars } from './security';

export interface LeadNotificationPayload {
  name: string;
  email: string;
  organization: string;
  serviceInterest: string;
  locale: string;
  message: string;
}

function getTelegramConfig(): { botToken: string; chatId: string } | null {
  const botToken = (process.env.NOTIFY_TELEGRAM_BOT_TOKEN ?? '').trim();
  const chatId = (process.env.NOTIFY_TELEGRAM_CHAT_ID ?? '').trim();
  if (!botToken || !chatId) return null;
  return { botToken, chatId };
}

function getSafeWebhookUrl(): string | null {
  const raw = (process.env.NOTIFY_WEBHOOK_URL ?? '').trim();
  if (!raw || !isSafeExternalWebhookUrl(raw)) return null;
  return raw;
}

/**
 * Returns true when at least one optional outbound lead-notification channel
 * (Telegram Bot or SSRF-validated HTTPS webhook) is configured via env vars.
 */
export function isLeadNotificationConfigured(): boolean {
  return Boolean(getTelegramConfig() || getSafeWebhookUrl());
}

/**
 * Sends best-effort instant notifications for newly submitted contact leads.
 * Never throws or logs secret credentials, and times out quickly (3s) so the
 * visitor's form submission is never blocked.
 */
export async function notifyNewContactLead(lead: LeadNotificationPayload): Promise<void> {
  const telegram = getTelegramConfig();
  const webhookUrl = getSafeWebhookUrl();
  if (!telegram && !webhookUrl) {
    return;
  }

  const safeName = stripControlChars(lead.name, false).slice(0, 120);
  const safeEmail = stripControlChars(lead.email, false).slice(0, 180);
  const safeOrg = stripControlChars(lead.organization, false).slice(0, 120);
  const safeService = stripControlChars(lead.serviceInterest, false).slice(0, 120);
  const safeLocale = lead.locale === 'en' ? 'EN' : 'ES';
  const preview = stripControlChars(lead.message, true).slice(0, 280);

  const lines = [
    'Nuevo mensaje en lopezsanty.com',
    `Nombre: ${safeName}`,
    `Correo: ${safeEmail}`,
    safeOrg ? `Organización: ${safeOrg}` : '',
    safeService ? `Interés: ${safeService}` : '',
    `Idioma: ${safeLocale}`,
    '',
    preview,
    '',
    'Panel: https://lopezsanty.com/admin',
  ].filter((line, idx, arr) => line !== '' || arr[idx - 1] !== '');

  const plainText = lines.join('\n');
  const tasks: Array<Promise<unknown>> = [];

  if (telegram) {
    const url = `https://api.telegram.org/bot${encodeURIComponent(telegram.botToken)}/sendMessage`;
    tasks.push(
      fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          chat_id: telegram.chatId,
          text: plainText,
          disable_web_page_preview: true,
        }),
        signal: AbortSignal.timeout(3000),
      }).catch(() => {
        console.warn('[notifications] Telegram lead alert failed.');
      })
    );
  }

  if (webhookUrl) {
    tasks.push(
      fetch(webhookUrl, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          event: 'contact_message.created',
          source: 'lopezsanty.com',
          text: plainText,
          lead: {
            name: safeName,
            email: safeEmail,
            organization: safeOrg,
            serviceInterest: safeService,
            locale: safeLocale,
            preview,
          },
        }),
        signal: AbortSignal.timeout(3000),
      }).catch(() => {
        console.warn('[notifications] Webhook lead alert failed.');
      })
    );
  }

  await Promise.allSettled(tasks);
}
