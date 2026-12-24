import { useRef } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { TextButton } from '@/components/text-button';
import { Spacing } from '@/constants/theme';
import { showError } from '@/lib/confirm';
import { useTransactions } from '@/store/transactions';

/** Lần đầu mở app. Trang trống thì phải chỉ cho người dùng làm gì tiếp theo. */
export function EmptyLedger() {
  const addSamples = useTransactions((state) => state.addSamples);
  const startedRef = useRef(false);

  const start = async () => {
    // Cùng lý do với nút Lưu trong form: chạm hai lần không được thêm hai lần.
    if (startedRef.current) return;
    startedRef.current = true;

    try {
      await addSamples();
    } catch (error) {
      console.error(error);
      startedRef.current = false;
      showError('Chưa thêm được dữ liệu mẫu', 'Bạn hãy thử lại.');
    }
  };

  return (
    <View style={styles.container}>
      <AppText variant="bodyStrong">Sổ còn trống</AppText>
      <AppText color="textMuted" style={styles.message}>
        Bấm nút + để ghi giao dịch đầu tiên, hoặc thêm dữ liệu mẫu để xem thử.
      </AppText>
      <TextButton label="Thêm dữ liệu mẫu" onPress={start} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingVertical: Spacing.xl,
    paddingHorizontal: Spacing.md,
  },
  message: {
    textAlign: 'center',
  },
});
