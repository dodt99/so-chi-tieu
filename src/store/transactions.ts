import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import { MOCK_TRANSACTIONS } from '@/data/mock-transactions';
import type { Transaction } from '@/types/transaction';

/** Giao dịch chưa có `id`: thứ mà form tạo ra. */
export type TransactionDraft = Omit<Transaction, 'id'>;

type TransactionsStore = {
  transactions: Transaction[];
  add: (draft: TransactionDraft) => void;
  update: (id: string, draft: TransactionDraft) => void;
};

/**
 * Zustand chạy trên RN y hệt trên web, vì nó chỉ là JavaScript, không đụng tới DOM.
 *
 * Dữ liệu nằm trong bộ nhớ: tắt hẳn app là mất. Trên web bạn còn localStorage, RN không có.
 * Phần 4 sẽ cất vào SQLite.
 */
export const useTransactions = create<TransactionsStore>()((set) => ({
  transactions: MOCK_TRANSACTIONS,

  add: (draft) =>
    set((state) => ({
      // Hermes không có sẵn crypto.randomUUID() như trình duyệt, nên cần expo-crypto.
      transactions: [...state.transactions, { ...draft, id: randomUUID() }],
    })),

  update: (id, draft) =>
    set((state) => ({
      transactions: state.transactions.map((item) => (item.id === id ? { ...draft, id } : item)),
    })),
}));
