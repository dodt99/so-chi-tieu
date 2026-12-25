# Lời giải Phần 6

Đề bài nằm ở [06-tinh-nang-cua-may.md](06-tinh-nang-cua-may.md#9-bài-tập).

Bài 1 tới 4 đã được chạy thử trên trình duyệt, với cảm ứng giả lập và một "hệ điều hành giả" thay cho thông báo và vân tay. Chưa bài nào được thử trên điện thoại thật. Bài 5 không chạy thử được ở đây, vì cần điện thoại và công cụ build.

## Bài 1. Dấu kẹp giấy

`src/components/transaction-row.tsx`, bọc dòng chữ phụ trong một `View` nằm ngang:

```tsx
<View style={styles.caption}>
  <AppText variant="caption" color="textMuted">
    {caption ?? `${category.label} · ${formatTime(new Date(transaction.occurredAt))}`}
  </AppText>
  {transaction.receipt && (
    <View accessible aria-label="Có ảnh hoá đơn">
      <AppIcon
        name={{ ios: 'paperclip', android: 'attach_file', web: 'attach_file' }}
        color={colors.textMuted}
        size={14}
      />
    </View>
  )}
</View>
```

```tsx
caption: {
  flexDirection: 'row',
  alignItems: 'center',
  gap: Spacing.xs,
},
```

Icon không có chữ nên trình đọc màn hình không biết đọc gì. `aria-label` nằm trên `View` bọc ngoài, kèm `accessible` để nó được tính là một phần tử.

## Bài 2. Chọn thời gian khoá

`src/store/settings.ts`: thêm `lockAfter: number` vào `Settings`, và `lockAfter: 1` vào `DEFAULTS`.

Chỉ vậy là máy có cài đặt cũ cũng chạy đúng, vì `load` trải `DEFAULTS` ra trước rồi mới đè bản ghi đã lưu lên. So với thêm một cột trong SQLite thì nhẹ hơn hẳn, đó là lý do cài đặt lẻ nằm trong `kv-store`.

`src/store/lock.ts`: bỏ hằng `GRACE_MS`, đọc cài đặt đúng lúc cần:

```ts
const grace = useSettings.getState().settings.lockAfter * 60_000;
if (elapsed >= 0 && elapsed < grace) set({ locked: false });
```

Chọn "ngay lập tức" thì `grace` bằng 0, `elapsed < 0` không bao giờ đúng, nên lần nào cũng hỏi. Không cần viết riêng một nhánh cho nó.

`src/app/(tabs)/settings.tsx`:

```tsx
const LOCK_AFTER_CHOICES: Choice<string>[] = [
  { value: '0', label: 'Ngay lập tức' },
  { value: '1', label: '1 phút' },
  { value: '5', label: '5 phút' },
];

// trong LockCard, sau SwitchRow
{lockEnabled && (
  <ChoiceBar
    label="Khoá sau khi rời app"
    choices={LOCK_AFTER_CHOICES}
    value={String(lockAfter)}
    onChange={(minutes) => attempt(() => change({ lockAfter: Number(minutes) }))}
  />
)}
```

Nhớ sửa câu mô tả của công tắc, vì nó đang ghi cứng "sau hơn một phút".

Dùng thử "ngay lập tức" trên Android rồi chụp một hoá đơn: máy ảnh là ứng dụng khác, nên chụp xong là phải mở khoá. Đó là cái giá của lựa chọn này, và là lý do mặc định nên có vài phút ân hạn.

## Bài 3. Phóng to hoá đơn

`src/components/zoomable.tsx`:

```tsx
import type { ReactNode } from 'react';
import { StyleSheet } from 'react-native';
import {
  GestureDetector,
  usePanGesture,
  usePinchGesture,
  useSimultaneousGestures,
} from 'react-native-gesture-handler';
import Animated, {
  measure,
  useAnimatedRef,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

const MAX_SCALE = 5;

/** Phóng to bằng hai ngón, và kéo để xem phần bị khuất. */
export function Zoomable({ children }: { children: ReactNode }) {
  const frameRef = useAnimatedRef<Animated.View>();
  const scale = useSharedValue(1);
  const x = useSharedValue(0);
  const y = useSharedValue(0);

  /** Phóng to gấp đôi thì mỗi bên khuất đi nửa bề ngang. Không cho kéo quá mép ảnh. */
  const limit = (value: number, size: number) => {
    'worklet';
    const max = (size * (scale.get() - 1)) / 2;
    return Math.min(Math.max(value, -max), max);
  };

  const pinch = usePinchGesture({
    onUpdate: (event) => {
      // scaleChange là tỉ lệ so với lần trước, nên nhân dồn vào mà không cần nhớ mức ban đầu.
      scale.set(Math.min(Math.max(scale.get() * event.scaleChange, 1), MAX_SCALE));
    },
    onDeactivate: () => {
      const frame = measure(frameRef);
      if (!frame) return;
      // Thu nhỏ lại thì chỗ đang xem có thể đã nằm ngoài ảnh.
      x.set(withTiming(limit(x.get(), frame.width)));
      y.set(withTiming(limit(y.get(), frame.height)));
    },
  });

  const pan = usePanGesture({
    averageTouches: true,
    onUpdate: (event) => {
      const frame = measure(frameRef);
      if (!frame) return;
      x.set(limit(x.get() + event.changeX, frame.width));
      y.set(limit(y.get() + event.changeY, frame.height));
    },
  });

  const style = useAnimatedStyle(() => ({
    // Thứ tự quan trọng như trong CSS: dời trước, phóng sau, thì quãng dời không bị nhân lên.
    transform: [{ translateX: x.get() }, { translateY: y.get() }, { scale: scale.get() }],
  }));

  return (
    <GestureDetector gesture={useSimultaneousGestures(pinch, pan)}>
      {/* Khung đứng yên để đo và nhận ngón tay, chỉ lớp bên trong phóng to. */}
      <Animated.View ref={frameRef} style={styles.frame}>
        <Animated.View style={[styles.fill, style]}>{children}</Animated.View>
      </Animated.View>
    </GestureDetector>
  );
}

const styles = StyleSheet.create({
  frame: {
    flex: 1,
    overflow: 'hidden',
  },
  fill: {
    flex: 1,
  },
});
```

`src/app/transaction/[id]/receipt.tsx`: bọc `<ReceiptImage>` trong `<Zoomable>`.

- Hai cử chỉ chạy **cùng lúc** (`useSimultaneousGestures`), khác với biểu đồ ở Phần 5 nơi chúng giành nhau.
- Phóng to quanh tâm khung chứ không quanh hai ngón tay. Muốn đúng như app Ảnh thì phải bù thêm `x`, `y` theo `event.focalX`, `event.focalY`.

## Bài 4. Đừng nhắc khi đã ghi

Lúc 21:00 không có code nào của bạn chạy, nên không thể "đợi tới giờ rồi kiểm tra". Phải làm ngược lại: đặt sẵn lịch riêng cho từng ngày, và gỡ lịch của hôm nay **ngay khi** người dùng ghi một giao dịch.

`src/lib/reminder.ts`, thay `scheduleReminder` và `cancelReminder`, thêm `import { addDays } from '@/lib/date'`:

```ts
/** Đặt sẵn từng này ngày. Người dùng bỏ app lâu hơn thì thôi nhắc, và như vậy cũng hợp lý. */
const DAYS_AHEAD = 7;

/** Đặt lịch riêng cho từng ngày tới, bỏ qua hôm nay nếu đã ghi rồi. */
export async function scheduleReminders(time: number, skipToday: boolean) {
  // Lịch lặp mỗi ngày do bản app trước đặt vẫn nằm trong máy, phải tự gỡ.
  await cancelScheduledNotificationAsync(REMINDER_ID);

  const now = new Date();
  for (let day = 0; day < DAYS_AHEAD; day++) {
    const identifier = `${REMINDER_ID}-${day}`;
    const date = addDays(now, day);
    date.setHours(Math.floor(time / 60), time % 60, 0, 0);

    if (date <= now || (day === 0 && skipToday)) {
      await cancelScheduledNotificationAsync(identifier);
      continue;
    }
    await scheduleNotificationAsync({
      identifier,
      content: CONTENT,
      trigger: { type: SchedulableTriggerInputTypes.DATE, date, channelId: CHANNEL_ID },
    });
  }
}

export async function cancelReminders() {
  for (let day = 0; day < DAYS_AHEAD; day++) {
    await cancelScheduledNotificationAsync(`${REMINDER_ID}-${day}`);
  }
}
```

`src/hooks/use-reminder-sync.ts`:

```ts
import { useEffect } from 'react';

import { useNow } from '@/hooks/use-now';
import { toDayKey } from '@/lib/date';
import { scheduleReminders } from '@/lib/reminder';
import { useSettings } from '@/store/settings';
import { useTransactions } from '@/store/transactions';

/** Giữ lịch nhắc khớp với cài đặt và với việc hôm nay đã ghi gì chưa. */
export function useReminderSync() {
  const now = useNow();
  const today = toDayKey(now);
  const { reminderEnabled, reminderTime } = useSettings((state) => state.settings);
  const recordedToday = useTransactions((state) =>
    state.transactions.some((item) => toDayKey(new Date(item.occurredAt)) === today),
  );

  useEffect(() => {
    if (reminderEnabled) scheduleReminders(reminderTime, recordedToday).catch(console.warn);
  }, [now, reminderEnabled, reminderTime, recordedToday]);
}
```

Ghép lại:

- `src/app/_layout.tsx`: gọi `useReminderSync()` trong `ReminderLink`, cạnh `useReminderLink()`.
- `src/hooks/use-load-app.ts`: bỏ dòng `scheduleReminder`, hook trên đã lo.
- `src/app/(tabs)/settings.tsx`: công tắc chỉ còn xin quyền và đổi cài đặt. Lúc tắt thì gọi `cancelReminders()`. Nút đổi giờ chỉ gọi `change({ reminderTime: time })`.

Ba điều rút ra:

- **Lịch cũ không tự mất.** Bản app trước đã giao lịch `daily-reminder` cho hệ điều hành. Không gỡ nó thì người dùng cập nhật app xong nhận hai lời nhắc. Giống migration, chỉ là dữ liệu nằm ở chỗ khác.
- **Có đánh đổi.** Không mở app 7 ngày thì hết nhắc. Đừng đặt sẵn cả năm: iOS chỉ giữ 64 lịch gần nhất cho mỗi app.
- **Hook này viết theo kiểu quen thuộc của React:** mô tả lịch *nên* thế nào theo dữ liệu hiện có, thay vì rải lệnh đặt và gỡ khắp nơi.

## Bài 5. Build app của bạn

Bốn chỗ sẽ khác:

1. Màn hình chính có biểu tượng riêng và tên **Sổ Chi Tiêu**.
2. Hộp thoại xin quyền ghi tên Sổ Chi Tiêu, và trên iPhone có câu giải thích lấy từ `app.json`. Câu của Expo Go là tiếng Anh.
3. iPhone có Face ID thì quét khuôn mặt, lần đầu có hộp thoại xin phép.
4. Thông báo mang tên app của bạn. Android dùng hình cuốn sổ trong `assets/images/notification-icon.png`.

Và sổ trống trơn, vì đây là một app khác với Expo Go.

Hình thông báo của Android phải là hình **trắng trên nền trong suốt**. Hệ thống chỉ lấy phần độ trong suốt rồi tự tô màu, nên đưa biểu tượng đầy màu vào thì chỉ còn một ô vuông trắng.

Xong thì cất thay đổi vào nhánh thử rồi quay lại nhánh chính. Thư mục `android/` và `ios/` không nằm trong git nên vẫn còn đó, xoá đi cũng được vì chúng luôn sinh lại từ `app.json`:

```bash
git add -A
```

```bash
git commit -m "Thử build app riêng"
```

```bash
git switch main
```

```bash
npm install
```

## Tự kiểm tra

1. Hộp thoại gần như chỉ có một lần. Hỏi lúc người dùng chưa hiểu để làm gì thì họ từ chối, và bạn mất luôn cơ hội.
2. Không có gì hiện ra. `request` trả lời ngay là "không", và nút trông như bị hỏng.
3. Đường dẫn tới thư mục của app trên iOS có thể đổi sau khi cập nhật. Tên file thì không.
4. Lúc quay lại, hệ điều hành hiện hình cũ của app trước khi JavaScript kịp chạy, nên nội dung lộ ra trong chớp mắt.
5. Câu đó nằm ở phần native. Expo Go đã được build sẵn với câu của nó, còn `app.json` của bạn chỉ có tác dụng khi build app riêng.
