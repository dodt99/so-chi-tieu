import { createHash, randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';

import { getDatabase, inTransaction } from '@/server/database';
import { fail, readBody } from '@/server/http';
import type { Device, SignInRequest, SignInResponse, User } from '@/types/api';

type UserRow = User & { salt: string; hash: string };

export function register({ email, password, device }: SignInRequest): SignInResponse {
  const db = getDatabase();
  if (findUser(email)) fail(409, 'Email này đã có tài khoản. Hãy đăng nhập.');

  const user = { id: randomUUID(), email };
  const salt = randomBytes(16).toString('hex');
  db.prepare('INSERT INTO users (id, email, password_salt, password_hash) VALUES (?, ?, ?, ?)').run(
    user.id,
    email,
    salt,
    hashPassword(password, salt),
  );
  return { token: createSession(user.id, device), user };
}

export function signIn({ email, password, device }: SignInRequest): SignInResponse {
  const user = findUser(email);
  // Email không tồn tại cũng vẫn băm một lần. Trả lời nhanh hơn hẳn là đủ để người ngoài dò ra
  // email nào có tài khoản. Vì vậy câu báo lỗi cũng không nói rõ sai ở đâu.
  const hash = hashPassword(password, user?.salt ?? '');
  if (!user || !timingSafeEqual(Buffer.from(hash), Buffer.from(user.hash))) {
    fail(401, 'Email hoặc mật khẩu không đúng.');
  }
  return { token: createSession(user.id, device), user: { id: user.id, email: user.email } };
}

/** Request này của ai, từ máy nào. Token sai hoặc đã bị thu hồi thì trả 401. */
export function requireSession(request: Request): { sessionId: string; userId: string } {
  const token = request.headers.get('authorization')?.replace(/^Bearer /, '') ?? '';
  const row = getDatabase()
    .prepare(
      `UPDATE sessions SET last_seen_at = ? WHERE token_hash = ?
       RETURNING id AS sessionId, user_id AS userId`,
    )
    .get(Date.now(), hashToken(token)) as { sessionId: string; userId: string } | undefined;
  return row ?? fail(401, 'Phiên đăng nhập đã hết. Hãy đăng nhập lại.');
}

export function listDevices(userId: string, currentId: string): Device[] {
  const rows = getDatabase()
    .prepare(
      `SELECT id, device AS name, last_seen_at AS lastSeenAt FROM sessions
       WHERE user_id = ? ORDER BY last_seen_at DESC`,
    )
    .all(userId) as Omit<Device, 'current'>[];
  return rows.map((row) => ({ ...row, current: row.id === currentId }));
}

/** Điều kiện user_id là bắt buộc: thiếu nó thì đoán được id là đăng xuất được máy của người khác. */
export function deleteSession(userId: string, sessionId: string) {
  getDatabase().prepare('DELETE FROM sessions WHERE id = ? AND user_id = ?').run(sessionId, userId);
}

/**
 * Xoá thật, khác với giao dịch chỉ bị đánh dấu: người dùng đã muốn ra đi thì server không được giữ
 * lại gì. Mất luôn bảng sessions nên mọi máy khác cũng bị đăng xuất.
 */
export function deleteUser(userId: string) {
  const db = getDatabase();
  inTransaction(db, () => {
    db.prepare('DELETE FROM transactions WHERE user_id = ?').run(userId);
    db.prepare('DELETE FROM sessions WHERE user_id = ?').run(userId);
    // Sau cùng, vì hai bảng trên đang trỏ tới dòng này.
    db.prepare('DELETE FROM users WHERE id = ?').run(userId);
  });
}

export async function readSignIn(request: Request): Promise<SignInRequest> {
  const { email, password, device } = await readBody(request);
  if (typeof email !== 'string' || !/^\S+@\S+$/.test(email.trim())) {
    fail(400, 'Email không hợp lệ.');
  }
  if (typeof password !== 'string' || password.length < 8 || password.length > 200) {
    fail(400, 'Mật khẩu cần ít nhất 8 ký tự.');
  }
  return {
    email: email.trim().toLowerCase(),
    password,
    device: typeof device === 'string' && device ? device.slice(0, 100) : 'Máy không rõ tên',
  };
}

function findUser(email: string) {
  return getDatabase()
    .prepare(
      `SELECT id, email, password_salt AS salt, password_hash AS hash FROM users WHERE email = ?`,
    )
    .get(email) as UserRow | undefined;
}

/**
 * Token là một chuỗi ngẫu nhiên, không mang thông tin gì, khác JWT. Đổi lại server phải tra bảng
 * sessions mỗi lần, nhưng xoá một dòng là máy đó bị đăng xuất ngay. Với app nằm trên chiếc điện
 * thoại có thể bị mất thì điều này đáng giá hơn.
 */
function createSession(userId: string, device: string): string {
  const token = randomBytes(32).toString('base64url');
  getDatabase()
    .prepare(
      'INSERT INTO sessions (id, token_hash, user_id, device, last_seen_at) VALUES (?, ?, ?, ?, ?)',
    )
    .run(randomUUID(), hashToken(token), userId, device, Date.now());
  return token;
}

/** Cố tình chậm, để ai lấy được file database cũng không thử được hàng tỉ mật khẩu mỗi giây. */
function hashPassword(password: string, salt: string): string {
  return scryptSync(password, salt, 64).toString('hex');
}

/** Token đã ngẫu nhiên 256 bit, không dò được, nên băm nhanh là đủ. */
function hashToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}
