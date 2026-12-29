import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { TextButton } from '@/components/text-button';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

type ErrorScreenProps = {
  title: string;
  message: string;
  onRetry: () => void;
};

/** Hiện thay cho cả màn hình khi có lỗi. Không có nó thì người dùng kẹt ở một trang trắng. */
export function ErrorScreen({ title, message, onRetry }: ErrorScreenProps) {
  const colors = useColors();

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <AppText variant="bodyStrong" role="heading">
        {title}
      </AppText>
      <AppText color="textMuted" style={styles.message}>
        {message}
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
