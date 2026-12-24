import { useLocalSearchParams } from 'expo-router';

import { NotFound } from '@/components/not-found';
import { TransactionForm } from '@/components/transaction-form';
import { toMonthKey } from '@/lib/date';
import { useMonthStore } from '@/store/month';
import { useTransactions } from '@/store/transactions';

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const transaction = useTransactions((state) => state.transactions.find((item) => item.id === id));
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
