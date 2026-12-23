import type { SymbolViewProps } from 'expo-symbols';

import type { CategoryId } from '@/types/transaction';

type Category = {
  label: string;
  /**
   * Mỗi nền tảng có bộ icon hệ thống riêng: iOS dùng SF Symbols, Android dùng Material Symbols.
   * Tên icon được TypeScript kiểm tra, gõ sai là báo lỗi ngay.
   */
  icon: SymbolViewProps['name'];
};

// Record<CategoryId, ...> buộc phải khai báo đủ: thêm một CategoryId mà quên ở đây thì không compile.
export const CATEGORIES: Record<CategoryId, Category> = {
  food: {
    label: 'Ăn uống',
    icon: { ios: 'fork.knife', android: 'restaurant', web: 'restaurant' },
  },
  transport: {
    label: 'Di chuyển',
    icon: { ios: 'car.fill', android: 'directions_car', web: 'directions_car' },
  },
  shopping: {
    label: 'Mua sắm',
    icon: { ios: 'bag.fill', android: 'shopping_bag', web: 'shopping_bag' },
  },
  bills: {
    label: 'Hoá đơn',
    icon: { ios: 'doc.text.fill', android: 'receipt_long', web: 'receipt_long' },
  },
  entertainment: {
    label: 'Giải trí',
    icon: { ios: 'gamecontroller.fill', android: 'sports_esports', web: 'sports_esports' },
  },
  salary: {
    label: 'Lương',
    icon: { ios: 'banknote.fill', android: 'payments', web: 'payments' },
  },
  health: {
    label: 'Sức khoẻ',
    icon: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
  },
  other: {
    label: 'Khác',
    icon: { ios: 'ellipsis', android: 'more_horiz', web: 'more_horiz' },
  },
};
