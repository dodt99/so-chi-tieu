import { randomUUID } from 'expo-crypto';
import { create } from 'zustand';

import { createMockTransactions } from '@/data/mock-transactions';
import { inOrder } from '@/db/database';
import { applySyncResponse, changeOwner, countPending } from '@/db/sync';
import { deleteTransaction, saveTransactions, selectTransactions } from '@/db/transactions';
import type { SyncedTransaction, SyncResponse, User } from '@/types/api';
import type { Transaction } from '@/types/transaction';

/** Giao dịch chưa có `id`: thứ mà form tạo ra. */
export type TransactionDraft = Omit<Transaction, 'id'>;

type TransactionsStore = {
  transactions: Transaction[];
  /** Số thay đổi đang chờ gửi lên server. */
  pending: number;
  /** Đọc từ máy lên, gọi một lần lúc mở app. */
  load: () => Promise<void>;
  add: (draft: TransactionDraft) => Promise<void>;
  addSamples: () => Promise<void>;
  update: (id: string, draft: TransactionDraft) => Promise<void>;
  remove: (id: string) => Promise<void>;
  /** Đưa giao dịch vừa xoá trở lại, giữ nguyên `id`. */
  restore: (transaction: Transaction) => Promise<void>;
  /** Gắn sổ với một tài khoản. Xem src/db/sync.ts. */
  changeOwner: (user: User, ledger: 'keep' | 'replace') => Promise<void>;
  /** Ghi kết quả một lượt đồng bộ. */
  applySync: (userId: string, sent: SyncedTransaction[], response: SyncResponse) => Promise<void>;
};

/**
 * SQLite giữ dữ liệu thật. Store là bản sao trong bộ nhớ, để giao diện đọc ngay không phải chờ.
 *
 * Hành động nào cũng ghi xuống máy TRƯỚC, xong mới đổi bản sao. Làm ngược lại thì khi ghi hỏng
 * (hết dung lượng chẳng hạn), màn hình vẫn báo đã lưu mà mở lại app thì mất.
 *
 * Không hành động nào ở đây gọi mạng. Lưu xong là xong, có mạng hay không cũng vậy. Việc gửi đi do
 * src/hooks/use-sync.ts lo sau.
 */
export const useTransactions = create<TransactionsStore>()((set) => {
  /** Ghi các giao dịch này xuống, đè lên bản cũ nếu đã có. */
  const save = (saved: Transaction[]) =>
    inOrder(async () => {
      await saveTransactions(saved);
      const pending = await countPending();
      const ids = new Set(saved.map((item) => item.id));
      set((state) => ({
        transactions: [...state.transactions.filter((item) => !ids.has(item.id)), ...saved],
        pending,
      }));
    });

  /** Bỏ bản sao, đọc lại toàn bộ. Dùng khi nhiều dòng đổi cùng lúc. */
  const reload = async () =>
    set({ transactions: await selectTransactions(), pending: await countPending() });

  return {
    transactions: [],
    pending: 0,

    load: () => inOrder(reload),

    // Hermes không có sẵn crypto.randomUUID() như trình duyệt, nên cần expo-crypto.
    add: (draft) => save([{ ...draft, id: randomUUID() }]),

    addSamples: () => save(createMockTransactions(new Date())),

    update: (id, draft) => save([{ ...draft, id }]),

    remove: (id) =>
      inOrder(async () => {
        await deleteTransaction(id);
        const pending = await countPending();
        set((state) => ({
          transactions: state.transactions.filter((item) => item.id !== id),
          pending,
        }));
      }),

    restore: (transaction) => save([transaction]),

    changeOwner: (user, ledger) =>
      inOrder(async () => {
        await changeOwner(user, ledger);
        await reload();
      }),

    applySync: (userId, sent, response) =>
      inOrder(async () => {
        await applySyncResponse(userId, sent, response);
        // Lượt đồng bộ không mang về gì mới thì đừng bắt cả app vẽ lại.
        if (response.changes.length > 0) await reload();
        else set({ pending: await countPending() });
      }),
  };
});
