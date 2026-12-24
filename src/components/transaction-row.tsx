import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { CATEGORIES } from '@/constants/categories';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { formatTime } from '@/lib/date';
import { formatSignedVnd } from '@/lib/format';
import type { Transaction } from '@/types/transaction';

type TransactionRowProps = {
  transaction: Transaction;
  /** Dòng chữ nhỏ bên dưới. Mặc định là danh mục và giờ. */
  caption?: string;
};

export function TransactionRow({ transaction, caption }: TransactionRowProps) {
  const colors = useColors();
  const category = CATEGORIES[transaction.categoryId];
  const isIncome = transaction.type === 'income';

  return (
    // `asChild` giống Slot của Radix: Link không tự vẽ gì, chỉ gắn onPress và role vào phần tử con.
    <Link href={{ pathname: '/transaction/[id]', params: { id: transaction.id } }} asChild>
      {/*
        Hiệu ứng nhấn đặt ở View bên trong, không đặt ở Pressable. Link trộn `style` của nó với
        style của con theo kiểu object, nên style dạng hàm ({ pressed }) => ... sẽ bị mất.
      */}
      <Pressable>
        {({ pressed }) => (
          <View style={[styles.row, pressed && styles.pressed]}>
            <View style={[styles.icon, { backgroundColor: colors.surface }]}>
              <AppIcon name={category.icon} color={colors.text} />
            </View>

            <View style={styles.content}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {/* Ghi chú không bắt buộc. Bỏ trống thì lấy tên danh mục làm tiêu đề. */}
                {transaction.note || category.label}
              </AppText>
              <AppText variant="caption" color="textMuted">
                {caption ?? `${category.label} · ${formatTime(new Date(transaction.occurredAt))}`}
              </AppText>
            </View>

            <AppText variant="amount" color={isIncome ? 'income' : 'text'}>
              {formatSignedVnd(transaction.type, transaction.amount)}
            </AppText>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm + Spacing.xs,
  },
  pressed: {
    opacity: 0.6,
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
