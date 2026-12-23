import { SymbolView } from 'expo-symbols';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { CATEGORIES } from '@/constants/categories';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { formatTime } from '@/lib/date';
import { formatSignedVnd } from '@/lib/format';
import type { Transaction } from '@/types/transaction';

export function TransactionRow({ transaction }: { transaction: Transaction }) {
  const colors = useColors();
  const category = CATEGORIES[transaction.categoryId];
  const isIncome = transaction.type === 'income';

  return (
    // `accessible` gộp cả dòng thành một điểm dừng, trình đọc màn hình đọc liền mạch
    // thay vì bắt người dùng vuốt qua từng mẩu chữ.
    <View accessible style={styles.row}>
      <View style={[styles.icon, { backgroundColor: colors.surface }]}>
        <SymbolView name={category.icon} size={22} tintColor={colors.text} />
      </View>

      <View style={styles.content}>
        <AppText variant="bodyStrong" numberOfLines={1}>
          {transaction.note}
        </AppText>
        <AppText variant="caption" color="textMuted">
          {category.label} · {formatTime(new Date(transaction.occurredAt))}
        </AppText>
      </View>

      <AppText variant="amount" color={isIncome ? 'income' : 'text'}>
        {formatSignedVnd(transaction.type, transaction.amount)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm + Spacing.xs,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: Radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    // Chiếm phần còn lại và được phép co, để ghi chú dài bị cắt "..." thay vì đẩy số tiền ra ngoài.
    flex: 1,
  },
});
