import type { Transaction } from '@/types/transaction';

const PHO: Transaction = {
  id: 'pho',
  type: 'expense',
  amount: 45_000,
  categoryId: 'food',
  note: "Ăn ở McDonald's",
  occurredAt: '2026-12-23T05:00:00.000Z',
  receipt: 'hoa-don.jpg',
};

/** Nạp lại mọi module, nên mỗi test có một database mới tinh. */
function openApp() {
  jest.resetModules();
  return {
    sqlite: require('expo-sqlite') as typeof import('expo-sqlite'),
    ...(require('@/db/transactions') as typeof import('@/db/transactions')),
    ...(require('@/db/sync') as typeof import('@/db/sync')),
  };
}

test('ghi xuống rồi đọc lên thì y nguyên', async () => {
  const { saveTransactions, selectTransactions } = openApp();
  await saveTransactions([PHO]);
  expect(await selectTransactions()).toEqual([PHO]);
});

test('xoá thì biến mất khỏi sổ, nhưng vẫn còn trong hàng đợi để báo cho máy khác', async () => {
  const { saveTransactions, deleteTransaction, selectTransactions, selectSyncRequest } = openApp();
  await saveTransactions([PHO]);
  await deleteTransaction(PHO.id);

  expect(await selectTransactions()).toEqual([]);
  expect((await selectSyncRequest(10)).changes).toMatchObject([{ id: PHO.id, deleted: true }]);
});

test('một dòng hỏng thì cả lượt ghi không để lại gì', async () => {
  const { saveTransactions, selectTransactions } = openApp();
  const broken = { ...PHO, id: 'hong', amount: -1 };
  await expect(saveTransactions([PHO, broken])).rejects.toThrow('CHECK constraint failed');
  expect(await selectTransactions()).toEqual([]);
});

/**
 * Test đáng giá nhất trong file này. Bạn không bao giờ tự gặp lỗi nâng cấp, vì database trên máy
 * bạn đã lên bản mới từ lâu. Chỉ người dùng cũ mới gặp, và họ mất dữ liệu thật.
 *
 * Cấu trúc bản 1 được chép nguyên vào đây chứ không import từ code. Import thì khi ai đó sửa nhầm
 * bước cũ, test cũng đổi theo và vẫn đạt.
 */
test('máy còn ở bản 1 nâng cấp thẳng lên bản mới nhất mà không mất gì', async () => {
  const { sqlite, selectTransactions, countPending } = openApp();
  const old = await sqlite.openDatabaseAsync('so-chi-tieu.db');
  await old.execAsync(`
    CREATE TABLE transactions (
      id TEXT PRIMARY KEY NOT NULL,
      type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
      amount INTEGER NOT NULL CHECK (amount > 0),
      category_id TEXT NOT NULL,
      note TEXT NOT NULL,
      occurred_at TEXT NOT NULL
    );
    INSERT INTO transactions VALUES ('cu', 'expense', 45000, 'food', 'Phở', '2026-01-02T03:04:05.000Z');
    PRAGMA user_version = 1;
  `);

  expect(await selectTransactions()).toEqual([
    {
      id: 'cu',
      type: 'expense',
      amount: 45_000,
      categoryId: 'food',
      note: 'Phở',
      occurredAt: '2026-01-02T03:04:05.000Z',
      receipt: null,
    },
  ]);
  // Giao dịch có từ trước khi có đồng bộ thì chưa từng được gửi đi.
  expect(await countPending()).toBe(1);
});
