import { ActivityIndicator, Pressable, StyleSheet } from 'react-native';

import { AppText } from '@/components/app-text';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

type PrimaryButtonProps = {
  label: string;
  /** Đang làm dở: hiện vòng xoay và không nhận chạm nữa. */
  busy?: boolean;
  onPress: () => void;
};

/** Hành động chính của một màn hình. */
export function PrimaryButton({ label, busy = false, onPress }: PrimaryButtonProps) {
  const colors = useColors();

  return (
    <Pressable
      role="button"
      aria-label={label}
      aria-busy={busy}
      disabled={busy}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        { backgroundColor: colors.primary },
        pressed && styles.pressed,
      ]}>
      {busy ? (
        <ActivityIndicator color={colors.onPrimary} />
      ) : (
        <AppText variant="bodyStrong" color="onPrimary">
          {label}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.md,
  },
  pressed: {
    opacity: 0.8,
  },
});
