import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Platform, Pressable, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppIcon, type IconName } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { CATEGORIES, CATEGORY_IDS, isCategoryId } from '@/constants/categories';
import { Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { CategoryId } from '@/types/transaction';

/** Modal cũng là một route bình thường. Chữ "modal" nằm ở `presentation` trong _layout.tsx. */
export default function FilterScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ category?: string }>();
  const selected = isCategoryId(params.category) ? params.category : null;

  // Trên web bạn có thể truyền callback onSelect vào <Modal>. Ở đây modal là màn hình riêng,
  // không nhận props được, nên trả kết quả bằng cách quay về "/" kèm params mới.
  // dismissTo gỡ modal ra, còn push('/') sẽ chồng thêm một trang chủ thứ hai.
  const select = (categoryId: CategoryId | null) =>
    router.dismissTo({ pathname: '/', params: categoryId ? { category: categoryId } : {} });

  return (
    <>
      {/* Màn hình tự sửa options của chính nó. Android đã có mũi tên Back trên thanh tiêu đề,
          còn modal của iOS thì không có nút nào, chỉ vuốt xuống được. */}
      {Platform.OS === 'ios' && (
        <Stack.Screen options={{ headerRight: () => <CloseButton onPress={router.back} /> }} />
      )}
      <ScrollView
        role="radiogroup"
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <Option
          label="Tất cả danh mục"
          icon={{ ios: 'square.grid.2x2.fill', android: 'apps', web: 'apps' }}
          selected={selected === null}
          onPress={() => select(null)}
        />
        {CATEGORY_IDS.map((id) => (
          <Option
            key={id}
            label={CATEGORIES[id].label}
            icon={CATEGORIES[id].icon}
            selected={selected === id}
            onPress={() => select(id)}
          />
        ))}
      </ScrollView>
    </>
  );
}

function CloseButton({ onPress }: { onPress: () => void }) {
  return (
    <Pressable role="button" onPress={onPress} hitSlop={12} style={styles.close}>
      <AppText variant="bodyStrong" color="income">
        Đóng
      </AppText>
    </Pressable>
  );
}

type OptionProps = {
  label: string;
  icon: IconName;
  selected: boolean;
  onPress: () => void;
};

function Option({ label, icon, selected, onPress }: OptionProps) {
  const colors = useColors();

  return (
    <Pressable
      role="radio"
      aria-checked={selected}
      onPress={onPress}
      // Không bọc trong Link nên dùng style dạng hàm thoải mái.
      style={({ pressed }) => [
        styles.option,
        { borderColor: colors.border, opacity: pressed ? 0.6 : 1 },
      ]}>
      <AppIcon name={icon} color={colors.text} />
      <AppText variant={selected ? 'bodyStrong' : 'body'} style={styles.optionLabel}>
        {label}
      </AppText>
      {selected && (
        <AppIcon
          name={{ ios: 'checkmark', android: 'check', web: 'check' }}
          color={colors.income}
        />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: Spacing.md,
  },
  close: {
    paddingHorizontal: Spacing.sm,
  },
  option: {
    minHeight: 56,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  optionLabel: {
    flex: 1,
  },
});
