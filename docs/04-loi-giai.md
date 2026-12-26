# Lời giải Phần 4

Đề bài nằm ở [04-luu-tru.md](04-luu-tru.md#8-bài-tập). Code dưới đây viết theo dự án lúc xong Phần 4. Từ Phần 7, các hàm ghi được gộp thành `saveTransactions`.

## Bài 1. Nâng cấp database

Thêm vào **cuối** `MIGRATIONS` trong `src/db/database.ts`, không động tới phần tử đầu:

```ts
`ALTER TABLE transactions ADD COLUMN created_at TEXT NOT NULL DEFAULT '';
 UPDATE transactions SET created_at = occurred_at`,
```

- `NOT NULL` phải đi kèm `DEFAULT`, vì các dòng đang có cần một giá trị để điền vào cột mới. Nguy hiểm ở chỗ thiếu nó thì bảng **trống** vẫn chạy được, chỉ bảng đã có dữ liệu mới báo lỗi. Bạn cài mới để thử thì thấy ổn, còn người dùng cũ thì không mở được app.
- Người cài mới chạy cả hai bước, và ra cùng cấu trúc với người nâng cấp.

**Lưu ý khi sang Phần 6.** Phần 6 cũng thêm một bước, `ADD COLUMN receipt`. Nếu bạn đã chạy bài này trên điện thoại trước khi lấy code Phần 6, hãy giữ bước của bạn ở vị trí thứ 2 và đặt bước `receipt` ở vị trí thứ 3. Database trong máy chỉ nhớ con số "đã chạy 2 bước", không nhớ đó là hai bước nào.

`src/types/transaction.ts`:

```ts
/** Lúc giao dịch được ghi vào sổ, có thể sau `occurredAt` nhiều ngày. */
createdAt: string;
```

`src/db/transactions.ts`: thêm `createdAt: string` vào `TransactionRow`, thêm cột vào câu `SELECT`, và cho `insert` ghi thêm:

```ts
// trong SELECT
occurred_at AS occurredAt, created_at AS createdAt

// trong insert
await db.runAsync(
  `INSERT INTO transactions (id, type, amount, category_id, note, occurred_at, created_at)
   VALUES ($id, $type, $amount, $categoryId, $note, $occurredAt, $createdAt)`,
  { ...toParams(transaction), $createdAt: transaction.createdAt },
);
```

Câu `UPDATE` giữ nguyên, vì lúc ghi không đổi khi sửa.

`src/store/transactions.ts`: form không biết tới `createdAt`, store tự điền:

```ts
export type TransactionDraft = Omit<Transaction, 'id' | 'createdAt'>;

export const useTransactions = create<TransactionsStore>()((set, get) => ({
  // add
  const transaction = { ...draft, id: randomUUID(), createdAt: new Date().toISOString() };

  // update: giữ lại createdAt cũ
  const current = get().transactions.find((item) => item.id === id);
  if (!current) return;
  const transaction = { ...current, ...draft };
```

`src/data/mock-transactions.ts`: thêm `createdAt: now.toISOString()`.

`src/app/transaction/[id].tsx`:

```tsx
const createdAt = new Date(transaction.createdAt);

<Field label="Ghi lúc" value={`${formatTime(createdAt)}, ${formatFullDate(createdAt)}`} />
```

Làm đúng thì mở app lên dữ liệu cũ còn nguyên, và có thêm dòng "Ghi lúc".

## Bài 2. Giữ lại form đang nhập dở

`src/lib/form-draft.ts`:

```ts
import Storage from 'expo-sqlite/kv-store';

import type { FormValues } from '@/lib/transaction-form';

const KEY = 'transaction-form-draft';

export function saveFormDraft(values: FormValues) {
  Storage.setItemSync(KEY, JSON.stringify(values));
}

export function loadFormDraft(): FormValues | null {
  const json = Storage.getItemSync(KEY);
  if (!json) return null;

  const values = JSON.parse(json);
  // JSON không có kiểu ngày. Date lưu xuống thành chuỗi, đọc lên phải tự đổi lại.
  return { ...values, date: new Date(values.date) };
}

export function clearFormDraft() {
  Storage.removeItemSync(KEY);
}
```

`src/components/transaction-form.tsx`:

```tsx
const isNew = !transaction;
const [initial] = useState(() => toFormValues(transaction));
const [values, setValues] = useState(() =>
  transaction ? initial : (loadFormDraft() ?? initial),
);

const shouldKeep = isNew && !leaving && hasChanges(initial, values);

useEffect(() => {
  if (!shouldKeep) return;
  const subscription = AppState.addEventListener('change', (state) => {
    if (state === 'background') saveFormDraft(values);
  });
  return () => subscription.remove();
}, [shouldKeep, values]);
```

Gọi `if (isNew) clearFormDraft()` ở hai chỗ: trong `onConfirm` của hộp thoại "Bỏ những gì vừa nhập?", và trong `save` sau khi ghi thành công. Thiếu một trong hai thì bản nháp cũ sẽ hiện lại ở lần thêm sau.

- **Vì sao dùng hàm đồng bộ?** Sau khi xuống nền, app có thể bị tắt trước khi một `await` kịp xong. Lúc đọc cũng tiện hơn, vì có ngay giá trị cho `useState`.
- **Vì sao không thử trên bản web?** Hàm đồng bộ của `expo-sqlite` trên web cần `SharedArrayBuffer`, thứ mà trình duyệt chỉ bật khi server gửi thêm hai header đặc biệt. Mở form sẽ báo `SharedArrayBuffer is not defined`. Điện thoại không có giới hạn này.
- **Vì sao `initial` vẫn là form trống?** Để `hasChanges` biết form này đang có nội dung chưa lưu, và vẫn hỏi lại khi thoát.

## Bài 3. Đo transaction

```tsx
const make = (count: number, prefix: string): Transaction[] =>
  Array.from({ length: count }, (_, index) => ({
    id: `${prefix}-${index}`,
    type: 'expense',
    amount: 1_000 + index,
    categoryId: 'other',
    note: `Dòng thử ${index}`,
    occurredAt: new Date().toISOString(),
  }));

let start = performance.now();
for (const item of make(500, 'a')) await insertTransaction(item);
console.log('Từng dòng:', Math.round(performance.now() - start), 'ms');

start = performance.now();
await insertTransactions(make(500, 'b'));
console.log('Một transaction:', Math.round(performance.now() - start), 'ms');
```

Mỗi câu lệnh đứng riêng là một transaction riêng, và cuối mỗi transaction SQLite phải bảo đảm dữ liệu đã nằm hẳn trên ổ lưu trữ. Gộp lại thì chỉ phải chờ một lần. Trên bản web tôi đo được 5.787 ms và 136 ms.

Đo xong, xoá dữ liệu thử bằng `DELETE FROM transactions WHERE note LIKE 'Dòng thử%'` trong công cụ mở bằng Shift + M.

## Bài 4. Đọc theo tháng bằng SQL

```ts
export async function selectMonth(month: string): Promise<Transaction[]> {
  const [year, monthNumber] = month.split('-').map(Number);
  // Đầu tháng theo giờ của máy, đổi sang UTC để so được với cột occurred_at.
  const from = new Date(year, monthNumber - 1, 1).toISOString();
  const to = new Date(year, monthNumber, 1).toISOString();

  const db = await getDatabase();
  const rows = await db.getAllAsync<TransactionRow>(
    `SELECT id, type, amount, category_id AS categoryId, note, occurred_at AS occurredAt
     FROM transactions
     WHERE occurred_at >= ? AND occurred_at < ?`,
    from,
    to,
  );
  return rows.map(toTransaction);
}
```

Với 11.001 dòng, `LIKE '2026-12%'` trả về 405 dòng còn cách trên trả về 409. Bốn dòng thiếu là những khoản trước 7 giờ sáng ngày 1.

Dùng `< đầu tháng sau` thay cho `<= cuối tháng này`, để khỏi phải nghĩ tháng có bao nhiêu ngày và giây cuối cùng là mấy.

Cũng với số dòng đó, bản web đọc **toàn bộ** hết 85 ms. Vì vậy app chưa cần cách này.

## Bài 5. Giả lập ghi hỏng

- **Ghi trước, đổi màn hình sau** (code hiện tại): hiện "Chưa lưu được", form còn nguyên chữ, danh sách không đổi. Người dùng biết là chưa lưu và thử lại được.
- **Đổi màn hình trước, ghi sau**: giao dịch đã nằm trong danh sách và số dư đã đổi, dù app báo lỗi. Bấm Lưu lần nữa thì có hai dòng. Tắt app mở lại thì mất cả hai.

Web hay làm kiểu thứ hai (optimistic update) vì mạng chậm hàng trăm mili giây. Ghi xuống máy chỉ mất vài mili giây nên không đáng để đánh đổi.

## Tự kiểm tra

1. **Vì sao không sửa migration cũ?** Máy đã qua bước đó sẽ không chạy lại. Người cũ và người mới sẽ có hai cấu trúc khác nhau.
2. **Vì sao `user_version` nằm cùng transaction?** Nếu bảng đã đổi mà số chưa kịp ghi, lần sau app chạy lại bước đó và hỏng vì bảng đã tồn tại.
3. **Vì sao không chờ lúc đóng app?** Hệ điều hành có thể tắt app mà không cho chạy thêm dòng code nào.
4. **Vì sao tháng hiện tại là `null`?** Để "tháng này" luôn tính theo lúc đang xem. Lưu cứng `"2026-12"` thì sang tháng 1 app vẫn đứng ở tháng 12.
5. **Khi nào bỏ cách đọc hết?** Khi đo trên máy thật thấy mở app chậm, hoặc khi dữ liệu có thể tăng không giới hạn như tin nhắn.
