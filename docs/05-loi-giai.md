# Lời giải Phần 5

Đề bài nằm ở [05-cu-chi-va-chuyen-dong.md](05-cu-chi-va-chuyen-dong.md#9-bài-tập).

Bài 1, 2, 4, 5 đã được chạy thử bằng cảm ứng giả lập trên trình duyệt. Bài 3 chỉ có ý nghĩa trên điện thoại, vì trình duyệt không tách hai thread.

## Bài 1. Nút + co lại khi nhấn

`src/components/add-button.tsx`, đổi `View` của hình tròn thành `Animated.View` (từ `react-native-reanimated`):

```tsx
<Animated.View
  style={[
    styles.circle,
    {
      backgroundColor: colors.primary,
      transform: [{ scale: pressed ? 0.88 : 1 }],
      transitionProperty: 'transform',
      transitionDuration: 120,
    },
  ]}>
```

`pressed` là state bình thường, chỉ đổi hai lần: lúc nhấn và lúc thả. Không có gì bám theo ngón tay nên không cần shared value.

## Bài 2. Hất nhanh để xoá

`src/components/swipe-to-delete.tsx`:

```tsx
/** Hất nhanh hơn mức này (dp mỗi giây) thì xoá luôn dù chưa kéo đủ xa. */
const FLICK_VELOCITY = -1000;

// trong onDeactivate
const flicked = event.velocityX < FLICK_VELOCITY && translateX.get() < -40;

if (event.canceled || !(armed.get() || flicked)) {
```

- Vận tốc **âm** là đi sang trái, nên so sánh bằng `<`.
- Vẫn đòi tối thiểu 40dp. Không có điều kiện này thì một cú quẹt rất ngắn lúc cuộn cũng đủ xoá.

Vì sao app không làm sẵn? Khi hất nhanh, không có tiếng rung báo trước là sắp xoá. Với một hành động mất dữ liệu, tôi chọn cách chắc chắn hơn. App thư thường cho hất, vì thư xoá rồi vẫn nằm trong thùng rác.

## Bài 3. Tận mắt thấy hai thread

`src/app/(tabs)/stats.tsx`, đặt dưới `<MonthStepper />`, với `Button` lấy từ `react-native`:

```tsx
<Button
  title="Chặn JS 3 giây"
  onPress={() => {
    const end = Date.now() + 3000;
    while (Date.now() < end);
  }}
/>
```

Trong 3 giây đó:

| Thứ | Chạy ở | Kết quả |
| --- | --- | --- |
| Cột mờ đi theo ngón tay | UI thread | Vẫn mượt |
| Cuộn trang | UI thread | Vẫn cuộn |
| Dòng chữ "Thứ ba, 22/12: …" | JS thread | Đứng im |
| Tiếng "tách" | JS thread | Im lặng, rồi dồn lại lúc hết 3 giây |
| Bấm nút khác | JS thread | Không phản ứng, rồi chạy bù |

Trên web, cùng đoạn code đó làm cả trang đứng hình. Xoá nút này đi sau khi thử xong.

## Bài 4. Đường trung bình

`src/components/daily-chart.tsx`:

```tsx
// Chia cho số ngày đã qua, không chia cho cả tháng.
const average = totals.reduce((sum, total) => sum + total, 0) / (lastIndex + 1);

// đặt sau các <Bar />, để đường nằm trên cột
<View
  style={[
    styles.average,
    { backgroundColor: colors.textMuted, bottom: `${(average / top) * 100}%` },
  ]}
/>

// dưới hàng số ngày
<AppText variant="caption" color="textMuted">
  Đường ngang: trung bình {formatVnd(Math.round(average))} mỗi ngày
</AppText>

// styles
average: {
  position: 'absolute',
  left: 0,
  right: 0,
  height: 1.5,
},
```

Tháng này mới tới ngày 24 thì chia cho 24. Chia cho 31 là coi như 7 ngày chưa tới đều không chi đồng nào, và con số sẽ thấp hơn thực tế. `lastIndex` đã tính sẵn điều đó.

## Bài 5. Vuốt phải để sửa

`src/components/swipe-to-delete.tsx`, thêm prop `onEdit: () => void`:

```tsx
activeOffsetX: [-12, 12], // nhận cả hai chiều, và bỏ dòng failOffsetX

// trong onUpdate: bỏ Math.min(0, …), và so khoảng cách bất kể chiều nào
const x = startX.get() + event.translationX;
const isPast = width > 0 && Math.abs(x) > width * DELETE_RATIO;

// đầu onDeactivate
if (!event.canceled && armed.get() && translateX.get() > 0) {
  scheduleOnRN(onEdit);
  armed.set(false);
  translateX.set(withSpring(0, { overshootClamping: true }));
  return;
}
```

Nền xanh là một lớp thứ hai nằm cạnh lớp đỏ, mỗi lớp chỉ hiện khi dòng đi về phía của nó:

```tsx
const editStyle = useAnimatedStyle(() => ({
  opacity: translateX.get() > 0 ? 1 : 0,
}));

<Animated.View
  aria-hidden
  style={[
    styles.action,
    { backgroundColor: colors.primary, alignItems: 'flex-start' },
    editStyle,
  ]}>
  <Animated.View style={iconStyle}>
    <AppIcon name={{ ios: 'pencil', android: 'edit', web: 'edit' }} color={colors.onPrimary} />
  </Animated.View>
</Animated.View>
```

`src/components/transaction-row.tsx`, với `const router = useRouter()`:

```tsx
<SwipeToDelete
  onDelete={onDelete}
  onEdit={() =>
    router.navigate({ pathname: '/transaction/[id]/edit', params: { id: transaction.id } })
  }>
```

- `router` là đối tượng của JS thread, nên phải đi qua `scheduleOnRN`.
- Dòng phải trượt về chỗ cũ. Mở form là rời đi tạm thời, lúc quay lại người dùng cần thấy danh sách bình thường.

## Tự kiểm tra

1. **Vì sao vẫn bám tay khi React bận?** Nhận ngón tay, chạy worklet và vẽ đều ở UI thread. React bận là chuyện của JS thread.
2. **Vì sao giữ ở hai chỗ?** Shared value cho phần phải đổi từng khung hình là độ mờ của cột. State cho dòng chữ, vì chữ do React vẽ.
3. **Bỏ `failOffsetY`?** Cuộn hơi chéo một chút là dòng bị kéo ngang, và danh sách khựng lại.
4. **Vì sao `scheduleOnRN` nằm trong `if`?** `onUpdate` chạy tới 120 lần mỗi giây. Nhắn mỗi lần thì JS thread ngập việc, và máy rung liên tục không ngừng.
5. **Vì sao xoá ngay?** App có thể bị tắt trong 5 giây chờ đó. Lúc mở lại, giao dịch người dùng tưởng đã xoá vẫn còn.
