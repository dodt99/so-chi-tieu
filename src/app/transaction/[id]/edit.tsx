import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';

import { NotFound } from '@/components/not-found';
import { TransactionForm } from '@/components/transaction-form';
import { toMonthKey } from '@/lib/date';
import { useMonthStore } from '@/store/month';
import { useTransactions } from '@/store/transactions';

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  // Chụp lại lúc mở form, không theo dõi tiếp. Máy khác có thể xoá giao dịch này đúng lúc bạn đang
  // gõ dở, theo dõi thì form biến mất cùng những gì vừa nhập. Bấm Lưu là giao dịch có trở lại.
  const [transaction] = useState(() =>
    useTransactions.getState().transactions.find((item) => item.id === id),
  );
  const update = useTransactions((state) => state.update);
  const remove = useTransactions((state) => state.remove);
  const selectMonth = useMonthStore((state) => state.select);

  if (!transaction) {
    return <NotFound message="Giao dịch này không còn tồn tại." />;
  }

  return (
    <TransactionForm
      transaction={transaction}
      onSave={async (draft) => {
        await update(id, draft);
        selectMonth(toMonthKey(new Date(draft.occurredAt)));
      }}
      onDelete={() => remove(id)}
    />
  );
}
