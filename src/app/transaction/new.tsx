import { TransactionForm } from '@/components/transaction-form';
import { toMonthKey } from '@/lib/date';
import { useMonthStore } from '@/store/month';
import { useTransactions } from '@/store/transactions';

/** Route tĩnh luôn được ưu tiên hơn route động: /transaction/new vào đây chứ không vào [id].tsx. */
export default function NewTransactionScreen() {
  const add = useTransactions((state) => state.add);
  const selectMonth = useMonthStore((state) => state.select);

  return (
    <TransactionForm
      onSave={async (draft) => {
        await add(draft);
        // Đang xem tháng 10 mà ghi khoản của hôm nay thì chuyển về tháng này,
        // nếu không người dùng quay lại danh sách và tưởng là chưa lưu.
        selectMonth(toMonthKey(new Date(draft.occurredAt)));
      }}
    />
  );
}
