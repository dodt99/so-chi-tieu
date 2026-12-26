import { Tabs } from 'expo-router';

import { AppIcon } from '@/components/app-icon';
import { useSession } from '@/store/session';

/**
 * Tên thư mục trong ngoặc tròn là "group": nhóm file lại để dùng chung layout mà không
 * thêm gì vào URL, giống Next.js. (tabs)/stats.tsx có đường dẫn là /stats.
 */
export default function TabLayout() {
  // Ngừng đồng bộ là chuyện lặng lẽ: app vẫn chạy bình thường. Phải có dấu hiệu ở nơi dễ thấy, nếu
  // không cả tuần sau người dùng mới phát hiện hai máy khác nhau.
  const expired = useSession(({ session }) => session !== null && session.token === null);

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        // Thanh tab chỉ có 39dp cho icon và nhãn. Mặc định icon chiếm 28, nhãn còn 11 nên dấu nặng
        // trong "Giao dịch" bị cắt. Chia lại 24 + 15 cho vừa dấu tiếng Việt.
        tabBarIconStyle: { height: 24 },
        tabBarLabelStyle: { fontSize: 10, lineHeight: 15 },
      }}>
      <Tabs.Screen
        name="index"
        options={{
          title: 'Giao dịch',
          tabBarIcon: ({ color }) => (
            <AppIcon
              name={{
                ios: 'list.bullet',
                android: 'format_list_bulleted',
                web: 'format_list_bulleted',
              }}
              color={color}
              size={24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="stats"
        options={{
          title: 'Thống kê',
          tabBarIcon: ({ color }) => (
            <AppIcon
              name={{ ios: 'chart.pie.fill', android: 'pie_chart', web: 'pie_chart' }}
              color={color}
              size={24}
            />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: 'Cài đặt',
          tabBarBadge: expired ? '!' : undefined,
          tabBarIcon: ({ color }) => (
            <AppIcon
              name={{ ios: 'gearshape.fill', android: 'settings', web: 'settings' }}
              color={color}
              size={24}
            />
          ),
        }}
      />
    </Tabs>
  );
}
