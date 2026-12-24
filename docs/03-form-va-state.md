# Phần 3: Form và state

Từ phần này app bắt đầu có ích: bạn thêm và sửa được giao dịch, số dư và thống kê đổi theo. Lời giải bài tập nằm ở [03-loi-giai.md](03-loi-giai.md).

> Từ Phần 4, store đọc và ghi qua SQLite, và nút xoá đã có sẵn. Muốn xem đúng code của Phần 3, mở commit `8be1c7d`.

Phần này có thêm hai thư viện, nên lấy code về xong phải chạy:

```bash
npm install
```

## 1. Khác biệt lớn nhất: bàn phím chiếm nửa màn hình

Trên máy tính, bàn phím nằm trên bàn. Trên điện thoại, nó trồi lên và **che mất nửa dưới app của bạn**. Không ai tự dời giao diện giúp bạn cả.

Cách xử lý rẻ nhất là sắp xếp sao cho không có gì cần né:

```text
┌─────────────────────┐
│ Huỷ   Thêm    Lưu   │ ← nút Lưu ở đây, bàn phím không với tới
│ [Chi] [Thu]         │
│ Số tiền             │ ← các ô phải gõ nằm ở nửa trên
│ Ghi chú             │
├─────────────────────┤
│ Danh mục            │ ← nửa dưới chỉ toàn thứ để chạm,
│ Ngày                │   không cần bàn phím
└─────────────────────┘
```

Đó là lý do nhiều app đặt nút Lưu ở góc trên bên phải thay vì cuối form như trên web.

## 2. Thử trên điện thoại trước

Bản web không có bàn phím ảo, nên những điều dưới đây chỉ thấy được trên máy thật:

1. Bấm **+**. Bàn phím số tự mở, ô số tiền sẵn sàng để gõ.
2. Gõ `45000`, xem số tự thành `45.000`.
3. Bàn phím đang mở, chạm thẳng vào một danh mục. Nó phải được chọn ngay từ lần chạm đầu.
4. Kéo nhẹ form lên. Bàn phím phải đóng lại.
5. Đang nhập dở, thử thoát bằng mọi cách: nút Huỷ, vuốt modal xuống (iPhone), nút Back (Android). Lần nào cũng phải hỏi lại.

## 3. Đọc code theo thứ tự này

1. `src/store/transactions.ts`: nơi giữ dữ liệu, thay cho việc import thẳng dữ liệu giả.
2. `src/lib/transaction-form.ts`: đổi qua lại giữa chữ trên form và dữ liệu thật, kiểm tra lỗi. Toàn hàm thuần, không dính tới React.
3. `src/components/transaction-form.tsx`: phần chính của bài.
4. `src/app/transaction/new.tsx` và `src/app/transaction/[id]/edit.tsx`: hai màn hình dùng chung một form.
5. `src/lib/confirm.ts`: hộp thoại hỏi lại.
6. `src/components/add-button.tsx`: nút nổi, thay cho `position: fixed`.

`choice-bar.tsx` được tách ra từ `filter-bar.tsx` của Phần 1, giờ dùng cho cả bộ lọc, loại giao dịch và danh mục.

## 4. Bảng đối chiếu với web

| Web | React Native | Cần nhớ |
| --- | --- | --- |
| `onChange={e => e.target.value}` | `onChangeText={text => ...}` | Nhận thẳng chuỗi |
| `<form onSubmit>`, `FormData`, `required` | Không có | Tự làm bằng state và `onPress` |
| `<input type="number">` | `inputMode="numeric"` | Chỉ đổi loại bàn phím. Người dùng vẫn dán chữ vào được |
| `<label for>` | `aria-label` trên ô nhập | Chạm vào nhãn không focus ô |
| `<select>`, `<input type="radio">` | Không có | Tự làm bằng `Pressable`, nhớ đặt `role` |
| Phím Tab | `onSubmitEditing` và `ref.current.focus()` | Tự nối ô này sang ô kia |
| `beforeunload`, `useBlocker` | `usePreventRemove` | Chặn được cả cử chỉ vuốt và nút Back |
| `window.confirm()` | `Alert.alert()` | Không chặn code, câu trả lời đến qua callback |
| `position: fixed` | `position: 'absolute'` | Đặt trong `View` cha không cuộn |
| `localStorage` | Không có | Phần 4 dùng SQLite |

## 5. Năm khái niệm chính

### 5.1. Ba thuộc tính cho ScrollView có ô nhập

```tsx
<ScrollView
  keyboardShouldPersistTaps="handled"
  keyboardDismissMode="on-drag"
  automaticallyAdjustKeyboardInsets>
```

- **`keyboardShouldPersistTaps="handled"`** gần như bắt buộc. Mặc định, khi bàn phím đang mở thì lần chạm đầu tiên chỉ để đóng nó, nên người dùng phải chạm nút hai lần. Thiếu dòng này là một trong những lỗi phổ biến nhất của app React Native.
- **`keyboardDismissMode="on-drag"`**: kéo là đóng bàn phím. Cần thiết vì bàn phím số của iPhone **không có phím Xong**.
- **`automaticallyAdjustKeyboardInsets`** (chỉ iOS): chừa thêm khoảng trống ở cuối bằng chiều cao bàn phím.

Bạn sẽ gặp `KeyboardAvoidingView` trong hầu hết bài hướng dẫn. Nó so vị trí của mình **trong khung cha** với vị trí bàn phím **trên màn hình**, nên đặt dưới thanh tiêu đề hoặc trong modal là lệch, phải bù bằng `keyboardVerticalOffset`. Chỉ dùng khi thật sự cần một thứ dính ngay trên bàn phím, như ô nhập của app chat.

### 5.2. State giữ số, màn hình hiện chữ

```tsx
value={values.amount === null ? '' : formatAmount(values.amount)}   // 45000 → "45.000"
onChangeText={(text) => change({ amount: parseAmount(text) })}      // "45.000" → 45000
```

- `amount` là `null` khi ô trống, không phải `0`. "Chưa nhập" và "nhập số 0" là hai chuyện khác nhau.
- Đừng dùng `Number(text)`. `Number('45.000')` ra **45**, vì JavaScript hiểu dấu chấm là dấu thập phân.

### 5.3. Báo lỗi đúng lúc

Form được kiểm tra lại mỗi lần render, nhưng lỗi chỉ hiện sau khi bấm Lưu lần đầu:

```tsx
const result = validateForm(values);
const errors = attempted && !result.ok ? result.errors : {};
```

Không cần `useEffect`, cũng không cần state riêng cho lỗi. Sửa xong ô nào, lỗi ở ô đó tự biến mất.

`validateForm` trả về hoặc `draft`, hoặc `errors`. Nhờ vậy TypeScript không cho bạn lưu khi chưa kiểm tra `result.ok`.

Form này chỉ có năm trường nên `useState` là đủ. Form lớn hơn thì React Hook Form vẫn chạy trên React Native, chỉ khác là phải bọc mỗi ô bằng `Controller`, vì không có DOM để `register` gắn vào.

### 5.4. Chặn thoát khi chưa lưu

```tsx
const allowLeaving = usePreventRemove(hasChanges(initial, values) && !leaving, ({ repeat }) =>
  confirm({ ..., onConfirm: () => { setLeaving(true); repeat(); } }),
);
```

- `repeat()` chạy lại đúng thao tác vừa bị chặn, bạn không cần biết người dùng đã thoát bằng cách nào.
- Lúc lưu, form vẫn đang "có thay đổi", nên phải gỡ lớp chặn trước khi thoát. Quên bước này thì bấm Lưu cũng bị hỏi "Bỏ những gì vừa nhập?".
- Gỡ bằng hai lệnh đi cùng nhau: `allowLeaving()` có tác dụng ngay, còn `setLeaving(true)` giữ cho lớp chặn không bật lại ở lần render sau.
- `hasChanges` so giá trị, không đếm số lần gõ. Sửa rồi trả lại như cũ thì không bị hỏi.

### 5.5. Zustand: chọn đúng thứ cần

Zustand chạy y hệt trên web. Điều cần giữ là selector phải trả về **thứ đã có sẵn** trong store:

```tsx
// Đúng: lấy mảng gốc rồi tính trong component
const transactions = useTransactions((state) => state.transactions);
const totals = expensesByCategory(transactions);

// Sai: mỗi lần gọi tạo ra một mảng mới, render lại vô tận rồi app sập
const totals = useTransactions((state) => expensesByCategory(state.transactions));
```

Form cũng không ghi thẳng vào store. Nó sửa trên bản sao bằng `useState`, bấm Lưu mới ghi. Nhờ vậy nút Huỷ chỉ việc bỏ bản sao đi.

## 6. Bẫy thường gặp

**Chạm Lưu hai lần thành hai giao dịch.** Lúc modal trượt xuống, nút Lưu vẫn bấm được. Chặn bằng `useRef`, vì ref đổi ngay còn state phải chờ lần render sau.

**Sửa chữ trong lúc đang gõ.** Đừng `trim()` hay viết hoa trong `onChangeText`. Bộ gõ tiếng Việt còn đang ghép dấu, sửa chuỗi giữa chừng dễ làm mất dấu hoặc lặp chữ. Hãy xử lý lúc lưu.

**Ô nhập có chữ đen trên nền đen.** `TextInput` không thừa hưởng màu hay cỡ chữ. Phải tự đặt `color`, `fontSize` và `placeholderTextColor`.

**Đặt `lineHeight` cho `TextInput`.** Trên iOS chữ sẽ lệch khỏi giữa ô. Muốn ô cao hơn thì dùng `paddingVertical` hoặc `minHeight`.

**`crypto.randomUUID()` không tồn tại.** Hermes chỉ có JavaScript thuần, không có các API của trình duyệt. Dùng `expo-crypto`.

**`Alert.alert` im lặng trên web.** Bản web của nó là hàm rỗng, nên `confirm.ts` chuyển sang `window.confirm`.

**Nút nổi che dòng cuối.** Danh sách phải chừa thêm chỗ ở cuối bằng `contentContainerStyle`, xem `ADD_BUTTON_SPACE`.

## 7. Bài tập

**Bài 1. Xoá giao dịch.** Thêm nút "Xoá giao dịch" ở cuối form sửa, hỏi lại trước khi xoá. Để ý hai chỗ: xoá xong nên về màn hình nào, và nếu đang sửa dở thì người dùng bị hỏi mấy lần?

**Bài 2. Chọn sẵn danh mục.** Đang lọc "Hoá đơn" mà bấm **+** thì form nên chọn sẵn "Hoá đơn". Dùng lại cách truyền params của Phần 2.

**Bài 3. Gợi ý số tiền.** Gõ `45` thì hiện ba nút `45.000 ₫`, `450.000 ₫`, `4.500.000 ₫`, chạm là điền luôn. Làm xong, thử xoá `keyboardShouldPersistTaps` rồi chạm lại các nút này trên điện thoại.

**Bài 4. Làm sập app bằng selector.** Trong `stats.tsx`, gộp hai dòng thành `useTransactions((state) => expensesByCategory(state.transactions))` rồi mở tab Thống kê. Nhiều bài viết khuyên thêm `useShallow`, bạn thử xem có cứu được không và giải thích vì sao.

**Bài 5. Chạm hai lần.** Xoá dòng `if (savedRef.current) return;` rồi chạm Lưu hai lần thật nhanh. Vì sao không dùng luôn state `leaving` để chặn?

## 8. Tự kiểm tra

1. Vì sao nút Lưu nằm trên thanh tiêu đề mà không ở cuối form?
2. `inputMode="numeric"` có bảo đảm người dùng chỉ nhập được số không?
3. Vì sao `amount` dùng `null` cho ô trống thay vì `0`?
4. Vì sao form giữ bản sao trong `useState` mà không sửa thẳng vào store?
5. Tắt hẳn app rồi mở lại, giao dịch vừa thêm còn không?
