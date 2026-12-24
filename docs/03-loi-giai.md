# Lời giải Phần 3

Đề bài nằm ở [03-form-va-state.md](03-form-va-state.md#7-bài-tập).

## Bài 1. Xoá giao dịch

Thêm hành động vào `src/store/transactions.ts`:

```ts
// trong type TransactionsStore
remove: (id: string) => void;

// trong create(...)
remove: (id) =>
  set((state) => ({
    transactions: state.transactions.filter((item) => item.id !== id),
  })),
```

Trong `src/components/transaction-form.tsx`, thêm prop `onDelete?: () => void`, import thêm `Pressable`, rồi:

```tsx
const remove = () =>
  confirm({
    title: 'Xoá giao dịch này?',
    message: 'Bạn không thể hoàn tác.',
    cancelLabel: 'Giữ lại',
    confirmLabel: 'Xoá',
    onConfirm: () => {
      savedRef.current = true;
      setLeaving(true);
      allowLeaving();
      router.dismissTo('/');
      onDelete?.();
    },
  });

// cuối ScrollView
{onDelete && (
  <Pressable role="button" onPress={remove} style={styles.delete}>
    <AppText variant="bodyStrong" color="danger">
      Xoá giao dịch
    </AppText>
  </Pressable>
)}

// trong StyleSheet
delete: {
  minHeight: 48,
  alignItems: 'center',
  justifyContent: 'center',
},
```

Trong `src/app/transaction/[id]/edit.tsx`:

```tsx
const remove = useTransactions((state) => state.remove);

<TransactionForm
  transaction={transaction}
  onSave={(draft) => update(id, draft)}
  onDelete={() => remove(id)}
/>
```

- **Về đâu?** Về trang chủ bằng `dismissTo('/')`. Dùng `back()` thì rơi vào trang chi tiết của giao dịch vừa xoá, và thấy "Giao dịch này không còn tồn tại".
- **Hỏi mấy lần?** Một lần, nhờ `setLeaving(true)` và `allowLeaving()` gỡ lớp chặn trước khi thoát. Quên cả hai thì sau khi đồng ý xoá, người dùng còn bị hỏi tiếp "Bỏ những gì vừa nhập?".

## Bài 2. Chọn sẵn danh mục

`src/components/add-button.tsx` nhận danh mục và gửi qua params:

```tsx
export function AddButton({ categoryId }: { categoryId: CategoryId | null }) {
  // ...
  <Link
    href={{
      pathname: '/transaction/new',
      params: categoryId ? { category: categoryId } : {},
    }}
    asChild>
```

`src/app/(tabs)/index.tsx`:

```tsx
<AddButton categoryId={categoryId} />
```

`src/app/transaction/new.tsx` đọc và kiểm tra params:

```tsx
const { category } = useLocalSearchParams<{ category?: string }>();

return (
  <TransactionForm onSave={add} defaultCategoryId={isCategoryId(category) ? category : null} />
);
```

`TransactionForm` nhận thêm prop `defaultCategoryId?: CategoryId | null` và đưa vào **giá trị ban đầu**:

```tsx
const [initial] = useState(() => toFormValues(transaction, defaultCategoryId));
```

```ts
// src/lib/transaction-form.ts
export function toFormValues(
  transaction?: Transaction,
  defaultCategoryId: CategoryId | null = null,
): FormValues {
  if (!transaction) {
    return {
      type: 'expense',
      amount: null,
      categoryId: defaultCategoryId,
      note: '',
      date: new Date(),
    };
  }
  // phần còn lại giữ nguyên
```

Đặt vào giá trị ban đầu chứ không gọi `change(...)` sau khi mở, nên `hasChanges` vẫn là `false`. Mở form ra rồi đóng ngay sẽ không bị hỏi.

## Bài 3. Gợi ý số tiền

```ts
// src/lib/transaction-form.ts
export function suggestAmounts(amount: number | null): number[] {
  if (!amount || amount >= 1_000) return [];
  return [1_000, 10_000, 100_000].map((factor) => amount * factor);
}
```

Trong form, đặt ngay dưới ô số tiền, bên trong cùng `Field`:

```tsx
<ChoiceBar
  label="Gợi ý số tiền"
  choices={suggestAmounts(values.amount).map((amount) => ({
    value: String(amount),
    label: formatVnd(amount),
  }))}
  value={null}
  onChange={(amount) => change({ amount: Number(amount) })}
/>
```

Các nút gợi ý được tính từ `values.amount` nên không cần thêm state.

Khi xoá `keyboardShouldPersistTaps`, chạm lần đầu chỉ đóng bàn phím, chạm lần hai nút mới ăn. Bản web không có bàn phím ảo nên không thấy khác biệt.

## Bài 4. Làm sập app bằng selector

App sập với lỗi `Maximum update depth exceeded`. Khi phát triển, bạn còn thấy cảnh báo `The result of getSnapshot should be cached to avoid an infinite loop`.

Zustand so kết quả lần này với lần trước bằng `Object.is`. `expensesByCategory` luôn tạo mảng mới, nên lần nào cũng bị coi là "đã thay đổi", và component render mãi.

`useShallow` **không cứu được**. Nó so từng phần tử của mảng, nhưng cũng chỉ bằng `Object.is`, mà mỗi phần tử ở đây lại là một object mới. `useShallow` chỉ có ích khi các phần tử giữ nguyên, ví dụ `state.transactions.filter(...)`.

Cách đúng là lấy dữ liệu gốc bằng selector, rồi tính trong component. React Compiler tự ghi nhớ kết quả giúp bạn.

## Bài 5. Chạm hai lần

Hai giao dịch giống hệt nhau được thêm vào. Nếu bạn chạm không đủ nhanh để thấy, đó chính là lý do lỗi này hay lọt tới người dùng thật.

`setLeaving(true)` không đổi biến `leaving` ngay. Hàm `save` của lần chạm thứ hai có thể vẫn là hàm cũ, trong đó `leaving` còn là `false`. `savedRef.current` thì đổi ngay lập tức, và mọi phiên bản của hàm đều đọc cùng một ô nhớ.

## Tự kiểm tra

1. **Vì sao Lưu ở thanh tiêu đề?** Bàn phím trồi lên từ dưới nên không bao giờ che được nó.
2. **`inputMode` có bảo đảm chỉ nhập số?** Không. Nó chỉ chọn loại bàn phím. Dán chữ, hoặc dùng bàn phím rời, vẫn nhập được mọi thứ, nên `parseAmount` phải tự lọc.
3. **Vì sao `null` thay vì `0`?** Dùng `0` thì vừa mở form đã thấy số 0 nằm sẵn trong ô, xoá đi cũng không được.
4. **Vì sao giữ bản sao?** Để Huỷ được. Sửa thẳng vào store thì danh sách và số dư nhảy theo từng phím gõ, và muốn huỷ phải tự nhớ giá trị cũ để trả lại.
5. **Tắt app còn dữ liệu không?** Mất. Store chỉ nằm trong bộ nhớ. Phần 4 sẽ lưu vào SQLite.
