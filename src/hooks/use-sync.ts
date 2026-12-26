import { onlineManager, queryOptions, useQuery, useQueryClient } from '@tanstack/react-query';
import { useEffect, useSyncExternalStore } from 'react';

import { syncTransactions } from '@/lib/sync';
import { useSession } from '@/store/session';
import { useTransactions } from '@/store/transactions';

/** Khi app đang mở, cứ chừng này lại hỏi server xem các máy khác có gì mới. */
const INTERVAL_MS = 30_000;
/** Đợi người dùng thao tác xong rồi mới gửi, để thêm liền ba giao dịch chỉ tốn một request. */
const DEBOUNCE_MS = 1_000;

const syncQuery = (userId: string) =>
  queryOptions({ queryKey: ['sync', userId], queryFn: () => syncTransactions(userId) });

/**
 * Trạng thái của việc đồng bộ. Dùng ở nhiều nơi cùng lúc cũng chỉ có một lần chạy, vì chung key.
 *
 * Bình thường useQuery giữ dữ liệu của server. Ở đây dữ liệu nằm trong SQLite, còn useQuery chỉ
 * làm người hẹn giờ: khi nào chạy, thử lại ra sao, đang chờ mạng hay đang lỗi.
 */
export function useSync(refetchInterval?: number) {
  const session = useSession((state) => state.session);

  return useQuery({
    ...syncQuery(session?.user.id ?? ''),
    enabled: Boolean(session?.token),
    refetchInterval,
  });
}

/** Tự đồng bộ suốt lúc app mở. Chỉ gọi một lần, ở layout gốc. */
export function useAutoSync() {
  const { refetch, isEnabled } = useSync(INTERVAL_MS);
  const transactions = useTransactions((state) => state.transactions);
  const pending = useTransactions((state) => state.pending);

  useEffect(() => {
    if (!isEnabled || pending === 0) return;
    // cancelRefetch: false là "đang chạy dở thì thôi". Mặc định nó bỏ lần đang chạy để chạy lần
    // mới, trong khi request cũ thì đã gửi đi rồi.
    const timer = setTimeout(() => refetch({ cancelRefetch: false }), DEBOUNCE_MS);
    return () => clearTimeout(timer);
    // `transactions` có mặt ở đây để sửa cùng một giao dịch hai lần vẫn tính là có thay đổi, dù
    // `pending` vẫn là 1.
  }, [isEnabled, pending, transactions, refetch]);
}

/**
 * Đồng bộ theo lệnh của người dùng: thử đúng một lần rồi báo kết quả. Tự thử lại ba lần như bình
 * thường thì họ phải chờ mươi giây mới biết là hỏng.
 */
export function useSyncNow() {
  const queryClient = useQueryClient();
  const userId = useSession((state) => state.session?.user.id ?? '');
  return () => queryClient.fetchQuery({ ...syncQuery(userId), retry: false });
}

/** Máy có đang nối mạng không. Có mạng chưa chắc đã tới được server. */
export function useOnline(): boolean {
  return useSyncExternalStore(
    (onChange) => onlineManager.subscribe(onChange),
    () => onlineManager.isOnline(),
    () => true,
  );
}
