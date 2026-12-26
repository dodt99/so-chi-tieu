import { getDatabase, inTransaction } from '@/server/database';
import { fail } from '@/server/http';
import type { SyncedTransaction, SyncRequest, SyncResponse } from '@/types/api';

/** Mỗi lượt gửi hay nhận tối đa chừng này. Mạng yếu thì nhiều lượt nhỏ chắc hơn một lượt lớn. */
export const PAGE_SIZE = 500;

type Row = Omit<SyncedTransaction, 'deleted'> & { deleted: number; version: number };

/**
 * Nhận thay đổi của một máy, rồi trả về những gì máy đó chưa có.
 *
 * Mỗi thay đổi được nhận sẽ mang một số thứ tự (version) tăng dần. Điện thoại nhớ số lớn nhất đã
 * thấy (cursor), lần sau chỉ cần hỏi "từ số đó trở đi có gì mới". Không dùng giờ cho việc này,
 * vì đồng hồ của các máy lệch nhau.
 */
export function sync(userId: string, { cursor, changes }: SyncRequest): SyncResponse {
  const db = getDatabase();

  return inTransaction(db, () => {
    const accepted = new Set<string>();
    for (const change of changes) {
      if (write(userId, change)) accepted.add(change.id);
    }

    const rows = db
      .prepare(
        `SELECT id, type, amount, category_id AS categoryId, note, occurred_at AS occurredAt,
                updated_at AS updatedAt, deleted, version
         FROM transactions WHERE user_id = ? AND version > ? ORDER BY version LIMIT ?`,
      )
      .all(userId, cursor, PAGE_SIZE + 1) as Row[];
    const page = rows.slice(0, PAGE_SIZE);

    return {
      cursor: page.at(-1)?.version ?? cursor,
      // Máy vừa gửi lên thì đã có sẵn những dòng này rồi.
      changes: page.filter((row) => !accepted.has(row.id)).map(toChange),
      hasMore: rows.length > PAGE_SIZE,
    };
  });
}

/**
 * Trả về true nếu bản gửi lên được nhận.
 *
 * Điều kiện ở câu WHERE lo cả hai việc: bản cũ hơn không đè được bản mới hơn, và gửi trùng thì
 * không có gì xảy ra. Việc thứ hai rất hay gặp: server đã ghi xong nhưng câu trả lời bị rơi dọc
 * đường, nên điện thoại gửi lại y hệt.
 */
function write(userId: string, change: SyncedTransaction): boolean {
  const db = getDatabase();
  const { version } = db
    .prepare('UPDATE users SET version = version + 1 WHERE id = ? RETURNING version')
    .get(userId) as { version: number };

  const result = db
    .prepare(
      `INSERT INTO transactions (user_id, id, type, amount, category_id, note, occurred_at,
                                 updated_at, deleted, version)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
       ON CONFLICT (user_id, id) DO UPDATE SET
         type = excluded.type, amount = excluded.amount, category_id = excluded.category_id,
         note = excluded.note, occurred_at = excluded.occurred_at,
         updated_at = excluded.updated_at, deleted = excluded.deleted, version = excluded.version
       WHERE excluded.updated_at > transactions.updated_at`,
    )
    .run(
      userId,
      change.id,
      change.type,
      change.amount,
      change.categoryId,
      change.note,
      change.occurredAt,
      change.updatedAt,
      Number(change.deleted),
      version,
    );
  return Number(result.changes) > 0;
}

function toChange({ version, deleted, ...row }: Row): SyncedTransaction {
  return { ...row, deleted: deleted === 1 };
}

export function parseSyncRequest({ cursor, changes }: Record<string, unknown>): SyncRequest {
  if (!isWholeNumber(cursor) || !Array.isArray(changes) || changes.length > PAGE_SIZE) {
    fail(400, 'Yêu cầu đồng bộ không hợp lệ.');
  }
  return { cursor, changes: changes.map(parseChange) };
}

function parseChange(value: unknown): SyncedTransaction {
  const change = (value ?? {}) as Record<string, unknown>;
  const { id, type, amount, categoryId, note, occurredAt, updatedAt, deleted } = change;
  if (
    !isText(id, 100) ||
    (type !== 'expense' && type !== 'income') ||
    !isWholeNumber(amount) ||
    amount === 0 ||
    !isText(categoryId, 50) ||
    !isText(note, 500) ||
    !isText(occurredAt, 30) ||
    Number.isNaN(Date.parse(occurredAt)) ||
    !isWholeNumber(updatedAt) ||
    typeof deleted !== 'boolean'
  ) {
    fail(400, 'Có giao dịch không hợp lệ.');
  }
  return { id, type, amount, categoryId, note, occurredAt, updatedAt, deleted };
}

function isText(value: unknown, maxLength: number): value is string {
  return typeof value === 'string' && value.length <= maxLength;
}

function isWholeNumber(value: unknown): value is number {
  return Number.isSafeInteger(value) && (value as number) >= 0;
}
