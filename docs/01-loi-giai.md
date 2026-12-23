# Lời giải Phần 1

Đề bài nằm ở [01-nen-tang.md](01-nen-tang.md#6-bài-tập).

## Bài 1. Màn hình lỗi

Gõ `abc` thẳng vào `<View>`, điện thoại báo:

```text
Text strings must be rendered within a <Text> component.
```

View gốc của iOS và Android không biết vẽ chữ, chỉ `<Text>` mới biết. Sửa bằng cách bọc chữ lại: `<AppText>abc</AppText>`.

## Bài 2. Danh mục "Sức khoẻ"

```tsx
// src/types/transaction.ts
  | 'health'

// src/constants/categories.ts
health: {
  label: 'Sức khoẻ',
  icon: { ios: 'heart.fill', android: 'favorite', web: 'favorite' },
},

// src/data/mock-transactions.ts
[0, '08:45', 'expense', 150_000, 'health', 'Mua thuốc cảm'],
```

Nếu chỉ sửa file đầu, `Record<CategoryId, Category>` khiến TypeScript báo lỗi ngay ở `categories.ts`. Kiểu dữ liệu nhắc giúp bạn chỗ còn thiếu.

## Bài 3. Phá layout

Xoá `flex: 1` gây ra hai lỗi:

- **Ghi chú dài** đẩy số tiền ra ngoài màn hình, vì `flexShrink` của RN mặc định là `0`, không chịu co lại.
- **Ghi chú ngắn** làm số tiền dính sát vào chữ, vì không còn gì chiếm chỗ trống ở giữa.

Chỉ thêm `flexShrink: 1` thì hết lỗi đầu, còn lỗi sau. `flex: 1` sửa cả hai: vừa được co, vừa chiếm hết chỗ còn lại.

## Bài 4. "Hôm nay" bị cũ

```tsx
const [now, setNow] = useState(() => new Date());

useEffect(() => {
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'active') setNow(new Date());
  });
  return () => subscription.remove();
}, []);
```

## Bài 5. Ảo hoá

```tsx
import { MOCK_TRANSACTIONS as BASE } from '@/data/mock-transactions';

const MOCK_TRANSACTIONS = Array.from({ length: 130 }, (_, round) =>
  BASE.map((t) => ({ ...t, id: `${t.id}-${round}` })),
).flat();
```

Kết quả đo trên bản web với khoảng 3.000 dòng. Số trên điện thoại sẽ khác, nhưng chênh lệch thì cùng chiều:

| | Thời gian mở | Số phần tử được dựng |
| --- | --- | --- |
| `SectionList` | khoảng 0,15 giây | khoảng 900 |
| `ScrollView` + `.map()` | khoảng 1,6 giây | khoảng 24.000 |

## Tự kiểm tra

1. **Vì sao cần `AppText`?** Chữ không thừa hưởng style từ `<View>`. Không có nó, bạn phải tự đặt màu và cỡ chữ ở mọi nơi, và dễ bị chữ đen trên nền tối.
2. **`style` khác gì `contentContainerStyle`?** `style` là khung nhìn đứng yên. `contentContainerStyle` là phần nội dung cuộn bên trong khung đó.
3. **`ScrollView` hay `FlatList`?** `ScrollView` cho nội dung ngắn, biết trước, như form hay trang cài đặt. `FlatList` cho danh sách dài hoặc chưa biết độ dài.
4. **Vì sao `insets` đặt ở hai chỗ?** Phía trên cần đẩy cả khung xuống để tiêu đề ngày dính dưới thanh trạng thái. Phía dưới chỉ cần chừa chỗ ở cuối nội dung, để danh sách vẫn cuộn tràn tới mép.
5. **Rời app rồi quay lại, state còn không?** Thường là còn, nhưng hệ điều hành có thể tắt app để lấy bộ nhớ và state sẽ mất. Phần 4 giải quyết bằng SQLite.
