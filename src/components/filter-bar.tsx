import { Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/app-text';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { TransactionType } from '@/types/transaction';

export type Filter = 'all' | TransactionType;

const OPTIONS: { value: Filter; label: string }[] = [
  { value: 'all', label: 'Tất cả' },
  { value: 'expense', label: 'Chi' },
  { value: 'income', label: 'Thu' },
];

type FilterBarProps = {
  value: Filter;
  onChange: (value: Filter) => void;
};

export function FilterBar({ value, onChange }: FilterBarProps) {
  const colors = useColors();

  return (
    // RN hiểu `role` và `aria-*` như web, rồi dịch sang VoiceOver (iOS) và TalkBack (Android).
    <View role="radiogroup" aria-label="Lọc giao dịch" style={styles.bar}>
      {OPTIONS.map((option) => {
        const selected = option.value === value;

        return (
          <Pressable
            key={option.value}
            role="radio"
            aria-checked={selected}
            onPress={() => onChange(option.value)}
            // Mở rộng vùng chạm ra ngoài viền nút 4dp mỗi phía: nút nhìn cao 40, chạm được 48.
            hitSlop={{ top: 4, bottom: 4 }}
            // Không có :hover/:active. Trạng thái nhấn được truyền vào qua hàm style.
            style={({ pressed }) => [
              styles.option,
              {
                backgroundColor: selected ? colors.text : colors.surface,
                borderColor: selected ? colors.text : colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            <AppText variant="bodyStrong" color={selected ? 'background' : 'textMuted'}>
              {option.label}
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
    gap: Spacing.sm,
  },
  option: {
    minHeight: 40,
    justifyContent: 'center',
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
});
