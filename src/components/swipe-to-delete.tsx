import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import { GestureDetector, usePanGesture } from 'react-native-gesture-handler';
import Animated, {
  measure,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppIcon } from '@/components/app-icon';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { tick } from '@/lib/haptics';

/** Kéo quá 40% bề ngang rồi thả tay thì xoá. */
const DELETE_RATIO = 0.4;

type SwipeToDeleteProps = {
  children: ReactNode;
  /** Trả về false nếu chưa xoá được, dòng sẽ trượt về chỗ cũ. */
  onDelete: () => Promise<boolean>;
};

/**
 * Vuốt sang trái để xoá.
 *
 * Các hàm trong usePanGesture và useAnimatedStyle là "worklet": plugin Babel tách chúng ra và chạy
 * trên UI thread, ngay nơi nhận ngón tay và vẽ màn hình. JS thread có đang bận thì dòng vẫn bám tay.
 */
export function SwipeToDelete({ children, onDelete }: SwipeToDeleteProps) {
  const colors = useColors();
  const rowRef = useAnimatedRef<Animated.View>();

  // Shared value: cả hai thread cùng đọc được, và đổi giá trị KHÔNG làm component render lại.
  // Reanimated khuyên dùng get()/set() thay cho .value khi bật React Compiler.
  const translateX = useSharedValue(0);
  const startX = useSharedValue(0);
  const size = useSharedValue({ width: 0, height: 0 });
  const armed = useSharedValue(false);
  /** null là để dòng tự cao theo nội dung. */
  const height = useSharedValue<number | null>(null);

  const remove = async () => {
    if (await onDelete()) return;

    armed.set(false);
    height.set(withTiming(size.get().height));
    translateX.set(withSpring(0));
  };

  const pan = usePanGesture({
    // Danh sách cũng đang chờ để cuộn dọc. Chỉ nhận khi đã đi ngang 12dp sang trái, và bỏ cuộc
    // ngay khi ngón tay đi dọc trước, để nhường cho việc cuộn.
    activeOffsetX: -12,
    failOffsetX: 12,
    failOffsetY: [-12, 12],
    onActivate: () => {
      const layout = measure(rowRef);
      if (layout) size.set({ width: layout.width, height: layout.height });
      // Dòng có thể đang trượt về dở dang. Đi tiếp từ chỗ nó đang đứng thay vì nhảy về 0.
      startX.set(translateX.get());
    },
    onUpdate: (event) => {
      const x = Math.min(0, startX.get() + event.translationX);
      translateX.set(x);

      const { width } = size.get();
      const isPast = width > 0 && x < -width * DELETE_RATIO;
      if (isPast !== armed.get()) {
        armed.set(isPast);
        // Thư viện rung nằm ở JS thread. Worklet không gọi thẳng được, phải gửi lời nhắn sang.
        scheduleOnRN(tick);
      }
    },
    onDeactivate: (event) => {
      // canceled: hệ điều hành cắt ngang, ví dụ có cuộc gọi đến. Không được coi là thả tay.
      if (event.canceled || !armed.get()) {
        armed.set(false);
        // Truyền tiếp vận tốc của ngón tay để dòng không khựng lại lúc vừa thả.
        translateX.set(withSpring(0, { velocity: event.velocityX, overshootClamping: true }));
        return;
      }

      height.set(size.get().height);
      translateX.set(
        withTiming(-size.get().width, { duration: 180 }, (slidAway) => {
          // Người dùng kịp giữ dòng lại thì slidAway là false, và không có gì bị xoá.
          if (!slidAway) return;
          height.set(
            withTiming(0, { duration: 160 }, (collapsed) => {
              if (collapsed) scheduleOnRN(remove);
            }),
          );
        }),
      );
    },
  });

  const containerStyle = useAnimatedStyle(() => {
    const value = height.get();
    return value === null ? {} : { height: value };
  });
  const rowStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: translateX.get() }],
  }));
  const actionStyle = useAnimatedStyle(() => ({
    // Ẩn hẳn khi dòng đang đóng, không thì có máy để lộ một viền đỏ mảnh ở mép.
    opacity: translateX.get() < 0 ? 1 : 0,
  }));
  const iconStyle = useAnimatedStyle(() => ({
    transform: [{ scale: withSpring(armed.get() ? 1.3 : 1) }],
  }));

  return (
    <Animated.View ref={rowRef} style={[styles.container, containerStyle]}>
      <Animated.View
        aria-hidden
        style={[styles.action, { backgroundColor: colors.danger }, actionStyle]}>
        <Animated.View style={iconStyle}>
          <AppIcon
            name={{ ios: 'trash.fill', android: 'delete', web: 'delete' }}
            color={colors.onDanger}
          />
        </Animated.View>
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View style={[{ backgroundColor: colors.background }, rowStyle]}>
          {children}
        </Animated.View>
      </GestureDetector>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
  action: {
    // Phủ kín cha, thay cho `position: absolute; inset: 0`.
    ...StyleSheet.absoluteFill,
    justifyContent: 'center',
    alignItems: 'flex-end',
    paddingHorizontal: Spacing.lg,
  },
});
