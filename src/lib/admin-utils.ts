import type { ContactMessageData, MessageStatus } from './types';

/**
 * Formats an ISO timestamp into concise Spanish relative time labels.
 */
export function formatRelativeDateEs(isoDate?: string, nowMs = Date.now()): string {
  if (!isoDate) return '';
  const parsedMs = Date.parse(isoDate);
  if (Number.isNaN(parsedMs)) return '';

  const diffMs = Math.max(0, nowMs - parsedMs);
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'Ahora';
  if (diffMin < 60) return `Hace ${diffMin} min`;

  const diffHours = Math.floor(diffMin / 60);
  if (diffHours < 24) return `Hace ${diffHours} h`;

  const diffDays = Math.floor(diffHours / 24);
  if (diffDays === 1) return 'Ayer';
  if (diffDays < 7) return `Hace ${diffDays} días`;

  const date = new Date(parsedMs);
  const day = String(date.getUTCDate()).padStart(2, '0');
  const monthNames = [
    'ene',
    'feb',
    'mar',
    'abr',
    'may',
    'jun',
    'jul',
    'ago',
    'sep',
    'oct',
    'nov',
    'dic',
  ];
  const month = monthNames[date.getUTCMonth()] ?? '';
  const year = date.getUTCFullYear();
  return `${day} ${month} ${year}`;
}

/**
 * Filters admin contact messages by workflow status and free-text query.
 */
export function filterAdminMessages(
  messages: ContactMessageData[],
  filter: 'ALL' | MessageStatus,
  query: string
): ContactMessageData[] {
  const normalizedQuery = query.trim().toLowerCase();
  return messages.filter((item) => {
    if (filter !== 'ALL' && item.status !== filter) {
      return false;
    }
    if (!normalizedQuery) {
      return true;
    }
    const haystack = [
      item.name,
      item.email,
      item.organization,
      item.serviceInterest,
      item.message,
      item.adminNotes,
    ]
      .join(' ')
      .toLowerCase();
    return haystack.includes(normalizedQuery);
  });
}

/**
 * Computes live badge counts per contact message status.
 */
export function countMessagesByStatus(
  messages: ContactMessageData[]
): Record<'ALL' | MessageStatus, number> {
  const counts: Record<'ALL' | MessageStatus, number> = {
    ALL: messages.length,
    NEW: 0,
    READ: 0,
    REPLIED: 0,
    ARCHIVED: 0,
  };
  for (const item of messages) {
    counts[item.status] = (counts[item.status] ?? 0) + 1;
  }
  return counts;
}

/**
 * Extracts up to 2 uppercase initials from a sender name for compact mobile avatars.
 */
export function getInitials(name: string): string {
  const cleaned = (name ?? '').trim();
  if (!cleaned) return '?';
  const parts = cleaned.split(/\s+/).filter(Boolean);
  if (parts.length === 1) {
    return parts[0].slice(0, 2).toUpperCase();
  }
  return `${parts[0][0] ?? ''}${parts[parts.length - 1][0] ?? ''}`.toUpperCase();
}

/**
 * Swaps an item with its neighbor and returns a new list with normalized sequential sortOrder (1..N).
 * Returns null if the move is out of bounds.
 */
export function swapSortOrder<T extends { sortOrder: number }>(
  items: T[],
  index: number,
  direction: 'up' | 'down'
): { next: T[]; swapped: [T, T] } | null {
  const targetIndex = direction === 'up' ? index - 1 : index + 1;
  if (index < 0 || index >= items.length || targetIndex < 0 || targetIndex >= items.length) {
    return null;
  }

  const reordered = items.slice();
  const moved = reordered[index];
  reordered[index] = reordered[targetIndex];
  reordered[targetIndex] = moved;

  const next = reordered.map((item, idx) => ({
    ...item,
    sortOrder: idx + 1,
  }));

  return {
    next,
    swapped: [next[index], next[targetIndex]],
  };
}
