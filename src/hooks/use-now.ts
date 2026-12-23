import { useEffect, useState } from 'react';
import { AppState } from 'react-native';

/**
 * Thời điểm hiện tại, cập nhật mỗi khi app quay lại từ nền.
 *
 * App mobile không đóng khi người dùng rời đi, chỉ chuyển xuống nền. Không cập nhật thì sáng
 * hôm sau mở lại, "Hôm nay" vẫn là ngày hôm qua.
 */
export function useNow(): Date {
  const [now, setNow] = useState(() => new Date());

  useEffect(() => {
    const subscription = AppState.addEventListener('change', (state) => {
      if (state === 'active') setNow(new Date());
    });
    return () => subscription.remove();
  }, []);

  return now;
}
