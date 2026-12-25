import { Alert, Platform } from 'react-native';

import { failure } from '@/lib/haptics';

type ConfirmOptions = {
  title: string;
  message: string;
  cancelLabel: string;
  confirmLabel: string;
  /** Hành động làm mất dữ liệu thì tô đỏ. Mặc định là có. */
  destructive?: boolean;
  onConfirm: () => void;
};

/**
 * Hộp thoại hỏi lại của hệ điều hành. Khác window.confirm() ở chỗ không chặn code đang chạy:
 * hàm trả về ngay, câu trả lời đến sau qua `onPress`.
 */
export function confirm({
  title,
  message,
  cancelLabel,
  confirmLabel,
  destructive = true,
  onConfirm,
}: ConfirmOptions) {
  // Bản web của Alert là một hàm rỗng, gọi vào không có gì hiện ra.
  if (Platform.OS === 'web') {
    if (window.confirm(`${title}\n${message}`)) onConfirm();
    return;
  }

  Alert.alert(title, message, [
    { text: cancelLabel, style: 'cancel' },
    // iOS tô đỏ nút "destructive". Android bỏ qua style này.
    { text: confirmLabel, style: destructive ? 'destructive' : 'default', onPress: onConfirm },
  ]);
}

/** Thông báo chỉ có một nút đóng, dùng khi một thao tác thất bại. */
export function showError(title: string, message: string) {
  failure();

  if (Platform.OS === 'web') {
    window.alert(`${title}\n${message}`);
    return;
  }

  Alert.alert(title, message);
}
