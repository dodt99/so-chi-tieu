import { TransactionForm } from '@/components/transaction-form';
import { useTransactions } from '@/store/transactions';

/** Route tĩnh luôn được ưu tiên hơn route động: /transaction/new vào đây chứ không vào [id].tsx. */
export default function NewTransactionScreen() {
  const add = useTransactions((state) => state.add);

  return <TransactionForm onSave={add} />;
}
