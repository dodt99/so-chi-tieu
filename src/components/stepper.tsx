import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, type IconName } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { Radius } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

type StepperProps = {
  label: string;
  /** Tên hai nút mũi tên, cho trình đọc màn hình. */
  previousLabel: string;
  nextLabel: string;
  canGoNext: boolean;
  onPrevious: () => void;
  onNext: () => void;
};

/** Khung chung của bộ chọn ngày và bộ chọn tháng: ‹ nhãn › */
export function Stepper({
  label,
  previousLabel,
  nextLabel,
  canGoNext,
  onPrevious,
  onNext,
}: StepperProps) {
  const colors = useColors();

  return (
    <View style={[styles.stepper, { backgroundColor: colors.surface }]}>
      <StepButton
        label={previousLabel}
        icon={{ ios: 'chevron.left', android: 'chevron_left', web: 'chevron_left' }}
        onPress={onPrevious}
      />
      <AppText variant="bodyStrong" aria-live="polite">
        {label}
      </AppText>
      <StepButton
        label={nextLabel}
        icon={{ ios: 'chevron.right', android: 'chevron_right', web: 'chevron_right' }}
        disabled={!canGoNext}
        onPress={onNext}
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
