import { inOrder } from '@/db/database';
import { selectSyncRequest } from '@/db/sync';
import { userApi } from '@/store/session';
import { useTransactions } from '@/store/transactions';
import type { SyncResponse } from '@/types/api';

/** Không được lớn hơn PAGE_SIZE của server. */
const BATCH_SIZE = 500;

/**
 * Một lần đồng bộ: gửi hàng đợi lên, nhận thay đổi của các máy khác về, lặp lại tới khi hết.
 *
 * Bị ngắt ở bất kỳ dòng nào cũng không sao. Hàng đợi chỉ vơi đi sau khi server đã trả lời, còn
 * server thì bỏ qua những gì gửi trùng, nên lần sau cứ làm lại từ đầu.
 */
export async function syncTransactions(userId: string): Promise<null> {
  let more = true;
  while (more) {
    const request = await inOrder(() => selectSyncRequest(BATCH_SIZE));
    const response = await userApi<SyncResponse>('/sync', { method: 'POST', body: request });
    await useTransactions.getState().applySync(userId, request.changes, response);

    more = response.hasMore || useTransactions.getState().pending > 0;
  }
  // TanStack Query không nhận undefined. Kết quả đã nằm trong SQLite nên không có gì để trả về.
  return null;
}
