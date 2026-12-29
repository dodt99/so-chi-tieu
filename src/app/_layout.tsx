import { QueryClientProvider } from '@tanstack/react-query';
import {
  DarkTheme,
  DefaultTheme,
  Stack,
  ThemeProvider,
  type ErrorBoundaryProps,
} from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AppLock } from '@/components/app-lock';
import { ErrorScreen } from '@/components/error-screen';
import { useColors } from '@/hooks/use-colors';
import { useLoadApp } from '@/hooks/use-load-app';
import { useReminderLink } from '@/hooks/use-reminder-link';
import { useAutoSync } from '@/hooks/use-sync';
import { queryClient } from '@/lib/query-client';
import { useSignedIn } from '@/store/session';

// Giữ màn hình chờ của hệ điều hành cho tới khi đọc xong dữ liệu. Phải gọi ở cấp module:
// gọi trong component thì đã muộn, màn hình chờ kịp tắt và người dùng thấy loé một trang trống.
SplashScreen.preventAutoHideAsync();

/**
 * Lỗi lúc vẽ mà không ai bắt thì bản phát hành đóng sập app ngay trước mặt người dùng, không có cả
 * cửa sổ đỏ như lúc phát triển. Expo Router đặt component này vào chỗ bị hỏng.
 *
 * Nó chỉ bắt được lỗi lúc vẽ. Lỗi trong onPress hay trong code bất đồng bộ thì vẫn phải try/catch.
 */
export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return (
    <ErrorScreen
      title="Màn hình này gặp lỗi"
      message="Những gì đã lưu vẫn còn trong sổ. Hãy thử lại, hoặc đóng app rồi mở lại."
      onRetry={retry}
    />
  );
}

export const unstable_settings = {
  /**
   * Khi mở thẳng một màn hình con bằng deep link, ví dụ sochitieu://filter, luôn đặt cụm tab
   * nằm sẵn bên dưới. Không có dòng này thì đóng modal ra sẽ chẳng còn màn hình nào để quay về.
   */
  anchor: '(tabs)',
  /**
   * Bọc riêng từng màn hình. Một màn hình hỏng thì thanh tab và nút Back vẫn còn, người dùng đi
   * chỗ khác được. Chỉ export ErrorBoundary ở trên thì nó thay chỗ của cả app.
   */
  screenErrorBoundary: ErrorBoundary,
};

/**
 * Layout gốc là một Stack: mỗi lần push là chồng thêm một màn hình, màn hình cũ vẫn sống bên dưới.
 *
 *   (tabs)                    ba tab, tự lo phần điều hướng bên trong
 *   transaction/[id]          chồng lên trên và che cả thanh tab
 *   transaction/[id]/receipt  chồng thêm một lớp nữa để xem trọn ảnh hoá đơn
 *   devices                   các máy đã đăng nhập
 *   filter, new, edit, sign-in  trượt từ dưới lên dạng modal
 */
export default function RootLayout() {
  const isDark = useColorScheme() === 'dark';
  const colors = useColors();
  const base = isDark ? DarkTheme : DefaultTheme;
  const { status, retry } = useLoadApp();
  const signedIn = useSignedIn();

  useEffect(() => {
    // Lỗi cũng phải tắt, nếu không người dùng kẹt mãi ở màn hình chờ.
    if (status !== 'loading') SplashScreen.hide();
  }, [status]);

  if (status === 'loading') return null;
  if (status === 'error') {
    return (
      <ErrorScreen
        title="Không mở được sổ"
        message="Dữ liệu của bạn vẫn nằm trên máy. Hãy thử lại, hoặc khởi động lại điện thoại."
        onRetry={retry}
      />
    );
  }

  // Theme này dành cho phần khung do thư viện điều hướng vẽ: thanh tiêu đề, thanh tab, nền.
  // Không khai báo nền ở đây thì lúc chuyển màn hình trong dark mode sẽ loé lên màu khác.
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
    // Mọi cử chỉ của Gesture Handler phải nằm trong thẻ này. Quên nó thì app báo lỗi ngay khi
    // mở màn hình có cử chỉ. Nó cũng là một View, và tự có sẵn flex: 1.
    <GestureHandlerRootView>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider value={navigationTheme}>
          <AppLock>
            <Stack
              screenOptions={{
                // Nút Back trên iOS mặc định kèm tên màn hình trước, ở đây sẽ là "(tabs)".
                // Chỉ giữ mũi tên.
                headerBackButtonDisplayMode: 'minimal',
                // Từ iOS 26, thanh tiêu đề mặc định trong suốt và nội dung chui xuống bên dưới nó.
                // Tắt đi để nội dung luôn bắt đầu ngay dưới thanh tiêu đề, giống nhau trên cả hai
                // nền tảng.
                headerTransparent: false,
              }}>
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen name="transaction/[id]" options={{ title: 'Chi tiết' }} />
              <Stack.Screen name="transaction/[id]/receipt" options={{ title: 'Ảnh hoá đơn' }} />
              <Stack.Screen
                name="transaction/new"
                options={{ title: 'Thêm giao dịch', presentation: 'modal' }}
              />
              <Stack.Screen
                name="transaction/[id]/edit"
                options={{ title: 'Sửa giao dịch', presentation: 'modal' }}
              />
              <Stack.Screen
                name="filter"
                options={{ title: 'Lọc theo danh mục', presentation: 'modal' }}
              />
              {/* Màn hình trong Stack.Protected chỉ tồn tại khi guard là true. Guard đổi thành false
                  lúc đang đứng ở đó thì màn hình bị gỡ, và người dùng về màn hình bên dưới. Nhờ
                  vậy đăng nhập xong thì form tự đóng, còn bị đăng xuất từ xa thì danh sách máy
                  cũng đóng. */}
              <Stack.Protected guard={!signedIn}>
                <Stack.Screen
                  name="sign-in"
                  options={{ title: 'Đăng nhập', presentation: 'modal' }}
                />
              </Stack.Protected>
              <Stack.Protected guard={signedIn}>
                <Stack.Screen name="devices" options={{ title: 'Các máy đã đăng nhập' }} />
              </Stack.Protected>
            </Stack>
            <ReminderLink />
            <AutoSync />
          </AppLock>
          {/* Màu của giờ, pin, sóng trên cùng. "auto": chữ tối trên nền sáng và ngược lại. */}
          <StatusBar style="auto" />
        </ThemeProvider>
      </QueryClientProvider>
    </GestureHandlerRootView>
  );
}

/** Đặt sau Stack để lúc nó chạy thì đã có màn hình mà điều hướng tới. */
function ReminderLink() {
  useReminderLink();
  return null;
}

/** Tách thành component riêng để mỗi lần đồng bộ không làm cả layout gốc vẽ lại. */
function AutoSync() {
  useAutoSync();
  return null;
}
