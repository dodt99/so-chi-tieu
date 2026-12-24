import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { TextButton } from '@/components/text-button';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

/** Hiện khi không mở được database. Không có màn hình này thì người dùng kẹt ở trang trắng. */
export function LoadError({ onRetry }: { onRetry: () => void }) {
  const colors = useColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppText variant="bodyStrong">Không mở được sổ</AppText>
      <AppText color="textMuted" style={styles.message}>
        Dữ liệu của bạn vẫn nằm trên máy. Hãy thử lại, hoặc khởi động lại điện thoại.
      </AppText>
      <TextButton label="Thử lại" onPress={onRetry} />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
  message: {
    textAlign: 'center',
  },
});
