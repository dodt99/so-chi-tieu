import { Link } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Spacing } from '@/constants/theme';

export function NotFound({ message }: { message: string }) {
  return (
    <View style={styles.container}>
      <AppText style={styles.message}>{message}</AppText>
      {/* dismissTo: quay về trang chủ đang có sẵn bên dưới thay vì chồng thêm một trang chủ mới. */}
      <Link href="/" dismissTo>
        <AppText variant="bodyStrong" color="income">
          Về danh sách giao dịch
        </AppText>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.md,
    padding: Spacing.lg,
  },
  message: {
    textAlign: 'center',
  },
});
