import { SymbolView, type SymbolViewProps } from 'expo-symbols';
import type { ColorValue } from 'react-native';

/**
 * Mỗi nền tảng có bộ icon hệ thống riêng: iOS dùng SF Symbols, Android dùng Material Symbols.
 * Tên icon được TypeScript kiểm tra, gõ sai là báo lỗi ngay.
 */
export type IconName = SymbolViewProps['name'];

type AppIconProps = {
  name: IconName;
  color: ColorValue;
  size?: number;
};

export function AppIcon({ name, color, size = 22 }: AppIconProps) {
  return <SymbolView name={name} size={size} tintColor={color} />;
}
