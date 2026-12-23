import { toDayKey } from '@/lib/date';
import type { Transaction } from '@/types/transaction';

/** Đúng hình dạng SectionList cần: mỗi section phải có mảng `data`, còn lại tuỳ mình thêm. */
export type DaySection = {
  key: string;
  date: Date;
  /** Thu trừ chi trong ngày, có thể âm. */
  net: number;
  data: Transaction[];
};

export type Summary = {
  income: number;
  expense: number;
  balance: number;
};

export function summarize(transactions: Transaction[]): Summary {
  let income = 0;
  let expense = 0;

  for (const { type, amount } of transactions) {
    if (type === 'income') income += amount;
    else expense += amount;
  }

  return { income, expense, balance: income - expense };
}

/** Nhóm theo ngày, ngày mới nhất lên đầu, trong ngày thì giao dịch mới nhất lên đầu. */
export function groupByDay(transactions: Transaction[]): DaySection[] {
  // Chuỗi ISO cùng múi giờ UTC so sánh theo bảng chữ cái cũng chính là theo thời gian.
  const newestFirst = [...transactions].sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const sections = new Map<string, DaySection>();

  for (const transaction of newestFirst) {
    const date = new Date(transaction.occurredAt);
    const key = toDayKey(date);

    let section = sections.get(key);
    if (!section) {
      section = { key, date, net: 0, data: [] };
      sections.set(key, section);
    }

    section.data.push(transaction);
    section.net += transaction.type === 'income' ? transaction.amount : -transaction.amount;
  }

  return [...sections.values()];
}
