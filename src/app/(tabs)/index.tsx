import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { RefreshControl, SectionList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ADD_BUTTON_SPACE, AddButton } from '@/components/add-button';
import { AppText } from '@/components/app-text';
import { BalanceCard } from '@/components/balance-card';
import { CategoryButton } from '@/components/category-button';
import { EmptyLedger } from '@/components/empty-ledger';
import { FilterBar, type Filter } from '@/components/filter-bar';
import { MonthStepper } from '@/components/month-stepper';
import { TransactionRow } from '@/components/transaction-row';
import { UndoBar } from '@/components/undo-bar';
import { CATEGORIES, isCategoryId } from '@/constants/categories';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useNow } from '@/hooks/use-now';
import { useOnline, useSyncNow } from '@/hooks/use-sync';
import { ApiError } from '@/lib/api';
import { showError } from '@/lib/confirm';
import { formatDayLabel } from '@/lib/date';
import { formatVnd } from '@/lib/format';
import { groupByDay, inMonth, summarize } from '@/lib/transactions';
import { useMonth } from '@/store/month';
import { useSignedIn } from '@/store/session';
import { useTransactions } from '@/store/transactions';
import type { Transaction } from '@/types/transaction';

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const now = useNow();
  const transactions = useTransactions((state) => state.transactions);
  const remove = useTransactions((state) => state.remove);
  const restore = useTransactions((state) => state.restore);
  const [deleted, setDeleted] = useState<Transaction | null>(null);
  const signedIn = useSignedIn();
  const pull = usePullToSync();

  // Ba bộ lọc, ba chỗ cất:
  // - Thu/Chi chỉ màn hình này quan tâm, nên là state bình thường.
  // - Danh mục do màn hình khác chọn giúp (modal, tab Thống kê), nên nằm trong params của URL.
  // - Tháng thì cả hai tab cùng đọc và cùng đổi, nên nằm trong store.
  const [filter, setFilter] = useState<Filter>('all');
  const params = useLocalSearchParams<{ category?: string }>();
  const categoryId = isCategoryId(params.category) ? params.category : null;
  const month = useMonth();

  // Không cần useMemo: React Compiler đang bật (app.json > experiments.reactCompiler)
  // và tự ghi nhớ các phép tính bên dưới.
  const { balance } = summarize(transactions);
  const monthly = inMonth(transactions, month);
  const { income, expense } = summarize(monthly);
  const visible = monthly.filter(
    (transaction) =>
      (filter === 'all' || transaction.type === filter) &&
      (categoryId === null || transaction.categoryId === categoryId),
  );
  const sections = groupByDay(visible);

  // Xoá thật ngay, rồi cho 5 giây để đổi ý. Hộp hỏi lại sau mỗi lần vuốt thì quá phiền, còn đợi
  // hết 5 giây mới xoá thì app bị tắt giữa chừng là dòng đó hiện lại.
  const deleteRow = async (transaction: Transaction) => {
    try {
      await remove(transaction.id);
    } catch (error) {
      console.error(error);
      showError('Chưa xoá được', 'Giao dịch vẫn còn trong sổ. Hãy thử lại.');
      return false;
    }
    setDeleted(transaction);
    return true;
  };

  const undo = async (transaction: Transaction) => {
    setDeleted(null);
    try {
      await restore(transaction);
    } catch (error) {
      console.error(error);
      // Cho hiện lại thanh Hoàn tác để còn thử được lần nữa.
      setDeleted(transaction);
      showError('Chưa khôi phục được', 'Hãy bấm Hoàn tác lần nữa.');
    }
  };

  return (
    // Tai thỏ và thanh trạng thái đè lên app. Đẩy cả danh sách xuống dưới chúng,
    // nhờ vậy tiêu đề ngày khi dính lại sẽ dính ngay dưới thanh trạng thái.
    <View style={[styles.screen, { backgroundColor: colors.background, paddingTop: insets.top }]}>
      <SectionList
        sections={sections}
        keyExtractor={(transaction) => transaction.id}
        renderItem={({ item }) => (
          <TransactionRow transaction={item} onDelete={() => deleteRow(item)} />
        )}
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
            <View style={styles.titleRow}>
              <AppText variant="title" role="heading" style={styles.title}>
                Sổ Chi Tiêu
              </AppText>
              <CategoryButton categoryId={categoryId} />
            </View>
            <BalanceCard balance={balance} income={income} expense={expense} month={month} />
            <MonthStepper />
            <FilterBar value={filter} onChange={setFilter} />
          </View>
        }
        ListEmptyComponent={
          transactions.length === 0 ? (
            <EmptyLedger />
          ) : (
            <AppText color="textMuted" style={styles.empty}>
              {monthly.length === 0
                ? 'Tháng này chưa có giao dịch nào.'
                : 'Không có giao dịch nào khớp bộ lọc.'}
            </AppText>
          )
        }
        // Phần 1 cộng thêm insets.bottom ở đây để tránh thanh Home. Giờ thanh tab nằm dưới cùng
        // và đã tự chừa chỗ đó, cộng nữa sẽ thừa một khoảng trống.
        contentContainerStyle={styles.content}
        // Kéo xuống để tải lại: thao tác ai dùng điện thoại cũng quen, trên web không có. Chưa đăng
        // nhập thì không có gì để tải.
        refreshControl={
          signedIn ? (
            <RefreshControl
              refreshing={pull.refreshing}
              onRefresh={pull.refresh}
              tintColor={colors.textMuted}
            />
          ) : undefined
        }
      />
      <AddButton />
      {deleted && (
        <UndoBar
          // Xoá tiếp dòng khác thì coi như một thanh mới, đếm lại từ đầu.
          key={deleted.id}
          message={`Đã xoá “${deleted.note || CATEGORIES[deleted.categoryId].label}”`}
          onUndo={() => undo(deleted)}
          onDismiss={() => setDeleted(null)}
        />
      )}
    </View>
  );
}

function usePullToSync() {
  const syncNow = useSyncNow();
  const online = useOnline();
  // Vòng xoay chỉ hiện khi người dùng tự kéo. Nối nó với isFetching thì cứ 30 giây danh sách lại
  // tụt xuống một lần.
  const [refreshing, setRefreshing] = useState(false);

  const refresh = async () => {
    if (!online) {
      showError('Đang không có mạng', 'Sổ sẽ tự đồng bộ khi có mạng trở lại.');
      return;
    }
    setRefreshing(true);
    try {
      await syncNow();
    } catch (error) {
      showError(
        'Chưa đồng bộ được',
        error instanceof ApiError ? error.message : 'Hãy thử lại sau.',
      );
    }
    setRefreshing(false);
  };

  return { refresh, refreshing };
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
    // Không đặt lề ngang ở đây mà để từng phần tự lo: dòng giao dịch phải trải hết bề ngang thì
    // lúc vuốt mới trượt ra tới mép màn hình.
    paddingBottom: ADD_BUTTON_SPACE,
  },
  header: {
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.sm,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  title: {
    flexShrink: 1,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  separator: {
    // Nét mảnh nhất màn hình vẽ được (1 pixel vật lý). borderWidth: 1 trên máy 3x là 3 pixel.
    height: StyleSheet.hairlineWidth,
    // Thụt vào cho thẳng với chữ: lề 16 + icon 44 + khoảng cách 16.
    marginLeft: Spacing.md + 44 + Spacing.md,
    marginRight: Spacing.md,
  },
  empty: {
    textAlign: 'center',
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
});
