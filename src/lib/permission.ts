import { Linking } from 'react-native';

import { confirm } from '@/lib/confirm';

type Permission = { granted: boolean; canAskAgain: boolean };

type PermissionRequest = {
  get: () => Promise<Permission>;
  request: () => Promise<Permission>;
  /** Nói với người dùng khi máy không cho hỏi nữa. */
  blockedTitle: string;
  blockedMessage: string;
};

/**
 * Xin một quyền của máy, trả về true nếu được phép dùng.
 *
 * Khác trình duyệt ở chỗ hộp thoại xin quyền là của hiếm: iOS chỉ hiện đúng một lần, Android ngừng
 * hiện sau hai lần từ chối. Từ đó trở đi gọi request() không có gì hiện ra, nó chỉ trả lời ngay là
 * "không". Đường duy nhất còn lại là người dùng tự bật trong Cài đặt của máy.
 *
 * Vì vậy chỉ gọi hàm này khi người dùng vừa bấm đúng tính năng cần tới quyền, đừng gọi lúc mở app.
 */
export async function ensurePermission({
  get,
  request,
  blockedTitle,
  blockedMessage,
}: PermissionRequest): Promise<boolean> {
  const current = await get();
  if (current.granted) return true;

  if (current.canAskAgain) {
    // Vừa bấm "Không cho phép" xong thì họ biết mình đang làm gì. Đừng hiện thêm hộp thoại nài nỉ.
    return (await request()).granted;
  }

  confirm({
    title: blockedTitle,
    message: blockedMessage,
    cancelLabel: 'Để sau',
    confirmLabel: 'Mở Cài đặt',
    destructive: false,
    onConfirm: () => Linking.openSettings(),
  });
  return false;
}
