import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { Spacing } from '@/constants/theme';

type TextButtonProps = {
  label: string;
  color?: 'income' | 'danger';
  onPress: () => void;
};

/** Nút chỉ có chữ, đặt giữa nội dung. */
export function TextButton({ label, color = 'income', onPress }: TextButtonProps) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <AppText variant="bodyStrong" color={color}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 48,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  pressed: {
    opacity: 0.6,
  },
});
