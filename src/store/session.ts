import { create } from 'zustand';

import { inOrder } from '@/db/database';
import { clearOwner, selectOwner } from '@/db/sync';
import { api, ApiError } from '@/lib/api';
import { clearSession, readSession, writeSession } from '@/lib/session-storage';
import type { User } from '@/types/api';

export type Session = {
  user: User;
  /** null là server không nhận token cũ nữa, ví dụ vì bị đăng xuất từ một máy khác. */
  token: string | null;
};

type SessionStore = {
  /** null là chưa đăng nhập. App vẫn dùng bình thường, chỉ không đồng bộ. */
  session: Session | null;
  load: () => Promise<void>;
  signIn: (user: User, token: string) => Promise<void>;
  signOut: () => Promise<void>;
  /** Xoá tài khoản trên server. Sổ trên máy này vẫn còn, chỉ không thuộc về ai nữa. */
  deleteAccount: () => Promise<void>;
  /** Token này vừa bị server từ chối. */
  expire: (token: string) => Promise<void>;
};

export const useSession = create<SessionStore>()((set, get) => ({
  session: null,

  load: async () => {
    try {
      const session = await readSession();
      if (!session) return;

      // iOS giữ Keychain lại cả khi app đã bị gỡ. Cài lại app thì token cũ vẫn còn mà sổ đã trống
      // trơn. Token phải khớp với chủ của sổ trên máy, không thì coi như chưa đăng nhập.
      const owner = await inOrder(selectOwner);
      if (owner?.id === session.user.id) set({ session });
      else await clearSession();
    } catch (error) {
      // Khoá mã hoá có thể mất, ví dụ sau khi khôi phục máy từ bản sao lưu. Đăng nhập lại là xong,
      // đừng vì thế mà không cho mở sổ.
      console.warn(error);
    }
  },

  signIn: async (user, token) => {
    const session = { user, token };
    await writeSession(session);
    set({ session });
  },

  signOut: async () => {
    const token = get().session?.token;
    await clearSession();
    set({ session: null });
    // Báo cho server sau cùng và không chờ: đang mất mạng thì vẫn phải đăng xuất được. Không báo
    // được thì máy này còn nằm trong danh sách, và xoá được từ máy khác.
    if (token) api('/session', { method: 'DELETE', token }).catch(console.warn);
  },

  deleteAccount: async () => {
    // Ngược với đăng xuất: phải chờ server trả lời rồi mới quên ở máy này. Quên trước mà mất mạng
    // thì người dùng tưởng đã xoá xong, trong khi dữ liệu nằm lại trên server mãi mãi.
    await userApi<void>('/users', { method: 'DELETE' });
    await clearSession();
    set({ session: null });
    await inOrder(clearOwner);
  },

  expire: async (token) => {
    const session = get().session;
    // Câu trả lời 401 có thể về muộn, khi người dùng đã đăng nhập lại bằng token mới.
    if (session?.token !== token) return;
    const expired = { ...session, token: null };
    set({ session: expired });
    await writeSession(expired);
  },
}));

/** Đang đăng nhập và token còn dùng được. */
export function useSignedIn(): boolean {
  return useSession((state) => Boolean(state.session?.token));
}

/** Gọi API với tư cách người đang đăng nhập. */
export async function userApi<T>(
  path: string,
  options: { method?: 'GET' | 'POST' | 'DELETE'; body?: unknown } = {},
): Promise<T> {
  const { session, expire } = useSession.getState();
  if (!session?.token) throw new ApiError(401, 'Bạn chưa đăng nhập.');
  const { token } = session;

  try {
    return await api<T>(path, { ...options, token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) await expire(token);
    throw error;
  }
}
