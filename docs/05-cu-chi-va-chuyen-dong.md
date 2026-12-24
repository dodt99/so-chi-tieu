# Phần 5: Cử chỉ và chuyển động

Từ phần này app có cảm giác của một app thật: vuốt trái để xoá và bấm Hoàn tác nếu lỡ tay, kéo ngón tay trên biểu đồ để đọc từng ngày, máy rung nhẹ đúng lúc. Lời giải bài tập nằm ở [05-loi-giai.md](05-loi-giai.md).

Phần này thêm thư viện rung. Tắt dev server đang chạy, rồi:

```bash
npm install
```

```bash
npx expo start
```

## 1. Khác biệt lớn nhất: có hai thread, và ngón tay ở thread kia

Trên web, JavaScript và phần lớn việc vẽ dùng chung một thread. Trong React Native chúng tách riêng:

```text
UI thread    nhận ngón tay ──→ [worklet] ──→ vẽ khung hình kế tiếp
                                  │  ▲
                   scheduleOnRN   │  │  shared value
                                  ▼  │
JS thread    React render, store, SQLite, gọi API, thư viện rung
```

Máy 120 Hz chỉ có khoảng 8 ms cho mỗi khung hình. Nếu ngón tay phải đi vòng qua JS thread, chỉ cần React đang bận render là dòng đang kéo khựng lại, và người dùng cảm thấy ngay.

Vì vậy code bám theo ngón tay được viết thành **worklet**: những hàm nhỏ chạy thẳng trên UI thread. Trong phần này:

- Vị trí của dòng, màu của cột: UI thread lo, từng khung hình.
- Chữ, dữ liệu, rung: JS thread lo, và chỉ khi có chuyện đáng báo.

## 2. Thử trên điện thoại trước

1. Kéo **chậm** một giao dịch sang trái. Qua khoảng 40% bề ngang, máy rung nhẹ và thùng rác to lên. Kéo ngược lại thì rung lần nữa, thả tay ra không xoá gì.
2. Kéo quá mốc rồi thả. Dòng trượt đi, thanh **Hoàn tác** hiện trong 5 giây. Bấm thử.
3. Cuộn danh sách thật nhanh, cố tình vuốt hơi chéo. Danh sách phải cuộn mà không dòng nào bị lệch.
4. Sang tab Thống kê, kéo ngang trên biểu đồ. Mỗi lần sang ngày khác có một tiếng "tách".
5. Bật **Giảm chuyển động** trong Cài đặt trợ năng của máy, tắt hẳn app rồi mở lại. Các cột hiện ra ngay thay vì mọc lên.

Không thấy rung? iPhone không rung khi đang ở chế độ tiết kiệm pin, hoặc khi đã tắt rung trong Cài đặt.

Bản web không có vuốt để xoá, nên phần này phải thử trên điện thoại.

## 3. Đọc code theo thứ tự này

1. `src/lib/haptics.ts`: ba kiểu rung của cả app.
2. `src/components/swipe-to-delete.tsx`: phần chính của bài.
3. `src/components/transaction-row.tsx`: gắn vuốt vào dòng, và đường xoá cho người dùng trình đọc màn hình.
4. `src/app/(tabs)/index.tsx`: xoá, giữ lại dòng vừa xoá, hoàn tác.
5. `src/components/undo-bar.tsx`: chuyển động lúc hiện và lúc biến mất.
6. `src/components/daily-chart.tsx` và `src/lib/chart.ts`: biểu đồ vẽ bằng `View`.

## 4. Bảng đối chiếu với web

| Web | React Native | Cần nhớ |
| --- | --- | --- |
| `pointerdown`, `pointermove`, `pointerup` | `usePanGesture({ onActivate, onUpdate, onDeactivate })` | Thư viện báo "đây là một cú kéo", không phải từng sự kiện rời |
| `element.style.transform = ...` trong `pointermove` | `useSharedValue` và `useAnimatedStyle` | Cùng ý tưởng: đổi thẳng, không qua render |
| `transition: width 300ms` | `transitionProperty`, `transitionDuration` | Reanimated 4 dùng gần như nguyên cú pháp CSS |
| `@keyframes` | `animationName: { from: {...} }` | Chỉ trên `Animated.View` |
| `AnimatePresence` | `entering`, `exiting` | Chạy được cả khi component đã bị gỡ |
| `prefers-reduced-motion` | `useReducedMotion()` | `withTiming`, `withSpring` tự tuân theo, CSS transition thì không |
| `touch-action: pan-y` | `activeOffsetX`, `failOffsetY` | Tự khai báo ai được nhận cử chỉ |
| `navigator.vibrate(50)` | `expo-haptics` | Có nhiều kiểu rung, mỗi kiểu mang một ý nghĩa |

**Tài liệu cũ rất nhiều.** Gesture Handler 3 và Reanimated 4 đổi tên khá nhiều thứ. Gặp cột bên trái thì đổi sang cột bên phải:

| Bài viết cũ | Trong app này |
| --- | --- |
| `Gesture.Pan().onStart().onEnd()` | `usePanGesture({ onActivate, onDeactivate })` |
| `runOnJS(fn)(value)` | `scheduleOnRN(fn, value)` |
| `x.value = 10` | `x.set(10)` |
| `PanResponder`, `Animated` của React Native | Hai thư viện trên |

## 5. Năm khái niệm chính

### 5.1. Shared value: giống ref, nhưng cả hai thread cùng thấy

```tsx
const translateX = useSharedValue(0);

translateX.set(-80);            // không render lại
useAnimatedStyle(() => ({       // chạy lại trên UI thread mỗi khi translateX đổi
  transform: [{ translateX: translateX.get() }],
}));
```

Hầu hết bài viết dùng `translateX.value`. Hai cách làm cùng một việc, nhưng Reanimated khuyên dùng `get()` và `set()` khi bật React Compiler, như dự án này. ESLint không nhắc bạn chuyện đó.

### 5.2. Worklet không gọi thẳng được code JS thường

`tick()` nằm ở JS thread. Gọi thẳng từ `onUpdate` là app báo lỗi. Phải gửi lời nhắn:

```tsx
scheduleOnRN(tick);
scheduleOnRN(showDay, index); // tham số viết tiếp phía sau
```

Hàm đặt trong `usePanGesture`, `useAnimatedStyle` hay callback của `withTiming` tự thành worklet. Hàm bạn tự viết rồi gọi từ đó, như `selectAt` trong biểu đồ, thì phải ghi `'worklet'` ở dòng đầu.

Mỗi lời nhắn là việc thêm cho JS thread. `onUpdate` chạy tới 120 lần mỗi giây, nên chỉ nhắn khi **đi qua một mốc**: vượt ngưỡng xoá, hoặc sang ngày khác.

### 5.3. Nhiều cử chỉ cùng muốn một ngón tay

Khi bạn chạm vào một dòng, có ba thứ đang chờ: nhấn để mở chi tiết, cuộn dọc, và vuốt ngang. Lúc mới chạm chưa ai biết bạn định làm gì, nên mỗi bên nêu điều kiện của mình:

```tsx
activeOffsetX: -12,       // đi sang trái đủ 12dp: của tôi
failOffsetX: 12,          // đi sang phải: không phải của tôi
failOffsetY: [-12, 12],   // đi dọc trước: nhường cho cuộn
```

Khi vuốt ngang được nhận, cú nhấn tự bị huỷ, nên thả tay ra không mở nhầm trang chi tiết.

Biểu đồ nhận cả chạm lẫn kéo: `useCompetingGestures(pan, tap)`, bên nào được nhận trước thì bên kia bị huỷ.

### 5.4. Ba cách tạo chuyển động, chọn theo thứ gây ra nó

| Chuyển động do | Dùng | Ví dụ trong app |
| --- | --- | --- |
| Ngón tay | Shared value | Dòng đang kéo, cột mờ đi |
| Dữ liệu đổi | CSS transition | Thanh danh mục, chiều cao cột |
| Component hiện ra hoặc biến mất | `entering`, `exiting` | Thanh Hoàn tác |

Khi thả tay, dùng `withSpring` cho thứ **trượt về chỗ cũ** và truyền cho nó vận tốc của ngón tay, để không có khoảnh khắc khựng lại. Dùng `withTiming` cho thứ cần **đi hẳn** trong một khoảng thời gian biết trước.

### 5.5. Hoàn tác tốt hơn hỏi lại

Hộp "Bạn có chắc không?" bắt mọi người trả lời, kể cả khi họ không nhầm. Sau vài lần thì ai cũng bấm Xoá theo phản xạ, và hộp thoại hết tác dụng.

App xoá thật ngay lập tức, rồi giữ giao dịch đó trong state 5 giây. Bấm Hoàn tác là ghi lại với đúng `id` cũ. Cách ngược lại, đợi hết 5 giây mới xoá, sẽ sai nếu hệ điều hành tắt app giữa chừng: dòng đã xoá hiện lại.

Nút xoá trong form sửa vẫn hỏi lại, vì lúc đó bạn rời khỏi màn hình.

## 6. Rung đúng chỗ

Rung là một câu nói, không phải trang trí. App chỉ rung khi có điều cần báo mà mắt có thể bỏ sót:

- `tick`: vừa qua một mốc. Ngón tay đang che đúng chỗ cần nhìn, nên tay phải "nghe" thay mắt.
- `success`: đã lưu.
- `failure`: có lỗi. Đặt sẵn trong `showError` nên màn hình nào cũng có.

Đừng rung cho mọi lần chạm. Rung liên tục thì không ai còn để ý nữa.

## 7. Người không vuốt được

Khi bật VoiceOver hoặc TalkBack, vuốt ngang là cử chỉ của trình đọc màn hình, không tới được app. Cử chỉ nào cũng cần một đường khác:

- Dòng giao dịch khai báo `accessibilityActions`, người dùng chọn "Xoá" từ danh sách hành động.
- Biểu đồ khai báo là thanh trượt, vuốt lên xuống để nghe từng ngày.

## 8. Bẫy thường gặp

**Quên `GestureHandlerRootView`.** Mọi cử chỉ phải nằm trong thẻ này, đặt một lần ở `_layout.tsx` gốc. Thiếu nó thì app báo lỗi ngay khi mở màn hình có cử chỉ.

**Đọc `shared.get()` lúc render.** Giá trị đổi không làm render lại, nên màn hình giữ số cũ. Chỉ đọc trong worklet hoặc trong hàm xử lý sự kiện.

**`setState` trong `onUpdate`.** Mỗi khung hình một lần render, và bạn quay lại đúng vấn đề mà worklet sinh ra để tránh.

**Bỏ qua `event.canceled`.** Có cuộc gọi đến giữa lúc đang kéo, cử chỉ cũng kết thúc. Coi đó là thả tay thì giao dịch bị xoá dù không ai muốn.

**Thử hiệu năng trên bản phát triển.** Bản này chậm hơn bản thật nhiều. Trước khi kết luận là giật, chạy thử bằng:

```bash
npx expo start --no-dev --minify
```

**Android vuốt từ mép phải.** Đó là cử chỉ Back của hệ thống, app không nhận được. Hãy bắt đầu vuốt từ giữa dòng, và đừng thiết kế thứ gì bắt buộc phải vuốt từ mép.

**`height` tốn hơn `transform`.** Đổi `height` thì phải dàn lại bố cục mỗi khung hình. Với một dòng hay 31 cột trong nửa giây thì không sao, nhưng thứ bám theo ngón tay thì hãy dùng `transform` và `opacity`, y như trên web.

## 9. Bài tập

**Bài 1. Nút + co lại khi nhấn.** Thu nút về 88% trong lúc nhấn giữ. Chỉ dùng CSS transition, không cần shared value.

**Bài 2. Hất nhanh để xoá.** Hiện phải kéo đủ 40%. Cho phép hất thật nhanh cũng xoá được, dù chưa kéo đủ xa. Kéo chậm một đoạn ngắn thì vẫn không được xoá.

**Bài 3. Tận mắt thấy hai thread.** Đặt một nút trong tab Thống kê, bấm vào thì chạy vòng lặp rỗng 3 giây. Bấm xong, kéo ngay trên biểu đồ. Thứ gì vẫn chạy, thứ gì đứng im? Đoán trước rồi mới thử.

**Bài 4. Đường trung bình.** Vẽ một đường ngang trên biểu đồ ở mức chi trung bình mỗi ngày. Để ý: tháng này mới tới ngày 24 thì chia cho bao nhiêu?

**Bài 5. Vuốt phải để sửa.** Kéo sang phải thì hiện nền xanh với cây bút, thả tay thì mở form sửa. Vuốt trái vẫn phải xoá được như cũ.

## 10. Tự kiểm tra

1. Vì sao dòng vẫn bám ngón tay khi React đang bận render?
2. Vì sao biểu đồ giữ ngày đang chọn ở cả shared value lẫn state?
3. Bỏ `failOffsetY` đi thì chuyện gì xảy ra khi cuộn danh sách?
4. Vì sao `scheduleOnRN(tick)` nằm trong `if` chứ không gọi mỗi lần `onUpdate`?
5. Vì sao xoá ngay rồi cho hoàn tác, thay vì đợi 5 giây rồi mới xoá?
