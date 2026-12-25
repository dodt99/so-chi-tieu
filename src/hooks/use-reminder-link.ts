import {
  addNotificationResponseReceivedListener,
  clearLastNotificationResponse,
  getLastNotificationResponse,
} from 'expo-notifications';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useLock } from '@/store/lock';

/** Chạm vào lời nhắc thì mở thẳng form thêm giao dịch. */
export function useReminderLink() {
  const router = useRouter();
  const locked = useLock((state) => state.locked);

  useEffect(() => {
    // Đang khoá thì chờ. Form tự bật bàn phím khi mở, và bàn phím sẽ đè lên màn hình khoá.
    if (Platform.OS === 'web' || locked) return;

    const open = () => {
      const response = getLastNotificationResponse();
      if (!response) return;
      // Hệ thống nhớ lần chạm cuối cho tới khi được bảo quên. Không xoá thì mỗi lần mở khoá
      // form lại hiện ra.
      clearLastNotificationResponse();
      if (response.notification.request.content.data?.kind === 'reminder') {
        router.navigate('/transaction/new');
      }
    };

    // Hai trường hợp: app đang tắt và được mở lên nhờ lần chạm này, hoặc app vẫn đang chạy.
    open();
    const subscription = addNotificationResponseReceivedListener(open);
    return () => subscription.remove();
  }, [locked, router]);
}
