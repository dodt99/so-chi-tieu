import { addMonths, daysInMonth, startOfMonth, toDayKey } from '@/lib/date';
import type { CategoryId, Transaction } from '@/types/transaction';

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

/**
 * `month` có dạng "YYYY-MM", tính theo giờ của máy.
 *
 * Hàm này đi qua mọi giao dịch từng ghi, mỗi khi có gì thay đổi. Tạo một Date cho từng dòng rồi hỏi
 * nó thuộc tháng nào thì dễ đọc hơn, nhưng đo trên Hermes với 5.000 giao dịch là mất 8 ms. Đổi hai
 * đầu tháng ra chuỗi ISO một lần rồi so sánh chuỗi thì chưa tới 1 ms.
 */
export function inMonth(transactions: Transaction[], month: string): Transaction[] {
  const start = startOfMonth(month).toISOString();
  const end = startOfMonth(addMonths(month, 1)).toISOString();
  return transactions.filter(({ occurredAt }) => occurredAt >= start && occurredAt < end);
}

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

/** Tổng chi từng ngày của tháng, phần tử 0 là ngày 1. Ngày không chi vẫn có mặt với giá trị 0. */
export function expensesByDay(transactions: Transaction[], month: string): number[] {
  const totals = new Array<number>(daysInMonth(month)).fill(0);

  for (const { type, amount, occurredAt } of inMonth(transactions, month)) {
    if (type === 'expense') totals[new Date(occurredAt).getDate() - 1] += amount;
  }

  return totals;
}

export type CategoryTotal = {
  categoryId: CategoryId;
  total: number;
  /** Phần trong tổng chi, từ 0 đến 1. */
  ratio: number;
};

/** Tổng chi theo danh mục, nhiều nhất lên đầu. Danh mục không có khoản chi nào thì bỏ qua. */
export function expensesByCategory(transactions: Transaction[]): CategoryTotal[] {
  const totals = new Map<CategoryId, number>();
  let sum = 0;

  for (const { type, categoryId, amount } of transactions) {
    if (type !== 'expense') continue;
    totals.set(categoryId, (totals.get(categoryId) ?? 0) + amount);
    sum += amount;
  }

  return [...totals]
    .map(([categoryId, total]) => ({ categoryId, total, ratio: total / sum }))
    .sort((a, b) => b.total - a.total);
}
