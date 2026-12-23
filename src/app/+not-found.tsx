import { Stack } from 'expo-router';

import { NotFound } from '@/components/not-found';

/** Trang 404. App cũng cần, vì deep link sai hoặc cũ vẫn mở app lên bình thường. */
export default function NotFoundScreen() {
  return (
    <>
      <Stack.Screen options={{ title: 'Không tìm thấy' }} />
      <NotFound message="Không có màn hình nào ở đường dẫn này." />
    </>
  );
}
