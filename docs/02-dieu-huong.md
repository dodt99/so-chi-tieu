# Phần 2: Điều hướng

Phần này biến một màn hình thành một app nhiều màn hình: hai tab, trang chi tiết giao dịch, và modal lọc theo danh mục. Lời giải bài tập nằm ở [02-loi-giai.md](02-loi-giai.md).

## 1. Khác biệt lớn nhất: màn hình cũ vẫn sống

Trên web, sang trang mới thì trang cũ biến mất. Trên mobile, các màn hình **chồng lên nhau** như một xấp giấy:

```text
        ┌───────────────────┐
        │ transaction/mock-3│  ← đang thấy
      ┌─┴─────────────────┐ │
      │ transaction/mock-1│─┘
    ┌─┴─────────────────┐ │
    │ (tabs)            │─┘   ← vẫn mounted, giữ nguyên vị trí cuộn và state
    └───────────────────┘
```

Hệ quả bạn sẽ gặp ngay:

- Quay lại thì danh sách vẫn ở đúng chỗ đang cuộn. Không phải làm gì thêm.
- `useEffect(..., [])` ở màn hình dưới **không chạy lại** khi quay về, vì nó chưa từng unmount. Cần làm gì đó mỗi lần màn hình hiện ra thì dùng `useFocusEffect` của `expo-router`.
- Timer hay video ở màn hình bị che vẫn chạy, phải tự dừng.

Tab cũng vậy: mỗi tab được dựng ở lần mở đầu tiên, sau đó sống mãi.

## 2. Đọc code theo thứ tự này

1. `src/app/_layout.tsx`: Stack gốc, khai báo cách từng màn hình hiện ra.
2. `src/app/(tabs)/_layout.tsx`: thanh tab.
3. `src/components/transaction-row.tsx`: `Link` tới trang chi tiết.
4. `src/app/transaction/[id].tsx`: nhận `id`, xử lý khi không tìm thấy.
5. `src/components/category-button.tsx` và `src/app/filter.tsx`: mở modal và trả kết quả về.
6. `src/app/(tabs)/index.tsx`: đọc bộ lọc từ params.
7. `src/app/(tabs)/stats.tsx`: đi từ tab này sang tab khác.

So với Phần 1, `src/app/index.tsx` đã chuyển vào `src/app/(tabs)/`. Hook `useNow` và component `AppIcon` được tách ra vì giờ nhiều nơi dùng chung.

## 3. Bảng đối chiếu với Next.js

| Next.js (App Router) | Expo Router | Cần nhớ |
| --- | --- | --- |
| `app/about/page.tsx` | `app/about.tsx` | Tên file chính là route, không cần `page` |
| `layout.tsx` | `_layout.tsx` | Chọn kiểu điều hướng: `Stack`, `Tabs` |
| `(group)` | `(group)` | Giống hệt |
| `[id]` | `[id]` | Giống hệt |
| `not-found.tsx` | `+not-found.tsx` | |
| `<Link href>` | `<Link href>` | Chữ nằm trong `<Text>`, muốn bọc thứ khác thì `asChild` |
| `useSearchParams`, `useParams` | `useLocalSearchParams` | Một hook cho cả hai |
| `router.push`, `router.back` | `useRouter()` cùng tên | Thêm `dismissTo`, `dismissAll` |

## 4. Năm khái niệm chính

### 4.1. Lồng Stack và Tabs

```text
Stack (src/app/_layout.tsx)
├── (tabs)              Tabs
│   ├── index           Giao dịch
│   └── stats           Thống kê
├── transaction/[id]    che cả thanh tab
└── filter              modal
```

Quy tắc: màn hình nào cần che thanh tab thì đặt **ngoài** `(tabs)`. Đặt `transaction/[id]` vào trong `(tabs)` thì nó sẽ thành một tab.

### 4.2. Các cách di chuyển

| Cách | Kết quả |
| --- | --- |
| `<Link href>` hoặc `navigate` | Chồng thêm màn hình. Nếu đang đứng đúng ở đích thì không làm gì |
| `push` | Luôn chồng thêm, kể cả khi trùng |
| `replace` | Thay màn hình hiện tại, không quay lại được. Dùng sau khi đăng nhập |
| `back` | Gỡ một màn hình |
| `dismissTo` | Gỡ dần cho tới khi gặp màn hình đích |

Mặc định nên dùng `Link`. Với `push`, người dùng chạm nhanh hai lần vào một dòng sẽ mở hai trang chi tiết chồng nhau, và phải bấm Back hai lần.

### 4.3. Params: chỉ chứa chuỗi, và không đáng tin

- **Chỉ truyền `id`, không truyền cả object.** Params nằm trong URL. Truyền object thì phải chuyển thành chuỗi, và nó sẽ cũ ngay khi giao dịch bị sửa ở nơi khác.
- **Luôn kiểm tra.** `useLocalSearchParams<{ category?: string }>()` chỉ là lời hứa với TypeScript. Người dùng có thể mở deep link với giá trị bất kỳ, nên `isCategoryId` kiểm tra trước khi dùng.

### 4.4. State hay params?

Màn hình chính có hai bộ lọc, cất ở hai chỗ:

| Bộ lọc | Nơi cất | Vì sao |
| --- | --- | --- |
| Thu / Chi | `useState` | Chỉ màn hình này đọc và ghi |
| Danh mục | params | Modal và tab Thống kê cũng đặt được giá trị này |

Modal là một màn hình riêng, không nhận `onSelect` qua props được. Nó trả kết quả bằng cách quay về `/` kèm params mới:

```tsx
router.dismissTo({ pathname: '/', params: { category: 'food' } });
```

### 4.5. Deep link có sẵn

Mỗi file route tự động có một đường dẫn mở được từ bên ngoài: `sochitieu://transaction/mock-1`. Tên `sochitieu` khai báo ở `scheme` trong `app.json`.

Khi mở thẳng vào màn hình con, bên dưới nó không có gì cả, nên không có chỗ để quay về. `unstable_settings.anchor` trong `_layout.tsx` đặt sẵn `(tabs)` ở dưới. Trên bản web, bạn thử bằng cách gõ thẳng `/transaction/mock-1` lên thanh địa chỉ.

## 5. Hai nền tảng, hai thói quen

- **iOS**: vuốt từ mép trái để quay lại, vuốt modal xuống để đóng. Modal không có nút nào, nên `filter.tsx` thêm nút "Đóng" riêng cho iOS bằng `Platform.OS === 'ios'`.
- **Android**: có nút hoặc cử chỉ Back của hệ thống. Stack và Tabs tự xử lý, bạn không phải viết gì.

Hỏi "Bạn có chắc muốn thoát?" khi form chưa lưu là chuyện của Phần 3.

## 6. Bẫy thường gặp

**`Link asChild` làm mất style dạng hàm.** `Link` trộn style của nó với style của phần tử con theo kiểu object. Hai cách viết này đều hỏng:

```tsx
<Link href="/" asChild>
  <Pressable style={({ pressed }) => ({ opacity: pressed ? 0.6 : 1 })} />  {/* mất style */}
</Link>

<Link href="/" asChild>
  <Pressable style={[styles.a, styles.b]} />  {/* báo lỗi khi phát triển */}
</Link>
```

Cách xử lý: để `Pressable` trống và đặt style vào `View` bên trong, xem `transaction-row.tsx`.

**Cộng thừa safe area.** Thanh tab đã tự chừa chỗ cho thanh Home. Màn hình trong tab mà cộng thêm `insets.bottom` sẽ thừa một khoảng trống. Màn hình ngoài tab thì vẫn phải tự cộng.

**Chữ tiếng Việt bị cắt dấu.** Nhiều thư viện tính chiều cao vừa khít chữ tiếng Anh. Nhãn tab "Giao dịch" mất dấu nặng cho tới khi chia lại chiều cao trong `(tabs)/_layout.tsx`. Luôn thử với chữ có dấu như "ộ", "ị", "Ẩ".

**Nội dung chui dưới thanh tiêu đề trên iPhone.** Từ iOS 26, thanh tiêu đề của Stack mặc định trong suốt (kiểu Liquid Glass), nên phần đầu màn hình bị che. Có hai cách xử lý:

- `headerTransparent: false`: thanh tiêu đề đặc, nội dung bắt đầu bên dưới nó. Dự án này chọn cách này vì iOS và Android giống nhau.
- `contentInsetAdjustmentBehavior="automatic"` trên `ScrollView` hoặc `FlatList`: giữ hiệu ứng trong suốt, iOS tự đẩy nội dung xuống. iOS cũng tự cộng phần thanh Home, nên phải bỏ `insets.bottom`.

**Tiêu đề nút Back hiện "(tabs)".** iOS lấy tên màn hình trước làm chữ cạnh mũi tên. `headerBackButtonDisplayMode: 'minimal'` chỉ giữ mũi tên.

## 7. Bài tập

**Bài 1. Chạm hai lần.** Thêm `push` vào `Link` trong `transaction-row.tsx`. Chạm thật nhanh hai lần vào một dòng rồi bấm Back. Bỏ `push` ra và thử lại.

**Bài 2. Modal nửa màn hình.** Đổi `filter` từ `modal` sang `formSheet`, mở ở nửa màn hình và kéo lên được hết cỡ. Bài này chỉ thấy khác trên điện thoại.

**Bài 3. Chạm tab để cuộn lên đầu.** Trong hầu hết app, chạm lại vào tab đang mở sẽ cuộn lên đầu trang. Làm điều đó cho tab Thống kê.

**Bài 4. Từ chi tiết về danh sách đã lọc.** Thêm link "Xem tất cả Ăn uống" vào trang chi tiết, đưa về trang chủ với đúng danh mục. Mở chồng ba trang chi tiết rồi bấm thử: phải về thẳng trang chủ, không để lại trang nào ở giữa.

**Bài 5. Bỏ anchor.** Xoá `unstable_settings` trong `src/app/_layout.tsx`, rồi trên bản web mở thẳng `/transaction/mock-1`. Điều gì biến mất, và vì sao?

## 8. Tự kiểm tra

1. Mở trang chi tiết rồi quay về, `useEffect(..., [])` của trang chủ có chạy lại không?
2. Khi nào dùng `replace` thay cho `push`?
3. Vì sao chỉ truyền `id` mà không truyền cả giao dịch?
4. Vì sao bộ lọc danh mục nằm trong params, còn Thu/Chi nằm trong `useState`?
5. Vì sao `(tabs)/index.tsx` không cộng `insets.bottom` mà `transaction/[id].tsx` thì có?
