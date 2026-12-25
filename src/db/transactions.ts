import type { SQLiteDatabase } from 'expo-sqlite';

import { isCategoryId } from '@/constants/categories';
import { getDatabase } from '@/db/database';
import type { Transaction, TransactionType } from '@/types/transaction';

/** Toàn bộ SQL của bảng transactions nằm trong file này. Phần còn lại của app không biết tới SQL. */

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
     FROM transactions`,
  );
  return rows.map(toTransaction);
}

export async function insertTransaction(transaction: Transaction): Promise<void> {
  await insert(await getDatabase(), transaction);
}

/** Thêm nhiều dòng: hoặc được hết, hoặc không dòng nào. */
export async function insertTransactions(transactions: Transaction[]): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    for (const transaction of transactions) {
      await insert(db, transaction);
    }
  });
}

export async function updateTransaction(transaction: Transaction): Promise<void> {
  const db = await getDatabase();
  await db.runAsync(
    `UPDATE transactions
     SET type = $type, amount = $amount, category_id = $categoryId, note = $note,
         occurred_at = $occurredAt, receipt = $receipt
     WHERE id = $id`,
    toParams(transaction),
  );
}

export async function deleteTransaction(id: string): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM transactions WHERE id = ?', id);
}

async function insert(db: SQLiteDatabase, transaction: Transaction) {
  await db.runAsync(
    `INSERT INTO transactions (id, type, amount, category_id, note, occurred_at, receipt)
     VALUES ($id, $type, $amount, $categoryId, $note, $occurredAt, $receipt)`,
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
  };
}

/**
 * Dữ liệu trên máy sống lâu hơn code. Sau này bạn bỏ một danh mục đi thì máy người dùng vẫn còn
 * giao dịch thuộc danh mục đó, và CATEGORIES[id] ra undefined là app sập ngay lúc mở.
 */
function toTransaction(row: TransactionRow): Transaction {
  return { ...row, categoryId: isCategoryId(row.categoryId) ? row.categoryId : 'other' };
}
