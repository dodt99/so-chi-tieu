import { Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { Spacing } from '@/constants/theme';

type HeaderButtonProps = {
  label: string;
  onPress: () => void;
};

/** Nút chữ trên thanh tiêu đề. */
export function HeaderButton({ label, onPress }: HeaderButtonProps) {
  return (
    <Pressable
      role="button"
      onPress={onPress}
      hitSlop={12}
      style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
      <AppText variant="bodyStrong" color="income">
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    paddingHorizontal: Spacing.sm,
  },
  pressed: {
    opacity: 0.6,
  },
});
