import { getDatabase } from '@/db/database';
import type { SyncedTransaction, SyncRequest, SyncResponse, User } from '@/types/api';

/** SQL cho việc đồng bộ: hàng đợi chờ gửi, và những gì nhận về từ server. */

type SyncRow = Omit<SyncedTransaction, 'deleted'> & { deleted: number };

/** Sổ trên máy này đang thuộc tài khoản nào. null là chưa từng đăng nhập. */
export async function selectOwner(): Promise<User | null> {
  const db = await getDatabase();
  return db.getFirstAsync<User>('SELECT user_id AS id, email FROM sync_state');
}

export async function countPending(): Promise<number> {
  const db = await getDatabase();
  const row = await db.getFirstAsync<{ count: number }>(
    'SELECT count(*) AS count FROM transactions WHERE pending = 1',
  );
  return row?.count ?? 0;
}

/**
 * Gắn sổ trên máy với một tài khoản.
 *
 * - keep: giữ mọi giao dịch đang có và xếp tất cả vào hàng đợi, để gửi lên tài khoản này.
 * - replace: bỏ sổ đang có, rồi tải sổ của tài khoản này về.
 */
export async function changeOwner(user: User, ledger: 'keep' | 'replace'): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    await db.runAsync(
      ledger === 'keep' ? 'UPDATE transactions SET pending = 1' : 'DELETE FROM transactions',
    );
    await db.runAsync('DELETE FROM sync_state');
    await db.runAsync(
      'INSERT INTO sync_state (user_id, email, cursor) VALUES (?, ?, 0)',
      user.id,
      user.email,
    );
  });
}

/** Sổ trên máy không còn thuộc tài khoản nào nữa. Giao dịch vẫn giữ nguyên. */
export async function clearOwner(): Promise<void> {
  const db = await getDatabase();
  await db.runAsync('DELETE FROM sync_state');
}

/** Lượt gửi kế tiếp: máy này đã nhận tới đâu, và có gì mới để gửi. */
export async function selectSyncRequest(limit: number): Promise<SyncRequest> {
  const db = await getDatabase();
  const state = await db.getFirstAsync<{ cursor: number }>('SELECT cursor FROM sync_state');
  const rows = await db.getAllAsync<SyncRow>(
    `SELECT id, type, amount, category_id AS categoryId, note, occurred_at AS occurredAt,
            updated_at AS updatedAt, deleted
     FROM transactions WHERE pending = 1 LIMIT ?`,
    limit,
  );
  return {
    cursor: state?.cursor ?? 0,
    // SQLite không có kiểu boolean, chỉ có 0 và 1.
    changes: rows.map((row) => ({ ...row, deleted: row.deleted === 1 })),
  };
}

/**
 * Ghi kết quả một lượt đồng bộ. Dữ liệu mới và `cursor` nằm chung một transaction: nếu app bị tắt
 * giữa chừng thì cả hai cùng chưa có, và lần sau nhận lại từ chỗ cũ. Ghi cursor riêng thì có lúc
 * máy tưởng đã nhận những thứ nó chưa hề có, và không bao giờ hỏi lại nữa.
 */
export async function applySyncResponse(
  userId: string,
  sent: SyncedTransaction[],
  { cursor, changes }: SyncResponse,
): Promise<void> {
  const db = await getDatabase();
  await db.withTransactionAsync(async () => {
    // Trong lúc chờ mạng, người dùng có thể đã đổi sang tài khoản khác. Câu trả lời này là của
    // sổ cũ, ghi vào là trộn sổ của hai người.
    const owner = await selectOwner();
    if (owner?.id !== userId) throw new Error('Sổ đã đổi sang tài khoản khác');

    for (const { id, updatedAt } of sent) {
      // Điều kiện updated_at: người dùng sửa tiếp trong lúc đang gửi thì bản vừa gửi đã cũ, dòng
      // đó phải ở lại trong hàng đợi.
      await db.runAsync(
        'UPDATE transactions SET pending = 0 WHERE id = ? AND updated_at = ?',
        id,
        updatedAt,
      );
    }

    for (const change of changes) {
      // Không đụng tới cột receipt: ảnh chỉ có trên máy này, server không biết gì về nó.
      await db.runAsync(
        `INSERT INTO transactions (id, type, amount, category_id, note, occurred_at, updated_at,
                                   deleted, pending)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)
         ON CONFLICT (id) DO UPDATE SET
           type = excluded.type, amount = excluded.amount, category_id = excluded.category_id,
           note = excluded.note, occurred_at = excluded.occurred_at,
           updated_at = excluded.updated_at, deleted = excluded.deleted, pending = 0
         WHERE excluded.updated_at >= transactions.updated_at`,
        change.id,
        change.type,
        change.amount,
        change.categoryId,
        change.note,
        change.occurredAt,
        change.updatedAt,
        change.deleted ? 1 : 0,
      );
    }

    await db.runAsync('UPDATE sync_state SET cursor = ?', cursor);
  });
}
