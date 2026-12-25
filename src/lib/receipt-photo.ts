import {
  getCameraPermissionsAsync,
  launchCameraAsync,
  launchImageLibraryAsync,
  requestCameraPermissionsAsync,
  type ImagePickerOptions,
  type ImagePickerResult,
} from 'expo-image-picker';

import { ensurePermission } from '@/lib/permission';

const OPTIONS: ImagePickerOptions = {
  mediaTypes: ['images'],
  // Ảnh gốc từ máy ảnh nặng vài MB. Hoá đơn chỉ cần đọc được chữ, nén bớt cho đỡ tốn máy.
  quality: 0.5,
};

/** Mở máy ảnh của hệ điều hành. Trả về địa chỉ ảnh tạm, hoặc null nếu người dùng thôi không chụp. */
export async function takePhoto(): Promise<string | null> {
  const allowed = await ensurePermission({
    get: getCameraPermissionsAsync,
    request: requestCameraPermissionsAsync,
    blockedTitle: 'Chưa được dùng máy ảnh',
    blockedMessage: 'Bật quyền Máy ảnh trong Cài đặt để chụp hoá đơn.',
  });
  return allowed ? pickedUri(await launchCameraAsync(OPTIONS)) : null;
}

/**
 * Chọn ảnh có sẵn. Không cần xin quyền: khung chọn ảnh là của hệ điều hành, app chỉ nhận được
 * đúng tấm ảnh người dùng chọn chứ không xem được cả thư viện.
 */
export async function choosePhoto(): Promise<string | null> {
  return pickedUri(await launchImageLibraryAsync(OPTIONS));
}

function pickedUri(result: ImagePickerResult): string | null {
  return result.canceled ? null : result.assets[0].uri;
}
