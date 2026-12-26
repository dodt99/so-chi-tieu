import { openDatabaseAsync, type SQLiteDatabase } from 'expo-sqlite';

/**
 * Mỗi phần tử nâng cấu trúc database lên một phiên bản.
 *
 * CHỈ THÊM VÀO CUỐI, không sửa phần tử cũ. Trên web bạn deploy là mọi người dùng bản mới.
 * Ở đây database nằm trên máy từng người: có người đang ở phiên bản 1, có người bỏ qua ba lần
 * cập nhật rồi mới lên. Ai cũng phải đi qua đúng những bước mình còn thiếu, theo đúng thứ tự.
 */
const MIGRATIONS = [
  `CREATE TABLE transactions (
    id TEXT PRIMARY KEY NOT NULL,
    type TEXT NOT NULL CHECK (type IN ('expense', 'income')),
    amount INTEGER NOT NULL CHECK (amount > 0),
    category_id TEXT NOT NULL,
    note TEXT NOT NULL,
    occurred_at TEXT NOT NULL
  )`,
  // Tên file ảnh hoá đơn. Cho phép NULL: các giao dịch đã có trên máy đều chưa có ảnh.
  `ALTER TABLE transactions ADD COLUMN receipt TEXT`,
  // Đồng bộ. pending mặc định là 1: mọi giao dịch đã có trên máy đều chưa từng được gửi đi.
  // sync_state có nhiều nhất một dòng: sổ này của tài khoản nào, và đã nhận tới thay đổi thứ mấy.
  `ALTER TABLE transactions ADD COLUMN updated_at INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE transactions ADD COLUMN deleted INTEGER NOT NULL DEFAULT 0;
   ALTER TABLE transactions ADD COLUMN pending INTEGER NOT NULL DEFAULT 1;
   CREATE TABLE sync_state (
     user_id TEXT NOT NULL,
     email TEXT NOT NULL,
     cursor INTEGER NOT NULL
   )`,
];

async function migrate(db: SQLiteDatabase) {
  // user_version là một con số SQLite để sẵn trong file cho app tự dùng. File mới tạo thì bằng 0.
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (let version = current; version < MIGRATIONS.length; version++) {
    // Đổi cấu trúc và ghi số phiên bản phải cùng thành công hoặc cùng thất bại. Nếu máy tắt giữa
    // chừng, lần mở sau sẽ làm lại bước này từ đầu thay vì kẹt ở trạng thái dở dang.
    await db.withTransactionAsync(async () => {
      await db.execAsync(MIGRATIONS[version]);
      await db.execAsync(`PRAGMA user_version = ${version + 1}`);
    });
  }
}

async function open(): Promise<SQLiteDatabase> {
  const db = await openDatabaseAsync('so-chi-tieu.db');
  // WAL ghi nhanh hơn và cho phép đọc trong lúc đang ghi. Tài liệu Expo khuyên luôn bật.
  await db.execAsync('PRAGMA journal_mode = WAL');
  await migrate(db);
  return db;
}

let lastTask: Promise<unknown> = Promise.resolve();

/**
 * Chạy lần lượt từng việc ghi, việc sau đợi việc trước xong hẳn.
 *
 * Từ khi có đồng bộ, hai việc ghi có thể xảy ra cùng lúc: người dùng bấm Lưu đúng lúc dữ liệu từ
 * server về. Cả app dùng chung một kết nối, nên lệnh của người dùng sẽ lọt vào giữa transaction
 * của việc đồng bộ. Transaction đó mà hỏng và bị huỷ thì giao dịch vừa lưu cũng mất theo.
 */
export function inOrder<T>(task: () => Promise<T>): Promise<T> {
  const result = lastTask.then(task);
  // Việc này hỏng thì chỉ nơi gọi nó cần biết, việc kế tiếp vẫn phải chạy.
  lastTask = result.catch(() => {});
  return result;
}

let database: Promise<SQLiteDatabase> | null = null;

/** Mở một lần rồi dùng chung. Giữ lại Promise nên gọi nhiều lần cùng lúc vẫn chỉ mở một lần. */
export function getDatabase(): Promise<SQLiteDatabase> {
  database ??= open().catch((error) => {
    // Quên lần hỏng đi, để nút "Thử lại" mở lại thật sự.
    database = null;
    throw error;
  });
  return database;
}
