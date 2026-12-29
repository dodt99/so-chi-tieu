import { DatabaseSync, type SQLInputValue } from 'node:sqlite';

/**
 * Jest chạy bằng Node, không có phần native của expo-sqlite. Thay bằng SQLite có sẵn trong Node:
 * vẫn là SQLite thật, nên câu SQL viết sai là test trượt. Giả từng hàm trả về dữ liệu dựng sẵn thì
 * test chỉ kiểm tra được cái giả.
 *
 * Jest tự dùng file trong __mocks__ thay cho thư viện cùng tên, không cần gọi jest.mock().
 */
const files = new Map<string, DatabaseSync>();

type Params = SQLInputValue[] | [Record<string, SQLInputValue>];

export async function openDatabaseAsync(name: string) {
  // Mở lại cùng tên thì ra cùng dữ liệu, giống file thật.
  let file = files.get(name);
  if (!file) files.set(name, (file = new DatabaseSync(':memory:')));
  return wrap(file);
}

function wrap(file: DatabaseSync) {
  const query = (sql: string) => file.prepare(sql);
  return {
    execAsync: async (sql: string) => file.exec(sql),
    runAsync: async (sql: string, ...params: Params) => query(sql).run(...(params as [])),
    getAllAsync: async (sql: string, ...params: Params) => query(sql).all(...(params as [])),
    getFirstAsync: async (sql: string, ...params: Params) =>
      query(sql).get(...(params as [])) ?? null,
    withTransactionAsync: async (task: () => Promise<void>) => {
      file.exec('BEGIN');
      try {
        await task();
        file.exec('COMMIT');
      } catch (error) {
        file.exec('ROLLBACK');
        throw error;
      }
    },
  };
}
