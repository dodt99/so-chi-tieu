import {
  authenticateAsync,
  getEnrolledLevelAsync,
  SecurityLevel,
} from 'expo-local-authentication';

/** Máy này có đặt mật mã, vân tay hoặc khuôn mặt không. Trên web luôn là không. */
export async function hasDeviceLock(): Promise<boolean> {
  return (await getEnrolledLevelAsync()) !== SecurityLevel.NONE;
}

/**
 * Nhờ hệ điều hành kiểm tra người đang cầm máy có phải chủ máy không.
 *
 * App chỉ nhận về đúng hoặc sai, không bao giờ thấy vân tay hay khuôn mặt. Quét không được thì
 * hệ điều hành tự chuyển sang hỏi mật mã của máy.
 */
export async function verifyOwner(reason: string): Promise<boolean> {
  const result = await authenticateAsync({ promptMessage: reason, cancelLabel: 'Huỷ' });
  return result.success;
}
