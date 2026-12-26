import { Link } from 'expo-router';
import { Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { SwipeToDelete } from '@/components/swipe-to-delete';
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
  /** Có thì vuốt trái để xoá được. Trả về false nếu chưa xoá được. */
  onDelete?: () => Promise<boolean>;
};

export function TransactionRow({ transaction, caption, onDelete }: TransactionRowProps) {
  const colors = useColors();
  const category = CATEGORIES[transaction.categoryId];
  const isIncome = transaction.type === 'income';

  const row = (
    // `asChild` giống Slot của Radix: Link không tự vẽ gì, chỉ gắn onPress và role vào phần tử con.
    <Link href={{ pathname: '/transaction/[id]', params: { id: transaction.id } }} asChild>
      {/*
        Hiệu ứng nhấn đặt ở View bên trong, không đặt ở Pressable. Link trộn `style` của nó với
        style của con theo kiểu object, nên style dạng hàm ({ pressed }) => ... sẽ bị mất.
      */}
      <Pressable
        // Người dùng trình đọc màn hình không vuốt dòng được, vì vuốt ngang là cử chỉ của trình đọc.
        // Khai báo thêm hành động để họ xoá được ngay từ danh sách.
        {...(onDelete && {
          accessibilityActions: [{ name: 'delete', label: 'Xoá' }],
          onAccessibilityAction: onDelete,
        })}>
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

  if (!onDelete) return row;

  const inset = <View style={styles.inset}>{row}</View>;
  // Trình duyệt hiểu kéo một liên kết là kéo-thả, và giành mất cử chỉ. Bản web chỉ để xem nhanh,
  // nên ở đó xoá bằng nút trong form sửa.
  if (Platform.OS === 'web') return inset;
  return <SwipeToDelete onDelete={onDelete}>{inset}</SwipeToDelete>;
}

const styles = StyleSheet.create({
  inset: {
    paddingHorizontal: Spacing.md,
  },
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
