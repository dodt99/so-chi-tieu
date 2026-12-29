import { addMonths, daysInMonth, formatDayLabel } from '@/lib/date';
import { expensesByCategory, groupByDay, inMonth, summarize } from '@/lib/transactions';
import type { Transaction } from '@/types/transaction';

/** Chỉ ghi những gì test đang quan tâm. Viết giờ kèm +07:00 cho dễ đọc, app thì luôn lưu theo UTC. */
function at(time: string, patch: Partial<Transaction> = {}): Transaction {
  return {
    id: time,
    type: 'expense',
    amount: 10_000,
    categoryId: 'food',
    note: '',
    occurredAt: new Date(`${time}+07:00`).toISOString(),
    receipt: null,
    ...patch,
  };
}

const ids = (transactions: Transaction[]) => transactions.map(({ id }) => id);

test('tháng tính theo giờ của máy, không phải giờ UTC', () => {
  const transactions = [
    at('2026-11-30T23:59:59'),
    at('2026-12-01T00:00:00'), // UTC vẫn đang là 30/11
    at('2026-12-31T23:59:59'),
    at('2027-01-01T00:00:00'), // UTC vẫn đang là 31/12
  ];

  expect(ids(inMonth(transactions, '2026-12'))).toEqual([
    '2026-12-01T00:00:00',
    '2026-12-31T23:59:59',
  ]);
});

test('lùi và tiến tháng qua ranh giới năm', () => {
  expect(addMonths('2027-01', -1)).toBe('2026-12');
  expect(addMonths('2026-12', 2)).toBe('2027-02');
  expect(daysInMonth('2028-02')).toBe(29);
});

test('nhóm theo ngày, mới nhất lên đầu, tổng của ngày là thu trừ chi', () => {
  const sections = groupByDay([
    at('2026-12-22T06:00:00'),
    at('2026-12-23T06:00:00', { amount: 30_000 }), // UTC vẫn đang là ngày 22
    at('2026-12-23T20:00:00', { type: 'income', amount: 100_000 }),
  ]);

  expect(sections.map(({ key, net, data }) => [key, net, ids(data)])).toEqual([
    ['2026-12-23', 70_000, ['2026-12-23T20:00:00', '2026-12-23T06:00:00']],
    ['2026-12-22', -10_000, ['2026-12-22T06:00:00']],
  ]);
});

test('tổng hợp thu chi và theo danh mục', () => {
  const transactions = [
    at('2026-12-01T08:00:00', { amount: 30_000 }),
    at('2026-12-02T08:00:00', { amount: 90_000, categoryId: 'bills' }),
    at('2026-12-03T08:00:00', { type: 'income', amount: 500_000, categoryId: 'salary' }),
  ];

  expect(summarize(transactions)).toEqual({ income: 500_000, expense: 120_000, balance: 380_000 });
  expect(expensesByCategory(transactions)).toEqual([
    { categoryId: 'bills', total: 90_000, ratio: 0.75 },
    { categoryId: 'food', total: 30_000, ratio: 0.25 },
  ]);
});

test('tên của ngày', () => {
  const now = new Date('2026-12-23T00:30:00+07:00');
  expect(formatDayLabel(new Date('2026-12-23T23:00:00+07:00'), now)).toBe('Hôm nay');
  expect(formatDayLabel(new Date('2026-12-22T23:00:00+07:00'), now)).toBe('Hôm qua');
  expect(formatDayLabel(new Date('2026-12-20T23:00:00+07:00'), now)).toBe('Chủ nhật, 20/12');
});
