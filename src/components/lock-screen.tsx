import { useEffect } from 'react';
import { BackHandler, Keyboard, StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { TextButton } from '@/components/text-button';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export function LockScreen({ onUnlock }: { onUnlock: () => void }) {
  const colors = useColors();

  useEffect(() => {
    // Bàn phím là một cửa sổ riêng nằm trên app, màn hình khoá không che được nó.
    Keyboard.dismiss();

    // Màn hình bên dưới vẫn sống. Không chặn thì nút Back của Android sẽ âm thầm đóng nó.
    const subscription = BackHandler.addEventListener('hardwareBackPress', () => {
      BackHandler.exitApp();
      return true;
    });
    return () => subscription.remove();
  }, []);

  return (
    <View style={[styles.screen, { backgroundColor: colors.background }]}>
      <AppIcon
        name={{ ios: 'lock.fill', android: 'lock', web: 'lock' }}
        color={colors.textMuted}
        size={40}
      />
      <AppText variant="title" role="heading">
        Sổ đang khoá
      </AppText>
      <TextButton label="Mở khoá" onPress={onUnlock} />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
    padding: Spacing.lg,
  },
});
