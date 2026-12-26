import type { Transaction } from '@/types/transaction';

/**
 * Hình dạng dữ liệu đi qua mạng. App và server nằm chung một dự án nên dùng chung được file này:
 * đổi một bên mà quên bên kia thì TypeScript báo ngay.
 */

export type User = { id: string; email: string };

export type SignInRequest = {
  email: string;
  password: string;
  /** Tên máy, để người dùng nhận ra trong danh sách máy đã đăng nhập. */
  device: string;
};

export type SignInResponse = { token: string; user: User };

export type Device = {
  id: string;
  name: string;
  /** Mốc thời gian tính bằng mili giây. */
  lastSeenAt: number;
  /** Có phải chính máy đang hỏi không. */
  current: boolean;
};

/**
 * Giao dịch trên đường đồng bộ. Không có `receipt`: ảnh là file nằm trên máy đã chụp, gửi mỗi cái
 * tên sang máy khác thì cũng không mở được.
 */
export type SyncedTransaction = Omit<Transaction, 'receipt' | 'categoryId'> & {
  /** Là chuỗi bất kỳ, vì máy kia có thể đang chạy bản app mới hơn với danh mục mới. */
  categoryId: string;
  /** Lúc sửa lần cuối, mili giây. Hai máy cùng sửa một giao dịch thì bản sửa sau thắng. */
  updatedAt: number;
  /** Đã xoá. Phải gửi cả chuyện này, nếu không máy kia không có cách nào biết. */
  deleted: boolean;
};

export type SyncRequest = {
  /** Máy này đã nhận tới đâu. Lần đầu là 0. */
  cursor: number;
  changes: SyncedTransaction[];
};

export type SyncResponse = {
  cursor: number;
  changes: SyncedTransaction[];
  /** Vẫn còn nữa, hãy hỏi tiếp với `cursor` mới. */
  hasMore: boolean;
};
