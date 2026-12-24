import { useEffect, useEffectEvent } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import Animated, { FadeInDown, FadeOutDown } from 'react-native-reanimated';

import { ADD_BUTTON_SPACE } from '@/components/add-button';
import { AppText } from '@/components/app-text';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

const VISIBLE_MS = 5000;

type UndoBarProps = {
  message: string;
  onUndo: () => void;
  /** Hết giờ mà không ai bấm. */
  onDismiss: () => void;
};

/** Thanh "Đã xoá… Hoàn tác", tự biến mất sau 5 giây. */
export function UndoBar({ message, onUndo, onDismiss }: UndoBarProps) {
  const colors = useColors();
  const dismiss = useEffectEvent(onDismiss);

  useEffect(() => {
    const timer = setTimeout(() => dismiss(), VISIBLE_MS);
    return () => clearTimeout(timer);
  }, []);

  return (
    // `exiting` chạy cả khi component đã bị gỡ khỏi cây React: Reanimated giữ lại phần native cho
    // tới khi chạy xong. Trên web bạn cần tới AnimatePresence của Framer Motion.
    <Animated.View
      entering={FadeInDown.duration(200)}
      exiting={FadeOutDown.duration(200)}
      aria-live="polite"
      style={[styles.bar, { backgroundColor: colors.primary }]}>
      <AppText color="onPrimary" numberOfLines={1} style={styles.message}>
        {message}
      </AppText>
      <Pressable
        role="button"
        onPress={onUndo}
        style={({ pressed }) => [styles.button, pressed && styles.pressed]}>
        <AppText variant="bodyStrong" color="onPrimary">
          Hoàn tác
        </AppText>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bar: {
    position: 'absolute',
    left: Spacing.md,
    // Chừa chỗ cho nút + ở góc phải.
    right: ADD_BUTTON_SPACE,
    bottom: Spacing.md,
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    paddingLeft: Spacing.md,
    borderRadius: Radius.md,
    boxShadow: '0 4px 12px rgba(0, 0, 0, 0.25)',
  },
  message: {
    flex: 1,
  },
  button: {
    minHeight: 56,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
  },
  pressed: {
    opacity: 0.6,
  },
});
