import { useLocalSearchParams } from 'expo-router';

import { NotFound } from '@/components/not-found';
import { TransactionForm } from '@/components/transaction-form';
import { useTransactions } from '@/store/transactions';

export default function EditTransactionScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const transaction = useTransactions((state) => state.transactions.find((item) => item.id === id));
  const update = useTransactions((state) => state.update);

  if (!transaction) {
    return <NotFound message="Giao dịch này không còn tồn tại." />;
  }

  return <TransactionForm transaction={transaction} onSave={(draft) => update(id, draft)} />;
}
