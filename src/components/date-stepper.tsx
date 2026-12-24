import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, type IconName } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { Radius } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import { addDays, formatDayLabel, toDayKey } from '@/lib/date';

type DateStepperProps = {
  value: Date;
  now: Date;
  onChange: (value: Date) => void;
};

/** Lùi hoặc tiến từng ngày, không cho chọn ngày trong tương lai. */
export function DateStepper({ value, now, onChange }: DateStepperProps) {
  const colors = useColors();
  // Khoá "YYYY-MM-DD" so sánh theo bảng chữ cái cũng chính là so theo ngày.
  const isLatest = toDayKey(value) >= toDayKey(now);

  return (
    <View style={[styles.stepper, { backgroundColor: colors.surface }]}>
      <StepButton
        label="Ngày trước"
        icon={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
        onPress={() => onChange(addDays(value, -1))}
      />
      <AppText variant="bodyStrong" aria-live="polite">
        {formatDayLabel(value, now)}
      </AppText>
      <StepButton
        label="Ngày sau"
        icon={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        disabled={isLatest}
        onPress={() => onChange(addDays(value, 1))}
      />
    </View>
  );
}

type StepButtonProps = {
  label: string;
  icon: IconName;
  disabled?: boolean;
  onPress: () => void;
};

function StepButton({ label, icon, disabled = false, onPress }: StepButtonProps) {
  const colors = useColors();

  return (
    <Pressable
      role="button"
      // Nút chỉ có icon thì trình đọc màn hình không biết đọc gì, phải đặt tên cho nó.
      aria-label={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        // Không có `:disabled` trong CSS để tự mờ đi, phải tự làm.
        { opacity: disabled ? 0.3 : pressed ? 0.6 : 1 },
      ]}>
      <AppIcon name={icon} color={colors.text} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  stepper: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderRadius: Radius.md,
  },
  button: {
    width: 52,
    height: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
