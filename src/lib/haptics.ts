import {
  AndroidHaptics,
  NotificationFeedbackType,
  notificationAsync,
  performAndroidHapticsAsync,
  selectionAsync,
} from 'expo-haptics';
import { Platform } from 'react-native';

/**
 * Rung là phần phụ, nên không chờ và cũng không báo lỗi. Android đời cũ không có đủ mọi kiểu rung,
 * iPhone thì không rung khi đang tiết kiệm pin.
 */
function play(ios: () => Promise<void>, android: AndroidHaptics) {
  // Android có bộ kiểu rung riêng của hệ thống, êm hơn hẳn kiểu bật thẳng mô tơ rung.
  const haptic = Platform.OS === 'android' ? performAndroidHapticsAsync(android) : ios();
  haptic.catch(() => {});
}

/** Một tiếng "tách" nhẹ: ngón tay vừa đi qua một mốc. */
export function tick() {
  play(selectionAsync, AndroidHaptics.Clock_Tick);
}

export function success() {
  play(() => notificationAsync(NotificationFeedbackType.Success), AndroidHaptics.Confirm);
}

export function failure() {
  play(() => notificationAsync(NotificationFeedbackType.Error), AndroidHaptics.Reject);
}
