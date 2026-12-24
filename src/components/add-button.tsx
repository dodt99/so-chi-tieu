import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

const SIZE = 56;

/** Phần danh sách phải chừa ra ở cuối, để dòng cuối cùng không bị nút này che. */
export const ADD_BUTTON_SPACE = SIZE + Spacing.md * 2;

/** Nút tròn nổi ở góc dưới bên phải. */
export function AddButton() {
  const colors = useColors();

  return (
    // RN không có position: fixed. Ở đây absolute là đủ, vì View cha cao đúng bằng màn hình
    // và không cuộn, chỉ có danh sách bên trong nó cuộn.
    <View style={styles.position}>
      <Link href="/transaction/new" asChild>
        <Pressable role="button" aria-label="Thêm giao dịch">
          {({ pressed }) => (
            <View
              style={[
                styles.circle,
                { backgroundColor: colors.primary, opacity: pressed ? 0.8 : 1 },
              ]}>
              <AppIcon
                name={{ ios: 'plus', android: 'add', web: 'add' }}
                color={colors.onPrimary}
                size={28}
              />
            </View>
          )}
        </Pressable>
      </Link>
    </View>
  );
}

const styles = StyleSheet.create({
  position: {
    position: 'absolute',
    right: Spacing.md,
    bottom: Spacing.md,
  },
  circle: {
    width: SIZE,
    height: SIZE,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
    // Cú pháp giống CSS. Bài viết cũ sẽ chỉ bạn dùng shadowOffset cho iOS và elevation cho Android.
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
  },
});
