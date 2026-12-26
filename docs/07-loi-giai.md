# Lời giải Phần 7

Đề bài nằm ở [07-server-va-offline.md](07-server-va-offline.md#10-bài-tập).

Cả năm bài đã được chạy thử với hai trình duyệt đóng vai hai máy, và một server thật. Chưa bài nào được thử trên điện thoại. Riêng bài 3, việc rời app được giả lập bằng cách báo cho trang web là nó đã bị ẩn.

## Bài 1. Đánh dấu dòng chưa gửi

Store đang giữ **số lượng** chờ gửi, giờ cần biết **những dòng nào**. Trong `src/db/sync.ts`, thay `countPending` bằng:

```ts
export async function selectPendingIds(): Promise<Set<string>> {
  const db = await getDatabase();
  const rows = await db.getAllAsync<{ id: string }>(
    'SELECT id FROM transactions WHERE pending = 1',
  );
  return new Set(rows.map((row) => row.id));
}
```

Trong `src/store/transactions.ts`, thêm `pendingIds: Set<string>` vào kiểu, giá trị đầu là `new Set()`, và một hàm đọc cả hai cùng lúc để chúng không bao giờ lệch nhau:

```ts
const readQueue = async () => {
  const pendingIds = await selectPendingIds();
  return { pending: pendingIds.size, pendingIds };
};
```

Rồi thay bốn chỗ đang gọi `countPending()`. Hai chỗ trong `save` và `remove`:

```ts
const queue = await readQueue();
set((state) => ({
  transactions: /* như cũ */,
  ...queue,
}));
```

Hai chỗ còn lại, trong `reload` và `applySync`:

```ts
set({ transactions: await selectTransactions(), ...(await readQueue()) });

else set(await readQueue());
```

Trong `src/components/transaction-row.tsx`:

```tsx
const signedIn = useSignedIn();
const unsent = useTransactions((state) => state.pendingIds.has(transaction.id)) && signedIn;

// ngay trước số tiền
{unsent && (
  <View accessible aria-label="Chưa gửi lên máy chủ">
    <AppIcon
      name={{ ios: 'icloud.slash', android: 'cloud_off', web: 'cloud_off' }}
      color={colors.textMuted}
      size={16}
    />
  </View>
)}
```

Selector trả về `true` hoặc `false` chứ không trả về cả `Set`. Lấy cả `Set` thì mỗi lần hàng đợi đổi là mọi dòng vẽ lại, còn thế này thì chỉ dòng nào đổi trạng thái mới vẽ.

## Bài 2. Đăng xuất mọi máy khác

`src/server/auth.ts`:

```ts
/** Đăng xuất mọi máy, trừ máy đang gọi. */
export function deleteOtherSessions(userId: string, currentId: string) {
  getDatabase()
    .prepare('DELETE FROM sessions WHERE user_id = ? AND id <> ?')
    .run(userId, currentId);
}
```

`src/app/api/devices+api.ts`, cùng file với `GET`:

```ts
/** Đăng xuất mọi máy khác. */
export function DELETE(request: Request) {
  const { userId, sessionId } = requireSession(request);
  deleteOtherSessions(userId, sessionId);
  return new Response(null, { status: 204 });
}
```

`src/app/devices.tsx`:

```tsx
const signOutOthers = useMutation({
  mutationFn: () => userApi<void>('/devices', { method: 'DELETE' }),
  onSuccess: () => queryClient.invalidateQueries({ queryKey }),
  onError: (error) => showError('Chưa đăng xuất được', error.message),
  networkMode: 'always',
});

const askOthers = () =>
  confirm({
    title: 'Đăng xuất mọi máy khác?',
    message: 'Chỉ máy này còn đồng bộ. Sổ đã tải về các máy kia thì vẫn còn trên máy đó.',
    cancelLabel: 'Thôi',
    confirmLabel: 'Đăng xuất hết',
    onConfirm: () => signOutOthers.mutate(),
  });

// sau danh sách máy
{devices.data && devices.data.length > 1 && (
  <TextButton label="Đăng xuất mọi máy khác" color="danger" onPress={askOthers} />
)}
```

Lặp qua danh sách rồi gọi `DELETE /api/devices/[id]` từng máy cũng chạy, nhưng mất mạng giữa chừng là chỉ được một nửa. Máy vừa đăng nhập sau khi danh sách tải về cũng bị bỏ sót, mà đó có khi lại chính là máy cần đuổi ra.

## Bài 3. Rời app là gửi ngay

Thêm vào cuối `useAutoSync` trong `src/hooks/use-sync.ts`:

```ts
useEffect(() => {
  if (!isEnabled || pending === 0) return;
  // Rời app rồi thì hẹn giờ một giây ở trên không còn chạy nữa, nên gửi luôn.
  const subscription = AppState.addEventListener('change', (state) => {
    if (state !== 'active') refetch({ cancelRefetch: false });
  });
  return () => subscription.remove();
}, [isEnabled, pending, refetch]);
```

- **Dùng `!== 'active'`, không phải `=== 'background'`.** iOS qua `inactive` trước, gửi từ lúc đó thì có thêm chút thời gian. Sau đó nó còn báo `background` nữa, và `cancelRefetch: false` khiến lần gọi thứ hai không gửi thêm.
- **Không có gì bảo đảm request kịp xong.** Hệ điều hành cho app ở nền vài giây rồi cho ngủ. Không sao cả: chưa xong thì dòng đó vẫn `pending`, lần mở app sau gửi lại, và server bỏ qua nếu đã có. Thiết kế ở mục 5.5 cho phép bạn viết đoạn này mà không phải lo.
- Lúc app ở nền thì TanStack Query không thử lại khi hỏng, vì `focusManager` đã báo là không ai đang xem.

## Bài 4. Chặn đoán mật khẩu

Tạo `src/server/sign-in-limit.ts`:

```ts
const MAX_FAILURES = 5;
const WINDOW_MS = 15 * 60_000;

type Failures = { count: number; until: number };

// Giữ trên globalThis, cùng lý do với kết nối database: sửa code server thì module này chạy lại.
const shared = globalThis as { signInFailures?: Map<string, Failures> };
const failures = (shared.signInFailures ??= new Map<string, Failures>());

/** Gọi trước khi kiểm tra mật khẩu. Đã sai quá nhiều thì mật khẩu đúng cũng không cho vào. */
export function checkSignInLimit(email: string) {
  const record = failures.get(email);
  if (!record || record.count < MAX_FAILURES) return;

  const seconds = Math.ceil((record.until - Date.now()) / 1000);
  if (seconds <= 0) return;
  throw Response.json(
    { error: `Sai mật khẩu quá nhiều lần. Hãy thử lại sau ${Math.ceil(seconds / 60)} phút.` },
    { status: 429, headers: { 'Retry-After': String(seconds) } },
  );
}

export function recordFailure(email: string) {
  const now = Date.now();
  // Dọn những email đã hết hạn, nếu không ai đó thử hàng triệu email là đầy bộ nhớ.
  for (const [key, record] of failures) {
    if (record.until <= now) failures.delete(key);
  }
  const count = (failures.get(email)?.count ?? 0) + 1;
  failures.set(email, { count, until: now + WINDOW_MS });
}

export function clearFailures(email: string) {
  failures.delete(email);
}
```

Trong `signIn` ở `src/server/auth.ts`:

```ts
checkSignInLimit(email); // dòng đầu tiên
// ...
if (!user || !timingSafeEqual(/* như cũ */)) {
  recordFailure(email);
  fail(401, 'Email hoặc mật khẩu không đúng.');
}
clearFailures(email);
```

App không phải sửa gì: `api()` đã lấy câu báo lỗi từ server ra hiện.

**Vì sao mật khẩu đúng cũng không được vào?** Nếu được, kẻ đoán cứ thử tiếp: 429 nghĩa là sai, 200 nghĩa là trúng. Khoá như vậy chẳng chặn được gì.

**Cái giá:** ai biết email của bạn cũng khoá được bạn 15 phút. Dịch vụ thật thường đếm theo cả địa chỉ IP, và chậm dần thay vì khoá hẳn. Bộ đếm này cũng nằm trong bộ nhớ, khởi động lại server là mất, và chạy hai server thì mỗi bên đếm một kiểu.

## Bài 5. Đoán trước kết quả

Cả hai máy hiện **"Ăn trưa với Lan", 50.000 ₫**. Số 70.000 của máy A biến mất, không có thông báo nào.

1. B nối mạng trước, gửi lên bản của B: ghi chú mới, số tiền 50.000.
2. A nối mạng, gửi bản của A. Bản này sửa trước B một phút nên `updated_at` nhỏ hơn, server từ chối.
3. Cũng trong lượt đó, A nhận về bản của B và ghi đè lên bản của mình.

Đổi thứ tự nối mạng thì kết quả vẫn vậy, vì thắng thua theo lúc **sửa**, không theo lúc **gửi**.

Ba hướng nếu không chấp nhận được, từ rẻ tới đắt:

| Cách | Được | Mất |
| --- | --- | --- |
| Mỗi trường một `updated_at` riêng | Hai người sửa hai trường khác nhau thì giữ được cả hai | Thêm cột cho từng trường. Các trường có thể ghép lại thành thứ không ai từng nhập, ví dụ loại "Thu" đi với danh mục "Ăn uống" |
| Giữ cả hai bản, hỏi người dùng | Không mất gì | Phải làm màn hình so sánh, và người dùng ghét bị hỏi |
| CRDT, ví dụ Yjs hay Automerge | Gộp được cả đoạn văn bản hai người cùng gõ | Thêm thư viện, dữ liệu phình ra, khó truy vấn bằng SQL |

Với sổ chi tiêu cá nhân, một người hiếm khi sửa cùng một giao dịch trên hai máy đang mất mạng. Tôi giữ cách đơn giản nhất. Ba hướng trên chỉ là phân tích, chưa viết code thử.

## Tự kiểm tra

1. Lúc mất mạng cũng phải ghi được. Bản thật nằm trong SQLite của máy, ghi xong ở đó là xong.
2. B không biết gì về việc xoá nên giao dịch vẫn còn ở B. Sau này B sửa nó thì nó quay lại cả máy A.
3. `updated_at` theo giờ của từng máy, dùng để chọn bản thắng. Một thay đổi cũ có thể tới server rất muộn, nên hỏi theo giờ sẽ bỏ sót. `version` do server đếm lúc nhận nên không sót.
4. Điện thoại gửi lại với cùng `id` và cùng `updated_at`. Đã có `id` đó, mà `updated_at` không lớn hơn, nên server không làm gì.
5. Sổ trên máy có thể là của người khác. Tự gộp thì sổ của họ bị gửi lên tài khoản của bạn, và không lấy lại được.
