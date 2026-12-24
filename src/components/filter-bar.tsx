import { ChoiceBar, type Choice } from '@/components/choice-bar';
import type { TransactionType } from '@/types/transaction';

export type Filter = 'all' | TransactionType;

const CHOICES: Choice<Filter>[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'expense', label: 'Chi' },
  { value: 'income', label: 'Thu' },
];

type FilterBarProps = {
  value: Filter;
  onChange: (value: Filter) => void;
};

export function FilterBar(props: FilterBarProps) {
  return <ChoiceBar label="Lọc giao dịch" choices={CHOICES} {...props} />;
}
