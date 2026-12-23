# Lời giải Phần 2

Đề bài nằm ở [02-dieu-huong.md](02-dieu-huong.md#7-bài-tập).

## Bài 1. Chạm hai lần

```tsx
<Link href={{ pathname: '/transaction/[id]', params: { id: transaction.id } }} push asChild>
```

Có `push`, hai lần chạm tạo ra hai trang chi tiết giống nhau, bấm Back một lần vẫn thấy trang chi tiết. Không có `push`, lần chạm thứ hai nhận ra đang đứng đúng ở đích nên bỏ qua.

Mở một giao dịch **khác** từ trang chi tiết thì cả hai cách đều chồng thêm màn hình, vì `id` khác nhau.

## Bài 2. Modal nửa màn hình

Trong `src/app/_layout.tsx`:

```tsx
<Stack.Screen
  name="filter"
  options={{
    title: 'Lọc theo danh mục',
    presentation: 'formSheet',
    sheetAllowedDetents: [0.5, 1],
    sheetGrabberVisible: true,
  }}
/>
```

`sheetAllowedDetents` là các nấc dừng, tính theo tỉ lệ chiều cao màn hình và xếp từ nhỏ đến lớn. `sheetGrabberVisible` hiện thanh kéo nhỏ, chỉ có trên iOS.

## Bài 3. Chạm tab để cuộn lên đầu

Trong `src/app/(tabs)/stats.tsx`:

```tsx
import { Link, useScrollToTop } from 'expo-router';
import { useRef } from 'react';
import { Pressable, ScrollView, StyleSheet, View, type ScrollViewInstance } from 'react-native';

// trong StatsScreen
const scrollRef = useRef<ScrollViewInstance>(null);
useScrollToTop(scrollRef);

// gắn vào danh sách
<ScrollView ref={scrollRef} contentContainerStyle={styles.content}>
```

Hook này cũng chạy với `SectionList` ở tab Giao dịch, nhưng ở SDK 58 kiểu dữ liệu của hai bên chưa khớp nên TypeScript báo lỗi.

## Bài 4. Từ chi tiết về danh sách đã lọc

Trong `src/app/transaction/[id].tsx`, thêm `Link` vào import từ `expo-router`, rồi đặt đoạn này phía trên phần "Cùng danh mục":

```tsx
<Link href={{ pathname: '/', params: { category: transaction.categoryId } }} dismissTo>
  <AppText variant="bodyStrong" color="income">
    Xem tất cả {category.label}
  </AppText>
</Link>
```

`dismissTo` gỡ mọi trang chi tiết đang chồng ở trên cho tới khi gặp trang chủ.

## Bài 5. Bỏ anchor

Mũi tên quay lại trên thanh tiêu đề biến mất. Stack lúc này chỉ có đúng một màn hình là trang chi tiết, bên dưới không có gì để quay về. Người dùng mở app từ một đường link sẽ bị kẹt ở đó.

## Tự kiểm tra

1. **`useEffect` có chạy lại không?** Không. Trang chủ vẫn mounted bên dưới. Muốn chạy mỗi lần hiện ra thì dùng `useFocusEffect`.
2. **Khi nào dùng `replace`?** Khi quay lại màn hình cũ là vô nghĩa, ví dụ sau khi đăng nhập xong không nên Back về trang đăng nhập.
3. **Vì sao chỉ truyền `id`?** Params là chuỗi trong URL, và bản sao của object sẽ cũ khi dữ liệu gốc thay đổi. Truyền `id` rồi đọc từ một nguồn duy nhất thì luôn đúng.
4. **Vì sao hai bộ lọc ở hai chỗ?** Danh mục do màn hình khác đặt giúp nên phải nằm ở nơi cả hai cùng với tới. Thu/Chi chỉ trang chủ dùng, `useState` là đủ.
5. **Vì sao `insets.bottom` khác nhau?** Trang chủ nằm trên thanh tab, và thanh tab đã tự chừa chỗ. Trang chi tiết che cả thanh tab, chạm tới mép dưới màn hình, nên phải tự chừa.
