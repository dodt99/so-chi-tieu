import { Link, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { HeaderButton } from '@/components/header-button';
import { NotFound } from '@/components/not-found';
import { ReceiptImage } from '@/components/receipt-image';
import { TransactionRow } from '@/components/transaction-row';
import { CATEGORIES } from '@/constants/categories';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useNow } from '@/hooks/use-now';
import { formatDayLabel, formatFullDate, formatTime } from '@/lib/date';
import { formatSignedVnd } from '@/lib/format';
import { receiptUri } from '@/lib/receipts';
import { useTransactions } from '@/store/transactions';

export default function TransactionScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const now = useNow();
  const transactions = useTransactions((state) => state.transactions);

  // Chỉ truyền `id` qua params rồi tự tìm dữ liệu, không truyền cả object giao dịch.
  // Params nằm trong URL nên chỉ chứa được chuỗi, và object sẽ cũ ngay khi giao dịch bị sửa.
  const { id } = useLocalSearchParams<{ id: string }>();
  const transaction = transactions.find((item) => item.id === id);

  // Xảy ra thật: người dùng mở deep link của một giao dịch đã bị xoá.
  if (!transaction) {
    return <NotFound message="Giao dịch này không còn tồn tại." />;
  }

  const category = CATEGORIES[transaction.categoryId];
  const date = new Date(transaction.occurredAt);
  const isIncome = transaction.type === 'income';
  const related = transactions.filter(
    (item) => item.categoryId === transaction.categoryId && item.id !== transaction.id,
  )
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt))
    .slice(0, 3);

  return (
    <>
      <Stack.Screen
        options={{
          headerRight: () => (
            <HeaderButton
              label="Sửa"
              onPress={() =>
                router.navigate({ pathname: '/transaction/[id]/edit', params: { id } })
              }
            />
          ),
        }}
      />
      <ScrollView
        // Thanh tiêu đề native đã lo phần trên. Không có thanh tab, nên phần dưới lại phải tự lo.
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <View style={styles.hero}>
          <View style={[styles.icon, { backgroundColor: colors.surface }]}>
            <AppIcon name={category.icon} color={colors.text} size={30} />
          </View>
          <AppText variant="bodyStrong" style={styles.center}>
            {transaction.note || category.label}
          </AppText>
          <AppText
            variant="amountLarge"
            color={isIncome ? 'income' : 'text'}
            numberOfLines={1}
            adjustsFontSizeToFit>
            {formatSignedVnd(transaction.type, transaction.amount)}
          </AppText>
        </View>

        <View style={[styles.card, { backgroundColor: colors.surface }]}>
          <Field label="Loại" value={isIncome ? 'Thu' : 'Chi'} />
          <Field label="Danh mục" value={category.label} />
          <Field label="Ngày" value={formatFullDate(date)} />
          <Field label="Giờ" value={formatTime(date)} />
        </View>

        {transaction.receipt && (
          <View style={styles.receipt}>
            <AppText variant="bodyStrong" role="heading">
              Ảnh hoá đơn
            </AppText>
            <Link href={{ pathname: '/transaction/[id]/receipt', params: { id } }} asChild>
              <Pressable aria-label="Xem trọn ảnh hoá đơn">
                <ReceiptImage
                  // Đổi ảnh khác ở màn hình sửa thì quên lỗi của ảnh cũ đi.
                  key={transaction.receipt}
                  uri={receiptUri(transaction.receipt)}
                  contentFit="cover"
                  style={styles.receiptImage}
                />
              </Pressable>
            </Link>
          </View>
        )}

        {related.length > 0 && (
          <View>
            <AppText variant="bodyStrong" role="heading">
              Cùng danh mục
            </AppText>
            {related.map((item) => {
              const itemDate = new Date(item.occurredAt);
              return (
                <TransactionRow
                  key={item.id}
                  transaction={item}
                  caption={`${formatDayLabel(itemDate, now)} · ${formatTime(itemDate)}`}
                />
              );
            })}
          </View>
        )}
      </ScrollView>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.field}>
      <AppText color="textMuted">{label}</AppText>
      <AppText variant="bodyStrong" style={styles.fieldValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  content: {
    gap: Spacing.lg,
    padding: Spacing.md,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.md,
  },
  icon: {
    width: 64,
    height: 64,
    borderRadius: Radius.lg,
    alignItems: 'center',
    justifyContent: 'center',
  },
  center: {
    textAlign: 'center',
  },
  card: {
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  receipt: {
    gap: Spacing.sm,
  },
  receiptImage: {
    height: 200,
    borderRadius: Radius.md,
  },
  field: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  fieldValue: {
    flexShrink: 1,
    textAlign: 'right',
  },
});
