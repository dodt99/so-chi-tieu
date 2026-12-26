import * as SecureStore from 'expo-secure-store';

import type { Session } from '@/store/session';

/**
 * Token đăng nhập nằm trong Keychain của iOS, hoặc được mã hoá bằng khoá trong Keystore của
 * Android. Không cất chung với cài đặt trong kv-store: chỗ đó là file SQLite không mã hoá, và nằm
 * trong bản sao lưu của máy.
 *
 * Bản dành cho web nằm ở session-storage.web.ts.
 */
const KEY = 'session';

export async function readSession(): Promise<Session | null> {
  const saved = await SecureStore.getItemAsync(KEY);
  return saved ? JSON.parse(saved) : null;
}

export async function writeSession(session: Session): Promise<void> {
  await SecureStore.setItemAsync(KEY, JSON.stringify(session), {
    // Không đi theo bản sao lưu sang máy khác. Hai máy dùng chung một token thì trong danh sách
    // máy đã đăng nhập chỉ thấy một, và không đăng xuất riêng từng máy được.
    keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  });
}

export async function clearSession(): Promise<void> {
  await SecureStore.deleteItemAsync(KEY);
}
