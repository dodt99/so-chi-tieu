import type { SQLiteDatabase } from 'expo-sqlite';

import { isCategoryId } from '@/constants/categories';
import { getDatabase } from '@/db/database';
import type { Transaction, TransactionType } from '@/types/transaction';

/**
 * SQL cho phần giao diện. SQL cho việc đồng bộ nằm ở src/db/sync.ts.
 *
 * Mọi thay đổi ở đây đều đánh dấu `pending = 1`. Tập hợp những dòng đó chính là hàng đợi chờ gửi
 * lên server: tắt app hay hết pin thì nó vẫn còn, vì nằm ngay trong database.
 */

type TransactionRow = {
  id: string;
  type: TransactionType;
  amount: number;
  categoryId: string;
  note: string;
  occurredAt: string;
  receipt: string | null;
};

export async function selectTransactions(): Promise<Transaction[]> {
  const db = await getDatabase();
  // Cột trong SQL quen viết snake_case, trong TypeScript quen viết camelCase. AS đổi tên giúp.
  const rows = await db.getAllAsync<TransactionRow>(
    `SELECT id, type, amount, category_id AS categoryId, note, occurred_at AS occurredAt,
            receipt
     FROM transactions WHERE deleted = 0`,
  );
  return rows.map(toTransaction);
}

/** Thêm mới, sửa, hay khôi phục đều là "ghi bản này xuống". Hoặc được hết, hoặc không dòng nào. */
export async function saveTransactions(transactions: Transaction[]): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const transaction of transactions) {
      await save(db, transaction);
    }
  });
}

/**
 * Chỉ đánh dấu là đã xoá. Xoá hẳn dòng thì không còn gì để báo cho các máy khác, và lần đồng bộ
 * sau chúng sẽ gửi giao dịch đó trở lại. Gửi đi rồi cũng chưa bỏ dòng này: bấm Hoàn tác thì còn
 * cần tới updated_at của nó để biết bản khôi phục phải mới hơn chừng nào.
 */
export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE transactions
     SET deleted = 1, pending = 1, updated_at = max($now, updated_at + 1)
     WHERE id = $id`,
    { $id: id, $now: Date.now() },
  );
}

/**
 * updated_at là max(giờ hiện tại, số cũ + 1) chứ không chỉ là giờ hiện tại. Nếu đồng hồ máy này
 * chạy chậm mà bản đang có lại do máy khác sửa, lấy giờ hiện tại sẽ ra số nhỏ hơn, và server coi
 * bản bạn vừa sửa là bản cũ. Bạn bấm Lưu, thấy đã lưu, rồi nó tự quay về như trước.
 */
async function save(db: SQLiteDatabase, transaction: Transaction) {
  await db.runAsync(
    `INSERT INTO transactions (id, type, amount, category_id, note, occurred_at, receipt,
                               updated_at, deleted, pending)
     VALUES ($id, $type, $amount, $categoryId, $note, $occurredAt, $receipt, $now, 0, 1)
     ON CONFLICT (id) DO UPDATE SET
       type = excluded.type, amount = excluded.amount, category_id = excluded.category_id,
       note = excluded.note, occurred_at = excluded.occurred_at, receipt = excluded.receipt,
       updated_at = max(excluded.updated_at, transactions.updated_at + 1),
       deleted = 0, pending = 1`,
    toParams(transaction),
  );
}

/**
 * Luôn truyền giá trị qua tham số, không ghép vào chuỗi SQL. Ngoài chuyện SQL injection,
 * một ghi chú bình thường như "Ăn ở McDonald's" cũng đủ làm hỏng câu lệnh vì dấu nháy đơn.
 */
function toParams(transaction: Transaction) {
  const { id, type, amount, categoryId, note, occurredAt, receipt } = transaction;
  return {
    $id: id,
    $type: type,
    $amount: amount,
    $categoryId: categoryId,
    $note: note,
    $occurredAt: occurredAt,
    $receipt: receipt,
    $now: Date.now(),
  };
}

/**
 * Dữ liệu trên máy sống lâu hơn code. Sau này bạn bỏ một danh mục đi thì máy người dùng vẫn còn
 * giao dịch thuộc danh mục đó, và CATEGORIES[id] ra undefined là app sập ngay lúc mở.
 */
function toTransaction(row: TransactionRow): Transaction {
  return { ...row, categoryId: isCategoryId(row.categoryId) ? row.categoryId : 'other' };
}
