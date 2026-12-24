import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import {
  GestureDetector,
  useCompetingGestures,
  usePanGesture,
  useTapGesture,
} from 'react-native-gesture-handler';
import Animated, {
  clamp,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from 'react-native-reanimated';
import { scheduleOnRN } from 'react-native-worklets';

import { AppText } from '@/components/app-text';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { useNow } from '@/hooks/use-now';
import { axisTicks } from '@/lib/chart';
import { formatDayLabel, toMonthKey } from '@/lib/date';
import { formatCompactVnd, formatVnd } from '@/lib/format';
import { tick } from '@/lib/haptics';

const PLOT_HEIGHT = 150;
const AXIS_WIDTH = 48;
const LABELED_DAYS = [1, 8, 15, 22, 29];
const NONE = -1;

/** Như @keyframes trong CSS: chỉ ghi điểm đầu, điểm cuối là style hiện tại của cột. */
const GROW = { from: { height: '0%' } } as const;

type DailyChartProps = {
  /** "YYYY-MM" */
  month: string;
  /** Tổng chi từng ngày, phần tử 0 là ngày 1. Phải có ít nhất một ngày lớn hơn 0. */
  totals: number[];
};

/**
 * Biểu đồ cột vẽ bằng View. Cột chỉ là hình chữ nhật nên chưa cần tới SVG hay thư viện biểu đồ.
 */
export function DailyChart({ month, totals }: DailyChartProps) {
  const colors = useColors();
  const now = useNow();

  // Ngày đang chọn nằm ở HAI chỗ:
  // - shared value cho phần phải bám ngón tay từng khung hình: làm mờ các cột còn lại;
  // - state cho phần là chữ, vì chữ do React vẽ. Chỉ đổi khi sang ngày khác.
  const selected = useSharedValue(NONE);
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const plotWidth = useSharedValue(0);

  const lastIndex = (month === toMonthKey(now) ? now.getDate() : totals.length) - 1;
  const ticks = axisTicks(Math.max(...totals));
  const top = ticks[ticks.length - 1];

  const [year, monthNumber] = month.split('-').map(Number);
  const readout =
    selectedIndex === null
      ? null
      : `${formatDayLabel(new Date(year, monthNumber - 1, selectedIndex + 1), now)}: ${formatVnd(totals[selectedIndex])}`;

  const showDay = (index: number) => {
    setSelectedIndex(index);
    tick();
  };

  const selectAt = (x: number) => {
    // Hàm tự viết thì phải tự đánh dấu. Quên dòng này là app báo lỗi khi UI thread gọi tới nó.
    'worklet';
    if (plotWidth.get() === 0) return;

    const index = clamp(Math.floor((x / plotWidth.get()) * totals.length), 0, lastIndex);
    // onUpdate chạy tới 120 lần mỗi giây. Chỉ nhắn sang JS thread khi thật sự đổi ngày.
    if (index === selected.get()) return;
    selected.set(index);
    scheduleOnRN(showDay, index);
  };

  const pan = usePanGesture({
    activeOffsetX: [-8, 8],
    failOffsetY: [-12, 12],
    onActivate: (event) => selectAt(event.x),
    onUpdate: (event) => selectAt(event.x),
  });
  const tap = useTapGesture({
    onActivate: (event) => selectAt(event.x),
  });
  // Cử chỉ nào được nhận trước thì cử chỉ kia bị huỷ.
  const gesture = useCompetingGestures(pan, tap);

  const step = (by: number) => {
    const index = Math.min(Math.max((selectedIndex ?? lastIndex + 1) + by, 0), lastIndex);
    selected.set(index);
    setSelectedIndex(index);
  };

  return (
    <View
      // Trình đọc màn hình không kéo được trên biểu đồ. Khai báo là thanh trượt thì người dùng
      // VoiceOver và TalkBack vuốt lên xuống để nghe từng ngày.
      accessible
      role="slider"
      aria-label="Chi từng ngày"
      aria-valuetext={readout ?? 'Chưa chọn ngày'}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) =>
        step(nativeEvent.actionName === 'increment' ? 1 : -1)
      }
      style={styles.container}>
      <AppText variant={readout ? 'bodyStrong' : 'body'} color={readout ? 'text' : 'textMuted'}>
        {readout ?? 'Chạm hoặc kéo ngang để xem từng ngày'}
      </AppText>

      <View style={styles.frame}>
        <GestureDetector gesture={gesture}>
          <View
            style={styles.plot}
            onLayout={(event) => plotWidth.set(event.nativeEvent.layout.width)}>
            {[0, ...ticks].map((value) => (
              <View
                key={value}
                style={[
                  styles.gridline,
                  { backgroundColor: colors.border, bottom: `${(value / top) * 100}%` },
                ]}
              />
            ))}
            {totals.map((total, index) => (
              <Bar key={index} index={index} ratio={total / top} selected={selected} />
            ))}
          </View>
        </GestureDetector>
        <View style={styles.axis}>
          {ticks.map((value) => (
            <AppText
              key={value}
              variant="caption"
              color="textMuted"
              style={[styles.tickLabel, { bottom: (value / top) * PLOT_HEIGHT - 9 }]}>
              {formatCompactVnd(value)}
            </AppText>
          ))}
        </View>
      </View>

      <View style={styles.days}>
        {totals.map((_, index) => (
          <View key={index} style={styles.day}>
            {LABELED_DAYS.includes(index + 1) && (
              // Chữ rộng hơn cột, nên cho nó tràn ra hai bên thay vì bị ép xuống dòng.
              <AppText variant="caption" color="textMuted" style={styles.dayLabel}>
                {index + 1}
              </AppText>
            )}
          </View>
        ))}
      </View>
    </View>
  );
}

type BarProps = {
  index: number;
  /** Chiều cao so với đỉnh trục, từ 0 đến 1. */
  ratio: number;
  selected: SharedValue<number>;
};

function Bar({ index, ratio, selected }: BarProps) {
  const colors = useColors();
  const reducedMotion = useReducedMotion();

  const dimStyle = useAnimatedStyle(() => {
    const isDimmed = selected.get() !== NONE && selected.get() !== index;
    return { opacity: withTiming(isDimmed ? 0.35 : 1, { duration: 120 }) };
  });

  return (
    <Animated.View style={[styles.slot, dimStyle]}>
      <Animated.View
        style={[
          styles.bar,
          {
            backgroundColor: colors.income,
            height: `${ratio * 100}%`,
            // Ngày có chi mà quá nhỏ so với ngày cao nhất thì vẫn phải thấy được.
            minHeight: ratio > 0 ? 2 : 0,
            // Cú pháp CSS quen thuộc, do Reanimated chạy trên UI thread. Hợp với chuyển động xảy ra
            // khi dữ liệu đổi. Thứ bám theo ngón tay thì dùng shared value như dimStyle ở trên.
            animationName: GROW,
            animationDuration: reducedMotion ? 0 : 400,
            animationTimingFunction: 'ease-out',
            transitionProperty: 'height',
            transitionDuration: reducedMotion ? 0 : 300,
          },
        ]}
      />
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  frame: {
    flexDirection: 'row',
    // Chừa chỗ cho nửa trên của nhãn cao nhất.
    paddingTop: Spacing.sm,
  },
  plot: {
    flex: 1,
    height: PLOT_HEIGHT,
    flexDirection: 'row',
    alignItems: 'flex-end',
  },
  gridline: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: StyleSheet.hairlineWidth,
  },
  slot: {
    flex: 1,
    height: '100%',
    justifyContent: 'flex-end',
    paddingHorizontal: 1,
  },
  bar: {
    borderTopLeftRadius: Radius.sm,
    borderTopRightRadius: Radius.sm,
  },
  axis: {
    width: AXIS_WIDTH,
  },
  tickLabel: {
    position: 'absolute',
    right: 0,
  },
  days: {
    flexDirection: 'row',
    paddingRight: AXIS_WIDTH,
    height: 18,
  },
  day: {
    flex: 1,
    alignItems: 'center',
  },
  dayLabel: {
    position: 'absolute',
    width: 24,
    textAlign: 'center',
  },
});
