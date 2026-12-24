import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon, type IconName } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

export type Choice<T extends string> = {
  value: T;
  label: string;
  icon?: IconName;
};

type ChoiceBarProps<T extends string> = {
  /** Tên của cả nhóm, chỉ trình đọc màn hình đọc. */
  label: string;
  choices: readonly Choice<T>[];
  /** null là chưa chọn gì. */
  value: T | null;
  onChange: (value: T) => void;
};

/** Hàng nút chọn một, thay cho <select> hay <input type="radio">: RN không có sẵn cả hai. */
export function ChoiceBar<T extends string>({
  label,
  choices,
  value,
  onChange,
}: ChoiceBarProps<T>) {
  const colors = useColors();

  return (
    // RN hiểu `role` và `aria-*` như web, rồi dịch sang VoiceOver (iOS) và TalkBack (Android).
    <View role="radiogroup" aria-label={label} style={styles.bar}>
      {choices.map((choice) => {
        const selected = choice.value === value;
        const foreground = selected ? 'background' : 'textMuted';

        return (
          <Pressable
            key={choice.value}
            role="radio"
            aria-checked={selected}
            onPress={() => onChange(choice.value)}
            // Mở rộng vùng chạm ra ngoài viền nút 4dp mỗi phía: nút nhìn cao 40, chạm được 48.
            hitSlop={{ top: 4, bottom: 4 }}
            // Không có :hover/:active. Trạng thái nhấn được truyền vào qua hàm style.
            style={({ pressed }) => [
              styles.choice,
              {
                backgroundColor: selected ? colors.text : colors.surface,
                borderColor: selected ? colors.text : colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            {choice.icon && <AppIcon name={choice.icon} size={18} color={colors[foreground]} />}
            <AppText variant="bodyStrong" color={foreground}>
              {choice.label}
            </AppText>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    // Hết chỗ thì xuống dòng. `gap` có tác dụng theo cả hai chiều như trên web.
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  choice: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
});
