import { focusManager, onlineManager, QueryClient } from '@tanstack/react-query';
import { addNetworkStateListener, getNetworkStateAsync } from 'expo-network';
import { AppState, Platform } from 'react-native';

import { ApiError } from '@/lib/api';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      // Lỗi 4xx là do request sai, gửi lại y hệt cũng sai y hệt. Chỉ thử lại khi mạng hoặc server
      // trục trặc. Khoảng chờ tự dài ra sau mỗi lần: 1, 2 rồi 4 giây.
      retry: (failures, error) => {
        const rejected = error instanceof ApiError && error.status >= 400 && error.status < 500;
        return !rejected && failures < 3;
      },
    },
  },
});

/**
 * TanStack Query tự tải lại khi có mạng trở lại và khi người dùng quay lại tab, nhờ hai sự kiện
 * `online` và `visibilitychange` của trình duyệt. React Native không có hai sự kiện đó, nên phải
 * nối vào thứ tương đương. Quên bước này thì không có lỗi nào hiện ra, chỉ là nó không tự tải lại.
 */
if (Platform.OS !== 'web') {
  onlineManager.setEventListener((setOnline) => {
    let heard = false;
    const subscription = addNetworkStateListener((state) => {
      heard = true;
      setOnline(state.isConnected ?? true);
    });
    // Listener chỉ báo khi có thay đổi. Mở app lúc đang ở chế độ máy bay thì phải tự hỏi một lần.
    getNetworkStateAsync().then((state) => {
      if (!heard) setOnline(state.isConnected ?? true);
    }, console.warn);
    return () => subscription.remove();
  });

  focusManager.setEventListener((setFocused) => {
    const subscription = AppState.addEventListener('change', (state) => {
      setFocused(state === 'active');
    });
    return () => subscription.remove();
  });
}
