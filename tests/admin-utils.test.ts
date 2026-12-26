import test from 'node:test';
import assert from 'node:assert/strict';
import {
  countMessagesByStatus,
  filterAdminMessages,
  formatRelativeDateEs,
  getInitials,
  swapSortOrder,
} from '../src/lib/admin-utils.ts';
import type { ContactMessageData } from '../src/lib/types.ts';

const SAMPLE: ContactMessageData[] = [
  {
    id: 'm1',
    name: 'Juan Larios',
    email: 'juan@gmail.com',
    organization: 'Banco Norte',
    serviceInterest: 'Arquitectura Kafka',
    message: 'Este es un mensaje de prueba',
    locale: 'es',
    status: 'NEW',
    adminNotes: '',
    createdAt: '2026-12-25T18:00:00Z',
  },
  {
    id: 'm2',
    name: 'Pedro Hernandez',
    email: 'pedro@patito.com',
    organization: 'Patito Labs',
    serviceInterest: 'DevOps AWS',
    message: 'Necesitamos observabilidad con Grafana',
    locale: 'es',
    status: 'READ',
    adminNotes: 'Revisar lunes',
    createdAt: '2026-12-24T12:00:00Z',
  },
  {
    id: 'm3',
    name: 'Ana Sofia Perez',
    email: 'ana@empresa.gt',
    organization: '',
    serviceInterest: '',
    message: 'Consulta de consultoría',
    locale: 'en',
    status: 'REPLIED',
    adminNotes: 'Propuesta enviada',
    createdAt: '2026-12-01T10:00:00Z',
  },
];

test('formatRelativeDateEs formats minutes, hours, yesterday, days, and absolute dates', () => {
  const now = Date.parse('2026-12-25T18:10:00Z');
  assert.equal(formatRelativeDateEs('2026-12-25T18:09:40Z', now), 'Ahora');
  assert.equal(formatRelativeDateEs('2026-12-25T18:00:00Z', now), 'Hace 10 min');
  assert.equal(formatRelativeDateEs('2026-12-25T15:10:00Z', now), 'Hace 3 h');
  assert.equal(formatRelativeDateEs('2026-12-24T12:00:00Z', now), 'Ayer');
  assert.equal(formatRelativeDateEs('2026-12-21T12:00:00Z', now), 'Hace 4 días');
  assert.equal(formatRelativeDateEs('2026-12-01T10:00:00Z', now), '01 dic 2026');
  assert.equal(formatRelativeDateEs('invalid-date', now), '');
  assert.equal(formatRelativeDateEs(undefined, now), '');
});

test('filterAdminMessages filters by status and case-insensitive search query', () => {
  assert.equal(filterAdminMessages(SAMPLE, 'ALL', '').length, 3);
  assert.equal(filterAdminMessages(SAMPLE, 'NEW', '').length, 1);
  assert.equal(filterAdminMessages(SAMPLE, 'ALL', 'grafana')[0]?.id, 'm2');
  assert.equal(filterAdminMessages(SAMPLE, 'ALL', 'BANCO NORTE')[0]?.id, 'm1');
  assert.equal(filterAdminMessages(SAMPLE, 'READ', 'juan').length, 0);
  assert.equal(filterAdminMessages(SAMPLE, 'REPLIED', 'propuesta')[0]?.id, 'm3');
});

test('countMessagesByStatus computes totals for every status', () => {
  assert.deepEqual(countMessagesByStatus(SAMPLE), {
    ALL: 3,
    NEW: 1,
    READ: 1,
    REPLIED: 1,
    ARCHIVED: 0,
  });
});

test('getInitials returns up to two uppercase initials safely', () => {
  assert.equal(getInitials('Juan Larios'), 'JL');
  assert.equal(getInitials('Ana Sofia Perez'), 'AP');
  assert.equal(getInitials('Santiago'), 'SA');
  assert.equal(getInitials('   '), '?');
});

test('swapSortOrder swaps adjacent items, normalizes sortOrder, and guards boundaries', () => {
  const items = [
    { id: 'a', sortOrder: 10 },
    { id: 'b', sortOrder: 20 },
    { id: 'c', sortOrder: 30 },
  ];

  assert.equal(swapSortOrder(items, 0, 'up'), null);
  assert.equal(swapSortOrder(items, 2, 'down'), null);
  assert.equal(swapSortOrder(items, -1, 'down'), null);

  const moveDown = swapSortOrder(items, 0, 'down');
  assert.ok(moveDown);
  assert.deepEqual(
    moveDown.next.map((x) => [x.id, x.sortOrder]),
    [
      ['b', 1],
      ['a', 2],
      ['c', 3],
    ]
  );
  assert.deepEqual(
    moveDown.swapped.map((x) => x.id),
    ['b', 'a']
  );

  const moveUp = swapSortOrder(items, 2, 'up');
  assert.ok(moveUp);
  assert.deepEqual(
    moveUp.next.map((x) => [x.id, x.sortOrder]),
    [
      ['a', 1],
      ['c', 2],
      ['b', 3],
    ]
  );
});
