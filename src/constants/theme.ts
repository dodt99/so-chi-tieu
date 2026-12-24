/**
 * Design tokens. Ở web bạn sẽ đặt chúng trong CSS variables (:root { --bg: ... }).
 * React Native không có CSS variables hay cascade, nên token chỉ là object JavaScript,
 * và component tự chọn bộ màu qua hook `useColors()`.
 */
export const Colors = {
  light: {
    background: '#F4F5F2',
    surface: '#FFFFFF',
    border: '#DDE1DC',
    text: '#17201C',
    textMuted: '#5A6660',
    primary: '#0F5C45',
    onPrimary: '#FFFFFF',
    onPrimaryMuted: '#BFDDD2',
    income: '#0B7049',
    danger: '#B3261E',
    onDanger: '#FFFFFF',
  },
  dark: {
    background: '#101412',
    surface: '#1B211E',
    border: '#2C3430',
    text: '#ECF1EE',
    textMuted: '#9DAAA3',
    primary: '#14513F',
    onPrimary: '#FFFFFF',
    onPrimaryMuted: '#A9CFC1',
    income: '#63D1A6',
    danger: '#F2938C',
    onDanger: '#101412',
  },
} as const;

export type ThemeColors = (typeof Colors)['light' | 'dark'];
export type ColorName = keyof ThemeColors;

/**
 * Số trong style của RN không có đơn vị "px". Chúng là dp/pt (density-independent pixel):
 * 16 ở đây chiếm cùng kích thước vật lý trên màn 2x và 3x. Không có rem, em, vw, vh.
 */
export const Spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
} as const;

export const Radius = {
  sm: 3,
  md: 12,
  lg: 20,
  /** Lớn hơn mọi chiều cao thực tế, nên luôn ra hình viên thuốc. */
  full: 999,
} as const;
