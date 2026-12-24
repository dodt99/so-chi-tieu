import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import { createMockTransactions } from '@/data/mock-transactions';
import {
  deleteTransaction,
  insertTransaction,
  insertTransactions,
  selectTransactions,
  updateTransaction,
} from '@/db/transactions';
import type { Transaction } from '@/types/transaction';

/** Giao dịch chưa có `id`: thứ mà form tạo ra. */
export type TransactionDraft = Omit<Transaction, 'id'>;

type TransactionsStore = {
  transactions: Transaction[];
  /** Đọc từ máy lên, gọi một lần lúc mở app. */
  load: () => Promise<void>;
  add: (draft: TransactionDraft) => Promise<void>;
  addSamples: () => Promise<void>;
  update: (id: string, draft: TransactionDraft) => Promise<void>;
  remove: (id: string) => Promise<void>;
  /** Đưa giao dịch vừa xoá trở lại, giữ nguyên `id`. */
  restore: (transaction: Transaction) => Promise<void>;
};

/**
 * SQLite giữ dữ liệu thật. Store là bản sao trong bộ nhớ, để giao diện đọc ngay không phải chờ.
 *
 * Hành động nào cũng ghi xuống máy TRƯỚC, xong mới đổi bản sao. Làm ngược lại thì khi ghi hỏng
 * (hết dung lượng chẳng hạn), màn hình vẫn báo đã lưu mà mở lại app thì mất.
 */
export const useTransactions = create<TransactionsStore>()((set) => ({
  transactions: [],

  load: async () => {
    set({ transactions: await selectTransactions() });
  },

  add: async (draft) => {
    // Hermes không có sẵn crypto.randomUUID() như trình duyệt, nên cần expo-crypto.
    const transaction = { ...draft, id: randomUUID() };
    await insertTransaction(transaction);
    set((state) => ({ transactions: [...state.transactions, transaction] }));
  },

  addSamples: async () => {
    const samples = createMockTransactions(new Date());
    await insertTransactions(samples);
    set((state) => ({ transactions: [...state.transactions, ...samples] }));
  },

  update: async (id, draft) => {
    const transaction = { ...draft, id };
    await updateTransaction(transaction);
    set((state) => ({
      transactions: state.transactions.map((item) => (item.id === id ? transaction : item)),
    }));
  },

  remove: async (id) => {
    await deleteTransaction(id);
    set((state) => ({ transactions: state.transactions.filter((item) => item.id !== id) }));
  },

  restore: async (transaction) => {
    await insertTransaction(transaction);
    set((state) => ({ transactions: [...state.transactions, transaction] }));
  },
}));
