import { Link } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppIcon } from '@/components/app-icon';
import { AppText } from '@/components/app-text';
import { CATEGORIES } from '@/constants/categories';
import { Radius, Spacing } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';
import type { CategoryId } from '@/types/transaction';

/** Nút mở modal chọn danh mục, đồng thời cho biết đang lọc theo danh mục nào. */
export function CategoryButton({ categoryId }: { categoryId: CategoryId | null }) {
  const colors = useColors();
  const label = categoryId ? CATEGORIES[categoryId].label : 'Danh mục';
  const foreground = categoryId ? 'background' : 'text';

  return (
    <Link
      // Truyền lựa chọn hiện tại sang modal qua params, như query string trên web.
      href={{ pathname: '/filter', params: categoryId ? { category: categoryId } : {} }}
      asChild>
      <Pressable
        role="button"
        aria-label={categoryId ? `Đang lọc: ${label}. Đổi danh mục` : 'Lọc theo danh mục'}
        hitSlop={{ top: 4, bottom: 4 }}>
        {({ pressed }) => (
          <View
            style={[
              styles.button,
              {
                backgroundColor: categoryId ? colors.text : colors.surface,
                borderColor: categoryId ? colors.text : colors.border,
                opacity: pressed ? 0.7 : 1,
              },
            ]}>
            <AppIcon
              name={{
                ios: 'line.3.horizontal.decrease',
                android: 'filter_list',
                web: 'filter_list',
              }}
              size={18}
              color={colors[foreground]}
            />
            <AppText variant="bodyStrong" color={foreground}>
              {label}
            </AppText>
          </View>
        )}
      </Pressable>
    </Link>
  );
}

const styles = StyleSheet.create({
  button: {
    minHeight: 40,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radius.full,
    borderWidth: 1,
  },
});
