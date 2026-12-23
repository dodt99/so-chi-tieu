import { StyleSheet, Text, type TextProps } from 'react-native';

import type { ColorName } from '@/constants/theme';
import { useColors } from '@/hooks/use-colors';

type AppTextProps = TextProps & {
  variant?: keyof typeof variants;
  color?: ColorName;
};

/**
 * Text dùng chung cho cả app.
 *
 * Ở web bạn đặt `body { font-family; color }` là mọi thẻ con thừa hưởng. RN không có chuyện đó:
 * <Text> KHÔNG nhận style chữ từ <View> cha, nên không có component này thì chữ mặc định luôn
 * màu đen, kể cả trên nền tối. (Chỉ <Text> lồng trong <Text> mới thừa hưởng.)
 */
export function AppText({ variant = 'body', color = 'text', style, ...props }: AppTextProps) {
  const colors = useColors();

  // `style` nhận mảng, phần tử sau ghi đè phần tử trước. Đây là thứ thay cho cascade và clsx.
  return <Text style={[variants[variant], { color: colors[color] }, style]} {...props} />;
}

const variants = StyleSheet.create({
  title: { fontSize: 28, lineHeight: 34, fontWeight: '700' },
  amountLarge: {
    fontSize: 34,
    lineHeight: 42,
    fontWeight: '700',
    fontVariant: ['tabular-nums'],
  },
  // lineHeight là số tuyệt đối, không phải hệ số như CSS. Viết 1.5 thì chữ bị cắt gần hết.
  body: { fontSize: 16, lineHeight: 22 },
  bodyStrong: { fontSize: 16, lineHeight: 22, fontWeight: '600' },
  // tabular-nums: mọi chữ số rộng bằng nhau, cột tiền thẳng hàng.
  amount: { fontSize: 16, lineHeight: 22, fontWeight: '600', fontVariant: ['tabular-nums'] },
  caption: { fontSize: 13, lineHeight: 18 },
});
