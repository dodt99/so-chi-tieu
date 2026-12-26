import type { Session } from '@/store/session';

/**
 * Trình duyệt không có Keychain. localStorage đọc được bởi mọi đoạn script trên trang, nên trang
 * web thật nên để token trong cookie HttpOnly. Ở đây bản web chỉ để xem thử nên dùng tạm.
 */
const KEY = 'session';

export async function readSession(): Promise<Session | null> {
  const saved = localStorage.getItem(KEY);
  return saved ? JSON.parse(saved) : null;
}

export async function writeSession(session: Session): Promise<void> {
  localStorage.setItem(KEY, JSON.stringify(session));
}

export async function clearSession(): Promise<void> {
  localStorage.removeItem(KEY);
}
