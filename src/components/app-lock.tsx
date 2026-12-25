import { useEffect, type ReactNode } from 'react';
import { AppState, Platform, StyleSheet, View } from 'react-native';
import { FullWindowOverlay } from 'react-native-screens';

import { LockScreen } from '@/components/lock-screen';
import { useLock } from '@/store/lock';

/**
 * Che cả app bằng màn hình khoá khi cần.
 *
 * Che lên trên chứ không thay thế: màn hình bên dưới vẫn nguyên, nên form đang nhập dở vẫn còn
 * sau khi mở khoá.
 */
export function AppLock({ children }: { children: ReactNode }) {
  const locked = useLock((state) => state.locked);
  const unlock = useLock((state) => state.unlock);

  useEffect(() => {
    const { leave, comeBack } = useLock.getState();

    if (AppState.currentState === 'active') comeBack();

    const subscription = AppState.addEventListener('change', (state) => {
      // iOS còn báo 'inactive', ví dụ khi kéo trung tâm thông báo xuống, và cả khi hộp thoại
      // Face ID hiện lên. Khoá theo nó thì vừa mở khoá xong lại bị khoá.
      if (state === 'background') leave();
      if (state === 'active') comeBack();
    });
    return () => subscription.remove();
  }, []);

  return (
    <>
      {/* aria-hidden: mắt không thấy nhưng trình đọc màn hình vẫn đọc được phần bị che bên dưới. */}
      <View style={styles.content} aria-hidden={locked}>
        {children}
      </View>
      {locked && (
        <Overlay>
          <LockScreen onUnlock={unlock} />
        </Overlay>
      )}
    </>
  );
}

/**
 * Trên iOS, màn hình dạng modal là một lớp riêng nằm trên toàn bộ cây React, z-index lớn mấy cũng
 * không vượt qua được. FullWindowOverlay gắn thẳng vào cửa sổ của app nên che được cả modal.
 * Android vẽ modal chung một chỗ với các màn hình khác, một View phủ kín là đủ.
 */
function Overlay({ children }: { children: ReactNode }) {
  if (Platform.OS === 'ios') return <FullWindowOverlay>{children}</FullWindowOverlay>;
  return <View style={StyleSheet.absoluteFill}>{children}</View>;
}

const styles = StyleSheet.create({
  content: {
    flex: 1,
  },
});
