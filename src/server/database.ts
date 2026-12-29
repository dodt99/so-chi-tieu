import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

/**
 * Database của server: một file SQLite trên máy tính đang chạy `npx expo start`.
 * Dùng SQLite có sẵn trong Node để bạn không phải cài hay đăng ký thêm gì.
 *
 * Đây là code chạy bằng Node, không chạy trên điện thoại. Chỉ các file +api.ts được import từ thư
 * mục src/server, nên nó không bị gói vào app.
 */
const SCHEMA = `
  CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password_salt TEXT NOT NULL,
    password_hash TEXT NOT NULL,
    -- Số thứ tự của thay đổi mới nhất trong sổ của người này.
    version INTEGER NOT NULL DEFAULT 0
  );

  CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY NOT NULL,
    token_hash TEXT NOT NULL UNIQUE,
    user_id TEXT NOT NULL REFERENCES users (id),
    device TEXT NOT NULL,
    last_seen_at INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS transactions (
    user_id TEXT NOT NULL REFERENCES users (id),
    id TEXT NOT NULL,
    type TEXT NOT NULL,
    amount INTEGER NOT NULL,
    category_id TEXT NOT NULL,
    note TEXT NOT NULL,
    occurred_at TEXT NOT NULL,
    updated_at INTEGER NOT NULL,
    deleted INTEGER NOT NULL,
    version INTEGER NOT NULL,
    -- id do điện thoại tự đặt nên không thể tin là của riêng ai. Khoá chính phải kèm user_id, nếu
    -- không thì biết id giao dịch của người khác là ghi đè được lên nó.
    PRIMARY KEY (user_id, id)
  );

  CREATE INDEX IF NOT EXISTS transactions_by_version ON transactions (user_id, version);
`;

/** Đổi được bằng biến môi trường: test dùng ":memory:", còn máy chủ thật thì trỏ tới ổ đĩa lâu dài. */
const FILE = process.env.SERVER_DATABASE ?? '.data/server.sqlite';

function open() {
  mkdirSync(dirname(FILE), { recursive: true });
  const db = new DatabaseSync(FILE);
  db.exec('PRAGMA journal_mode = WAL');
  db.exec(SCHEMA);
  return db;
}

// Sửa code server thì Metro chạy lại module này. Giữ kết nối trên globalThis để không mở thêm một
// kết nối mới sau mỗi lần lưu file, giống cách mọi người vẫn làm với Prisma trong Next.js.
const shared = globalThis as { serverDatabase?: DatabaseSync };

export function getDatabase(): DatabaseSync {
  return (shared.serverDatabase ??= open());
}

/** Hoặc xong hết, hoặc không có gì thay đổi. Mọi lệnh đều chạy đồng bộ nên không ai chen vào giữa. */
export function inTransaction<T>(db: DatabaseSync, action: () => T): T {
  db.exec('BEGIN IMMEDIATE');
  try {
    const result = action();
    db.exec('COMMIT');
    return result;
  } catch (error) {
    db.exec('ROLLBACK');
    throw error;
  }
}
