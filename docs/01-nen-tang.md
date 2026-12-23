# Phần 1: Nền tảng

Phần này dựng màn hình chính bằng dữ liệu giả: thẻ số dư, bộ lọc Tất cả/Chi/Thu, danh sách giao dịch nhóm theo ngày, tự đổi theo chế độ sáng/tối. Cách chạy app nằm ở [README](../README.md).

## 1. React Native thật ra là gì

Trên web, React tạo ra thẻ DOM và trình duyệt vẽ chúng. Trên mobile không có trình duyệt. Code JavaScript chạy trong **Hermes** (engine JS cài kèm app), và React Native ra lệnh cho hệ điều hành tạo view gốc: `<View>` thành `UIView` trên iOS, `ViewGroup` trên Android.

Vì vậy:

- Không có `div`, `window`, `document`, file CSS hay selector.
- Thư viện npm chỉ dùng JavaScript thuần thì chạy được. Thư viện đụng tới DOM thì không.
- Nút bấm, cuộn, chữ là đồ thật của hệ điều hành, không phải mô phỏng.

Những tên bạn sẽ gặp:

| Tên | Vai trò | Tương đương trên web |
| --- | --- | --- |
| Metro | Bundler và dev server | Vite, webpack |
| Hermes | Engine chạy JS trên máy | V8 |
| Expo | Framework: thư viện native, router, công cụ build | Next.js |
| Expo Go | App dựng sẵn để chạy thử code của bạn | Gần giống CodeSandbox |

## 2. Đọc code theo thứ tự này

1. `src/types/transaction.ts`: hình dạng dữ liệu.
2. `src/constants/theme.ts` và `src/hooks/use-colors.ts`: design token và dark mode.
3. `src/components/app-text.tsx`: vì sao RN cần component chữ riêng.
4. `src/components/balance-card.tsx`: layout cơ bản.
5. `src/components/filter-bar.tsx`: nhận chạm.
6. `src/components/transaction-row.tsx`: một dòng danh sách và icon hệ thống.
7. `src/app/index.tsx`: ghép lại, có safe area và SectionList.
8. `src/app/_layout.tsx`: khung bọc mọi màn hình.

`src/lib/` là hàm thuần, không dính React. Đọc lúc nào cũng được.

> Phần 2 đã chuyển `src/app/index.tsx` vào `src/app/(tabs)/index.tsx`. Muốn xem đúng code của Phần 1, mở commit `b4e6f08`.

## 3. Bảng đối chiếu Web và React Native

| Web | React Native | Cần nhớ |
| --- | --- | --- |
| `<div>` | `<View>` | Không cuộn được, không chứa chữ trực tiếp |
| `<p>`, `<span>`, `<h1>` | `<Text>` | **Mọi** chuỗi phải nằm trong `<Text>` |
| `<button>`, `onClick` | `<Pressable>`, `onPress` | Không có hover |
| `<img>` | `<Image>` (expo-image) | Ảnh từ mạng phải tự đặt kích thước |
| `<input>` | `<TextInput>` | Phần 3 |
| `overflow: auto` | `<ScrollView>`, `<FlatList>`, `<SectionList>` | Phải chọn đúng component mới cuộn |
| `className` | `style={[a, b]}` | Phần tử sau ghi đè phần tử trước |
| `16px`, `1rem` | `16` | Đơn vị độc lập mật độ điểm ảnh |
| `100vh` | `flex: 1` | Lấp đầy phần tử cha |
| `@media (prefers-color-scheme)` | `useColorScheme()` | Là hook, đổi thì render lại |
| `env(safe-area-inset-top)` | `useSafeAreaInsets()` | Gần như màn hình nào cũng cần |

## 4. Năm khái niệm chính

### 4.1. Style không thừa hưởng

`<View style={{ color: 'white' }}>` không làm chữ bên trong trắng ra. Style chữ chỉ truyền từ `<Text>` sang `<Text>` lồng bên trong.

Cách xử lý phổ biến là tạo một component chữ duy nhất, ở đây là `AppText` với `variant` và `color`. Cả app dùng nó, không ai dùng `<Text>` trực tiếp. Đó cũng là lý do design system trên RN dựa vào component nhiều hơn là class.

### 4.2. Flexbox giống mà khác

Mọi `<View>` đã sẵn là `display: flex`. Ba mặc định khác với web:

| Thuộc tính | Web | React Native |
| --- | --- | --- |
| `flexDirection` | `row` | `column` |
| `flexShrink` | `1` | `0` |
| `position` | `static` | `relative` |

`flexShrink: 0` gây lỗi nhiều nhất: chữ dài đẩy phần tử bên cạnh văng ra ngoài màn hình. Trong `transaction-row.tsx`, `content: { flex: 1 }` cho phần ghi chú chiếm chỗ còn lại và được phép co, nên số tiền luôn nằm trong màn hình.

Ngoài ra margin không gộp vào nhau (không có margin collapse), và mọi thứ đều theo kiểu `border-box`.

### 4.3. Safe area

App vẽ tràn cả màn hình, kể cả phần dưới tai thỏ, thanh trạng thái và thanh Home. Bạn phải tự chừa chỗ. `src/app/index.tsx` xử lý hai cạnh theo hai cách:

- **Trên**: `paddingTop: insets.top` đặt ở `View` bọc ngoài. Khung cuộn bắt đầu dưới thanh trạng thái, nên tiêu đề ngày dính đúng chỗ.
- **Dưới**: `insets.bottom` cộng vào `contentContainerStyle`. Danh sách vẫn cuộn tràn xuống mép dưới, nhưng dòng cuối cùng dừng phía trên thanh Home.

Thử chuyển `paddingTop` xuống `contentContainerStyle` rồi cuộn: tiêu đề ngày sẽ dính lẫn vào đồng hồ.

### 4.4. Danh sách phải ảo hoá

`{items.map(...)}` trong `ScrollView` tạo view gốc cho **tất cả** phần tử ngay lập tức. Với 1.000 giao dịch, app khựng lại và tốn nhiều bộ nhớ.

`FlatList` và `SectionList` chỉ dựng phần gần khung nhìn, giống `react-window` nhưng có sẵn. `SectionList` thêm nhóm và tiêu đề dính.

Đừng đặt `FlatList` vào trong `ScrollView` cuộn cùng chiều: ảo hoá mất tác dụng và RN sẽ cảnh báo. Nội dung phía trên danh sách thì đưa vào `ListHeaderComponent`, như thẻ số dư ở đây.

### 4.5. Chạm khác với click

- **Vùng chạm**: ngón tay to hơn con trỏ. Apple khuyên tối thiểu 44pt, Google khuyên 48dp. Nút lọc cao 40, `hitSlop` mở vùng chạm lên 48.
- **Phản hồi khi nhấn**: không có `:active`. `Pressable` cho bạn hàm `style={({ pressed }) => ...}`.
- **Trình đọc màn hình**: `role` và `aria-*` dùng được như web.

## 5. Bẫy thường gặp

**Render có điều kiện với số hoặc chuỗi rỗng.** Trên web, dòng này chỉ hiện số 0 thừa. Trên RN, app báo lỗi vì số `0` nằm ngoài `<Text>`:

```tsx
{count && <Badge />}       // count = 0 thì lỗi
{count > 0 && <Badge />}   // đúng
```

**`lineHeight` là số tuyệt đối.** `lineHeight: 1.5` nghĩa là cao 1,5 đơn vị, chữ gần như biến mất.

**Ngày theo UTC.** `iso.slice(0, 10)` cho ngày UTC. Ở Việt Nam, giao dịch trước 7 giờ sáng sẽ nhảy sang hôm trước. Xem `toDayKey` trong `src/lib/date.ts`.

**Cài thư viện bằng `npm install`.** Dễ lấy phải bản không khớp với phần native của SDK. Dùng `npx expo install`.

## 6. Bài tập

Tự làm trước khi mở gợi ý. Lời giải đầy đủ nằm ở [01-loi-giai.md](01-loi-giai.md).

Nhánh `main` đã có sẵn lời giải bài 2 và bài 4. Muốn tự làm từ đầu thì quay về commit của Phần 1:

```bash
git switch -c bai-tap-phan-1 b4e6f08
```

**Bài 1. Làm quen với màn hình lỗi.** Trong `balance-card.tsx`, gõ chữ `abc` thẳng vào trong một `<View>`. Lưu lại, đọc thông báo lỗi trên điện thoại, rồi sửa.

**Bài 2. Thêm danh mục "Sức khoẻ".** Thêm `'health'` vào `CategoryId` rồi chạy `npm run typecheck`, để TypeScript chỉ cho bạn chỗ còn thiếu. Sau đó thêm một giao dịch mẫu dùng danh mục này.

<details>
<summary>Gợi ý</summary>

Icon: `{ ios: 'heart.fill', android: 'favorite', web: 'favorite' }`.

</details>

**Bài 3. Phá layout rồi sửa.** Trong `transaction-row.tsx`, xoá `flex: 1` của `content`, và đổi một ghi chú trong `mock-transactions.ts` thành câu thật dài. Quan sát số tiền, rồi giải thích bằng bảng ở mục 4.2.

**Bài 4. Sửa lỗi "Hôm nay" bị cũ.** App mobile không đóng khi người dùng rời đi, nó chỉ chuyển xuống nền. Mở app tối nay, sáng mai mở lại, màn hình vẫn ghi "Hôm nay" cho ngày hôm qua, vì `now` chỉ được tính một lần. Hãy cập nhật `now` mỗi khi app quay lại màn hình.

<details>
<summary>Gợi ý</summary>

`AppState` của `react-native` là phiên bản mobile của sự kiện `visibilitychange`.

</details>

<details>
<summary>Lời giải</summary>

```tsx
const [now, setNow] = useState(() => new Date());

useEffect(() => {
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') setNow(new Date());
  });
  return () => subscription.remove();
}, []);
```

</details>

**Bài 5. Cảm nhận ảo hoá.** Nhân dữ liệu mẫu lên khoảng 3.000 dòng (nhớ giữ `id` khác nhau). Cuộn thử với `SectionList`, rồi thay bằng `ScrollView` và `.map()`, so sánh thời gian mở màn hình.

## 7. Tự kiểm tra

Trả lời được mấy câu này là sẵn sàng sang Phần 2:

1. Vì sao `AppText` cần tồn tại?
2. `style` và `contentContainerStyle` của danh sách khác nhau thế nào?
3. Khi nào dùng `ScrollView`, khi nào dùng `FlatList`?
4. Vì sao `insets.top` và `insets.bottom` được đặt ở hai chỗ khác nhau?
5. Người dùng rời app rồi quay lại, state trong `useState` còn hay mất?

<details>
<summary>Đáp án câu 5</summary>

Thường là còn, vì app chỉ nằm dưới nền. Nhưng hệ điều hành có thể tắt hẳn app để lấy bộ nhớ, khi đó state mất sạch. Dữ liệu quan trọng phải ghi xuống máy, và đó là nội dung Phần 4.

</details>
