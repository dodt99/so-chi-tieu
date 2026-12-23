import { useEffect, useState } from 'react';
import { AppState, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/app-text';
import { BalanceCard } from '@/components/balance-card';
import { FilterBar, type Filter } from '@/components/filter-bar';
import { TransactionRow } from '@/components/transaction-row';
import { Spacing } from '@/constants/theme';
import { MOCK_TRANSACTIONS } from '@/data/mock-transactions';
import { useColors } from '@/hooks/use-colors';
import { formatDayLabel } from '@/lib/date';
import { formatVnd } from '@/lib/format';
import { groupByDay, summarize } from '@/lib/transactions';

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const [filter, setFilter] = useState<Filter>('all');

  const [now, setNow] = useState(() => new Date());

  // App mobile không đóng khi người dùng rời đi, chỉ chuyển xuống nền. Cập nhật lại giờ khi
  // app quay lại màn hình, nếu không sáng hôm sau "Hôm nay" vẫn là ngày hôm qua.
  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => subscription.remove();
  }, []);

  // Không cần useMemo: React Compiler đang bật (app.json > experiments.reactCompiler)
  // và tự ghi nhớ các phép tính bên dưới.
  const summary = summarize(MOCK_TRANSACTIONS);
  const visible =
    filter === 'all' ? MOCK_TRANSACTIONS : MOCK_TRANSACTIONS.filter((t) => t.type === filter);
  const sections = groupByDay(visible);

  return (
    // Tai thỏ và thanh trạng thái đè lên app. Đẩy cả danh sách xuống dưới chúng,
    // nhờ vậy tiêu đề ngày khi dính lại sẽ dính ngay dưới thanh trạng thái.
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <SectionList
        sections={sections}
        keyExtractor={(transaction) => transaction.id}
        renderItem={({ item }) => <TransactionRow transaction={item} />}
        renderSectionHeader={({ section }) => (
          <View style={[styles.sectionHeader, { backgroundColor: colors.background }]}>
            <AppText variant="bodyStrong" role="heading">
              {formatDayLabel(section.date, now)}
            </AppText>
            <AppText variant="caption" color="textMuted">
              {formatVnd(section.net)}
            </AppText>
          </View>
        )}
        // Mặc định iOS dính, Android không. Ghi rõ để hai bên giống nhau.
        stickySectionHeadersEnabled
        ItemSeparatorComponent={Separator}
        ListHeaderComponent={
          <View style={styles.header}>
            <AppText variant="title" role="heading">
              Sổ Chi Tiêu
            </AppText>
            <BalanceCard {...summary} />
            <FilterBar value={filter} onChange={setFilter} />
          </View>
        }
        ListEmptyComponent={
          <AppText color="textMuted" style={styles.empty}>
            Chưa có giao dịch nào.
          </AppText>
        }
        // `style` là khung nhìn, `contentContainerStyle` là phần nội dung cuộn bên trong.
        // Cộng insets.bottom vào nội dung để dòng cuối không bị thanh Home che, mà lúc cuộn
        // danh sách vẫn chạy tràn xuống sát mép dưới.
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}
      />
    </View>
  );
}

function Separator() {
  const colors = useColors();
  return <View style={[styles.separator, { backgroundColor: colors.border }]} />;
}

const styles = StyleSheet.create({
  screen: {
    // Thay cho height: 100vh. Phần tử gốc đã cao bằng màn hình, flex: 1 là lấp đầy nó.
    flex: 1,
  },
  content: {
    paddingHorizontal: Spacing.md,
  },
  header: {
    gap: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
  },
  separator: {
    // Nét mảnh nhất màn hình vẽ được (1 pixel vật lý). borderWidth: 1 trên máy 3x là 3 pixel.
    height: StyleSheet.hairlineWidth,
    // Thụt vào cho thẳng với chữ: icon 44 + khoảng cách 16.
    marginLeft: 44 + Spacing.md,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.xl,
  },
});
