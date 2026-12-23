import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useColorScheme } from 'react-native';

import { useColors } from '@/hooks/use-colors';

/**
 * Layout gốc, bọc mọi màn hình. Gần giống app/layout.tsx của Next.js, khác ở chỗ
 * nó khai báo KIỂU điều hướng (ở đây là Stack, chồng màn hình lên nhau) chứ không trả về HTML.
 */
export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const colors = useColors();
  const base = isDark ? DarkTheme : DefaultTheme;

  // Theme này dành cho phần khung do thư viện điều hướng vẽ. Không khai báo nền ở đây thì
  // lúc chuyển màn hình trong dark mode sẽ loé lên nền mặc định khác màu app.
  const navigationTheme = {
    ...base,
    colors: {
      ...base.colors,
      background: colors.background,
      card: colors.surface,
      text: colors.text,
      border: colors.border,
      primary: colors.income,
    },
  };

  return (
    <ThemeProvider value={navigationTheme}>
      <Stack screenOptions={{ headerShown: false }} />
      {/* Màu của giờ, pin, sóng trên cùng. "auto": chữ tối trên nền sáng và ngược lại. */}
      <StatusBar style="auto" />
    </ThemeProvider>
  );
}
