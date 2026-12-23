import { useColorScheme } from 'react-native';

import { Colors, type ThemeColors } from '@/constants/theme';

/**
 * Tương đương `@media (prefers-color-scheme: dark)`, nhưng là hook:
 * người dùng đổi chế độ sáng/tối trong Cài đặt thì component render lại với bộ màu mới.
 */
export function useColors(): ThemeColors {
  return useColorScheme() === 'dark' ? Colors.dark : Colors.light;
}
