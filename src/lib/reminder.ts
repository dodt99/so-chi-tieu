import {
  AndroidImportance,
  cancelScheduledNotificationAsync,
  getPermissionsAsync,
  requestPermissionsAsync,
  SchedulableTriggerInputTypes,
  scheduleNotificationAsync,
  setNotificationChannelAsync,
} from 'expo-notifications';
import { Platform } from 'react-native';

import { ensurePermission } from '@/lib/permission';

/**
 * Đây là thông báo CỤC BỘ: app giao lịch cho hệ điều hành rồi thôi, không cần server, không cần
 * mạng, app có đang tắt cũng vẫn báo. Khác với push notification, thứ được gửi từ server.
 */
const REMINDER_ID = 'daily-reminder';

/** Android chia thông báo thành kênh, để người dùng tắt riêng từng loại trong Cài đặt. */
const CHANNEL_ID = 'reminder';

const CONTENT = {
  title: 'Hôm nay bạn tiêu gì?',
  body: 'Ghi lại trước khi quên.',
  data: { kind: 'reminder' },
};

export async function allowReminders(): Promise<boolean> {
  if (Platform.OS === 'android') {
    // Từ Android 13, hộp thoại xin quyền chỉ hiện ra khi app đã có ít nhất một kênh.
    await setNotificationChannelAsync(CHANNEL_ID, {
      name: 'Nhắc ghi chép',
      importance: AndroidImportance.DEFAULT,
    });
  }

  return ensurePermission({
    get: getPermissionsAsync,
    request: requestPermissionsAsync,
    blockedTitle: 'Chưa được gửi thông báo',
    blockedMessage: 'Bật quyền Thông báo trong Cài đặt để nhận lời nhắc.',
  });
}

/** Quyền có thể bị tắt trong Cài đặt bất cứ lúc nào mà app không được báo, nên phải tự hỏi lại. */
export async function canNotify(): Promise<boolean> {
  return (await getPermissionsAsync()).granted;
}

/** Đặt lịch nhắc mỗi ngày. Cùng một mã thì lịch mới thay lịch cũ, gọi lại bao nhiêu lần cũng được. */
export async function scheduleReminder(time: number) {
  await scheduleNotificationAsync({
    identifier: REMINDER_ID,
    content: CONTENT,
    trigger: {
      type: SchedulableTriggerInputTypes.DAILY,
      hour: Math.floor(time / 60),
      minute: time % 60,
      channelId: CHANNEL_ID,
    },
  });
}

export async function cancelReminder() {
  await cancelScheduledNotificationAsync(REMINDER_ID);
}

/** Chỉ để thử trong lúc phát triển, khỏi phải ngồi chờ tới tối. */
export async function sendTestReminder() {
  await scheduleNotificationAsync({
    content: CONTENT,
    trigger: {
      type: SchedulableTriggerInputTypes.TIME_INTERVAL,
      seconds: 5,
      channelId: CHANNEL_ID,
    },
  });
}
