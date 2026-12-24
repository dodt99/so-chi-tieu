import { Link } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { useReducedMotion } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { DailyChart } from '@/components/daily-chart';
import { MonthStepper } from '@/components/month-stepper';
import { CATEGORIES } from '@/constants/categories';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { formatVnd } from '@/lib/format';
import {
  expensesByCategory,
  expensesByDay,
  inMonth,
  summarize,
  type CategoryTotal,
} from '@/lib/transactions';
import { useMonth } from '@/store/month';
import { useTransactions } from '@/store/transactions';

export default function StatsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();

  // Tính tổng ở đây, đừng tính bên trong selector: selector trả về mảng mới mỗi lần gọi
  // sẽ làm Zustand tưởng dữ liệu luôn thay đổi và render lại vô tận.
  const transactions = useTransactions((state) => state.transactions);
  const month = useMonth();
  const monthly = inMonth(transactions, month);
  const totals = expensesByCategory(monthly);
  const { expense } = summarize(monthly);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      {/* Tối đa vài danh mục nên ScrollView là đủ, không cần FlatList. */}
      <ScrollView contentContainerStyle={styles.content}>
        <AppText variant="title" role="heading">
          Thống kê
        </AppText>
        <MonthStepper />
        {expense > 0 && (
          <View style={[styles.card, { backgroundColor: colors.surface }]}>
            <View>
              <AppText variant="caption" color="textMuted">
                Tổng chi tháng {Number(month.slice(5))}
              </AppText>
              <AppText variant="amountLarge" numberOfLines={1} adjustsFontSizeToFit>
                {formatVnd(expense)}
              </AppText>
            </View>
            {/* key: sang tháng khác là một biểu đồ mới, bỏ ngày đang chọn và mọc cột lại từ đầu. */}
            <DailyChart key={month} month={month} totals={expensesByDay(monthly, month)} />
          </View>
        )}
        <AppText color="textMuted">
          {totals.length > 0
            ? 'Chi theo danh mục. Chạm để xem giao dịch.'
            : 'Tháng này chưa có khoản chi nào.'}
        </AppText>
        {totals.map((item) => (
          <CategoryBar key={item.categoryId} {...item} />
        ))}
      </ScrollView>
    </View>
  );
}

function CategoryBar({ categoryId, total, ratio }: CategoryTotal) {
  const colors = useColors();
  const { label, icon } = CATEGORIES[categoryId];
  const reducedMotion = useReducedMotion();

  return (
    // Link tới một tab khác: Expo Router tự chuyển tab chứ không chồng thêm màn hình.
    <Link href={{ pathname: '/', params: { category: categoryId } }} asChild>
      <Pressable>
        {({ pressed }) => (
          <View
            style={[
              styles.card,
              { backgroundColor: colors.surface, opacity: pressed ? 0.7 : 1 },
            ]}>
            <View style={styles.cardRow}>
              <AppIcon name={icon} color={colors.text} />
              <AppText variant="bodyStrong" style={styles.label}>
                {label}
              </AppText>
              <AppText variant="amount">{formatVnd(total)}</AppText>
            </View>
            <View style={[styles.track, { backgroundColor: colors.border }]}>
              {/* Phần trăm phải viết dạng chuỗi. Số trần luôn được hiểu là dp. */}
              <Animated.View
                style={[
                  styles.fill,
                  {
                    backgroundColor: colors.income,
                    width: `${ratio * 100}%`,
                    // Như CSS. Reanimated không tự tắt transition khi người dùng bật "Giảm chuyển
                    // động" trong Cài đặt, phải tự làm. withTiming và withSpring thì tự tắt.
                    transitionProperty: 'width',
                    transitionDuration: reducedMotion ? 0 : 300,
                  },
                ]}
              />
            </View>
            <AppText variant="caption" color="textMuted">
              {Math.round(ratio * 100)}% tổng chi
            </AppText>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  content: {
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.lg,
  },
  card: {
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.md,
  },
  cardRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  label: {
    flex: 1,
  },
  track: {
    height: 6,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
});
