import { useEffect, useState } from 'react';

import { pruneReceipts } from '@/lib/receipts';
import { scheduleReminder } from '@/lib/reminder';
import { useLock } from '@/store/lock';
import { useSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { useTransactions } from '@/store/transactions';

type Status = 'loading' | 'ready' | 'error';

/**
 * Mọi thứ phải xong trước khi app hiện ra: giao dịch, cài đặt, phiên đăng nhập, và khoá nếu đang
 * bật. Tất cả đều nằm trên máy. Không chờ mạng ở đây, nếu không thì lúc mất mạng là không mở được
 * app.
 */
async function loadApp() {
  // Lần lượt, không dùng Promise.all. Đây là hai file database khác nhau, và bản web của expo-sqlite
  // bị lẫn hai kết nối với nhau khi mở cùng một lúc.
  await useTransactions.getState().load();
  await useSettings.getState().load();
  await useSession.getState().load();

  const { lockEnabled, reminderEnabled, reminderTime } = useSettings.getState().settings;
  if (lockEnabled) useLock.getState().lock();

  // Lịch nhắc do hệ điều hành giữ và có thể mất mà app không biết, ví dụ khi chuyển sang máy mới
  // hay khi app bị buộc dừng trên Android. Đặt lại mỗi lần mở app là chắc nhất.
  if (reminderEnabled) scheduleReminder(reminderTime).catch(console.warn);

  // Chỉ dọn ảnh khi CHẮC CHẮN đã đọc được giao dịch. Đọc hỏng mà vẫn chạy tới đây thì danh sách
  // rỗng, và mọi ảnh hoá đơn đều bị coi là thừa.
  try {
    const { transactions } = useTransactions.getState();
    pruneReceipts(new Set(transactions.flatMap(({ receipt }) => receipt ?? [])));
  } catch (error) {
    // Còn sót vài file thừa thì cũng không sao, đừng vì thế mà không cho mở app.
    console.warn(error);
  }
}

export function useLoadApp() {
  const [status, setStatus] = useState<Status>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    loadApp().then(
      () => setStatus('ready'),
      (error) => {
        console.error(error);
        setStatus('error');
      },
    );
  }, [attempt]);

  const retry = () => {
    setStatus('loading');
    setAttempt((current) => current + 1);
  };

  return { status, retry };
}
