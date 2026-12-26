# Phần 4: Lưu trữ trên máy

Từ phần này, tắt hẳn app rồi mở lại vẫn còn dữ liệu. Bạn cũng xem được từng tháng, và xoá được giao dịch. Lời giải bài tập nằm ở [04-loi-giai.md](04-loi-giai.md).

Phần này thêm một thư viện và một file cấu hình Metro. Tắt dev server đang chạy, rồi:

```bash
npm install
```

```bash
npx expo start
```

> Nút "Xoá giao dịch" là lời giải bài 1 của Phần 3, giờ đã nằm trong app. Muốn tự làm bài đó thì mở commit `8be1c7d`.

## 1. Khác biệt lớn nhất: dữ liệu nằm trên máy người dùng

Ở web, database nằm trên server của bạn. Hỏng thì bạn vào sửa, đổi cấu trúc thì bạn chạy migration một lần là xong.

Ở đây mỗi người dùng giữ **một database riêng trên máy họ**. Bạn không vào xem được, và mỗi máy có thể đang ở một phiên bản khác nhau:

```text
Máy của An     bản 1 ─────────────→ bản 4   chạy bước 2, 3, 4
Máy của Bình   bản 1 → bản 2 → bản 3 → bản 4   mỗi lần một bước
Máy của Chi    cài mới ───────────→ bản 4   chạy bước 1, 2, 3, 4
```

Cả ba phải ra cùng một cấu trúc. Sai một bước là mất dữ liệu của người thật, mà bạn không có cách nào sửa giúp.

## 2. Thử trên điện thoại trước

1. Mở app: sổ trống. Bấm "Thêm dữ liệu mẫu".
2. Thêm một giao dịch của bạn, rồi **vuốt tắt hẳn app** khỏi danh sách ứng dụng gần đây. Mở lại, mọi thứ phải còn nguyên.
3. Bấm ‹ để xem tháng trước, chuyển sang tab Thống kê. Hai tab phải cùng một tháng.
4. Đang xem tháng trước, bấm **+** ghi một khoản của hôm nay. App phải tự quay về tháng này.
5. Trong terminal đang chạy `expo start`, nhấn **Shift + M** rồi chọn **Open expo-sqlite**. Bạn xem và sửa được database trên điện thoại ngay trong trình duyệt.

Dữ liệu nằm trong vùng riêng của Expo Go, nên gỡ Expo Go là mất.

## 3. Đọc code theo thứ tự này

1. `src/db/database.ts`: mở database và nâng cấp cấu trúc.
2. `src/db/transactions.ts`: toàn bộ SQL của app.
3. `src/store/transactions.ts`: nối SQLite với Zustand.
4. `src/hooks/use-load-app.ts` và `src/app/_layout.tsx`: đọc dữ liệu lúc mở app, giữ màn hình chờ, xử lý khi lỗi.
5. `src/store/month.ts` và `src/components/month-stepper.tsx`: tháng đang xem.
6. `src/components/transaction-form.tsx`: hàm `save` giờ phải chờ, và có thể thất bại.

`stepper.tsx` được tách từ `date-stepper.tsx`, dùng chung cho chọn ngày và chọn tháng.

## 4. Chọn chỗ lưu nào?

| Cần lưu | Dùng | Giống thứ gì trên web |
| --- | --- | --- |
| Nhiều bản ghi, cần lọc và sắp xếp | `expo-sqlite` | IndexedDB, nhưng dùng SQL |
| Vài giá trị lẻ: cài đặt, bản nháp | `expo-sqlite/kv-store` | `localStorage` |
| Token, mật khẩu | `expo-secure-store` (Phần 7) | Cookie `HttpOnly` |
| Ảnh, file | `expo-file-system` (Phần 6) | Origin Private File System |

Trong các bài viết bạn sẽ gặp **AsyncStorage** rất nhiều. `kv-store` có cùng API, và có thêm hàm đồng bộ.

## 5. Năm khái niệm chính

### 5.1. Database giữ dữ liệu thật, store là bản sao

```text
Mở app:     SQLite ──đọc hết──→ Zustand ──→ giao diện
Thêm, sửa:  form ──→ SQLite ──ghi xong──→ Zustand ──→ giao diện
```

Thứ tự ghi rất quan trọng: **xuống máy trước, đổi màn hình sau**. Làm ngược lại thì khi ghi hỏng, người dùng thấy đã lưu mà hôm sau mở lại thì mất.

Đọc hết vào bộ nhớ nghe có vẻ phí, nhưng một người ghi 10 khoản mỗi ngày trong ba năm mới được khoảng 11.000 dòng. Đổi lại, giao diện không phải chờ, và phần tính toán vẫn là hàm thuần như cũ. Khi nào đo thấy chậm thì chuyển sang đọc theo tháng, như bài tập 4.

### 5.2. Migration chỉ được thêm vào cuối

```ts
const MIGRATIONS = [
  `CREATE TABLE transactions (...)`,        // lên bản 1
  `ALTER TABLE transactions ADD COLUMN ...`, // lên bản 2
];
```

SQLite để sẵn một con số trong file tên là `user_version`. App đọc nó để biết máy này đang ở bản mấy, rồi chạy các bước còn thiếu.

Khi đã phát hành, **không bao giờ sửa phần tử cũ**. Máy đã qua bước đó sẽ không chạy lại, nên người cũ và người mới có hai cấu trúc khác nhau.

### 5.3. Transaction: được hết hoặc không gì cả

`withTransactionAsync` gom nhiều câu lệnh thành một. Có câu nào hỏng thì mọi thứ quay về như chưa làm. App dùng nó ở hai chỗ:

- **Nâng cấp cấu trúc**: đổi bảng và ghi số phiên bản phải đi cùng nhau.
- **Thêm dữ liệu mẫu**: 31 dòng, không để lại nửa chừng.

Nó còn nhanh hơn nhiều. Khi tôi thử trên bản web, ghi từng dòng một cho 500 dòng mất 5,8 giây, gộp vào một transaction còn 0,14 giây. Điện thoại sẽ ra số khác, bài tập 3 để bạn tự đo.

### 5.4. Hệ điều hành tắt app mà không báo

Trên web, bạn có `beforeunload`. Ở đây app xuống nền rồi có thể bị tắt **bất cứ lúc nào** để lấy bộ nhớ cho app khác, và code của bạn không được chạy thêm dòng nào.

- Lưu ngay khi có thay đổi. Đừng dồn lại chờ lúc thoát, vì không có lúc đó.
- Thời điểm cuối cùng còn chắc chắn chạy được code là khi `AppState` chuyển sang `background`. Bài tập 2 dùng nó để giữ lại form đang nhập dở.
- Chiều ngược lại cũng cần nghĩ tới: app có thể nằm nền **nhiều ngày**. Vì vậy `month.ts` lưu tháng hiện tại là `null` chứ không phải `"2026-12"`, để qua giao thừa app tự sang tháng 1.

### 5.5. Màn hình chờ che khoảng trống lúc đọc dữ liệu

```tsx
SplashScreen.preventAutoHideAsync();          // cấp module, trước khi vẽ bất cứ thứ gì
if (status !== 'loading') SplashScreen.hide(); // đọc xong, hoặc lỗi
```

Không có đoạn này, người dùng thấy loé lên dòng "Sổ còn trống" mỗi lần mở app. Trên web bạn sẽ dùng skeleton, còn ở đây hệ điều hành cho sẵn màn hình chờ.

Nhớ tắt nó cả khi **lỗi**. Quên trường hợp này thì app đứng mãi ở màn hình chờ mà không ai biết vì sao.

## 6. State nằm ở đâu? Bản đầy đủ

Trang chủ giờ có đủ ba kiểu:

| Bộ lọc | Nơi cất | Vì sao |
| --- | --- | --- |
| Thu / Chi | `useState` | Chỉ một màn hình dùng |
| Danh mục | Params | Màn hình khác chọn rồi điều hướng về đây |
| Tháng | Store | Hai tab cùng đọc và cùng đổi |
| Giao dịch | Store và SQLite | Cần còn lại sau khi tắt app |

Tháng đang xem **cố ý** không ghi xuống máy. Mở app lên, người dùng muốn thấy tháng này, không phải tháng xem dở lần trước.

## 7. Bẫy thường gặp

**Sửa `CREATE TABLE` mà không thấy gì đổi.** Máy bạn đã ở bản 1 nên bước đó không chạy lại. Hãy thêm migration mới, kể cả lúc đang phát triển. Muốn làm lại từ đầu thì xoá dữ liệu của Expo Go trên điện thoại.

**Ghép giá trị vào chuỗi SQL.** Ghi chú `Ăn ở McDonald's` đủ làm hỏng câu lệnh vì dấu nháy. Luôn truyền qua `?` hoặc `$ten`.

**Lọc tháng bằng `LIKE '2026-12%'`.** Cột `occurred_at` lưu giờ UTC, nên khoản ghi lúc 6 giờ sáng ngày 1/12 ở Việt Nam nằm trong tháng 11. Đây là cùng một bẫy với `iso.slice(0, 10)` ở Phần 1.

**`setMonth(+1)` từ ngày 31.** 31/1 cộng một tháng thành 31/2, JavaScript đẩy tiếp sang tháng 3. `addMonths` luôn tính từ ngày 1.

**Chỉ thử migration trên máy cài mới.** Bảng trống thì gần như lệnh nào cũng qua. Luôn thử bằng cách mở bản mới trên máy đang có dữ liệu của bản cũ, xem ví dụ ở lời giải bài 1.

**Gọi `withTransactionAsync` lồng nhau.** SQLite báo `cannot start a transaction within a transaction`, kể cả khi hai chỗ gọi không liên quan mà chỉ tình cờ chạy cùng lúc. Vì vậy nút "Thêm dữ liệu mẫu" cũng phải chặn chạm hai lần, giống nút Lưu.

**Code mới gặp dữ liệu cũ.** Bạn bỏ một danh mục đi, nhưng máy người dùng vẫn còn giao dịch thuộc danh mục đó. `toTransaction` đổi chúng về "Khác" thay vì để app sập.

**Mở bản web ở hai tab.** Tab thứ hai báo "Không mở được sổ", vì trên web mỗi lần chỉ một tab giữ được file. Điện thoại không có chuyện này.

## 8. Bài tập

Từ Phần 7, `insertTransaction`, `insertTransactions` và `updateTransaction` được gộp thành một hàm `saveTransactions` trong `src/db/transactions.ts`. Nếu bạn làm bài này sau Phần 7 thì dùng hàm đó.

**Bài 1. Nâng cấp database.** Thêm cột `created_at` để biết giao dịch được ghi vào sổ lúc nào, và hiện nó ở trang chi tiết. Giao dịch đang có thì lấy tạm `occurred_at`. **Đừng xoá dữ liệu cũ**: phần khó là máy bạn đang có sẵn dữ liệu ở bản 1.

**Bài 2. Giữ lại form đang nhập dở.** Đang nhập thì có cuộc gọi, hệ điều hành tắt app. Khi mở lại form thêm giao dịch, những gì đã nhập phải còn. Dùng `AppState` và `expo-sqlite/kv-store`. Để ý hai chỗ: `Date` khi đi qua JSON, và lúc nào thì xoá bản nháp. Bài này thử trên điện thoại, đừng thử bằng bản web.

**Bài 3. Đo transaction.** Viết một nút tạm để ghi 500 dòng bằng `insertTransaction` từng cái, rồi 500 dòng bằng `insertTransactions`. So thời gian trên điện thoại của bạn.

**Bài 4. Đọc theo tháng bằng SQL.** Viết `selectMonth('2026-12')` trong `src/db/transactions.ts`, trả về đúng kết quả như `inMonth`. Thử với một giao dịch lúc 6 giờ sáng ngày 1.

**Bài 5. Giả lập ghi hỏng.** Thêm `throw new Error('Hết dung lượng')` vào đầu `insertTransaction` rồi thử lưu. Sau đó đổi `add` trong store thành cập nhật màn hình trước, ghi sau, và thử lại. Người dùng thấy gì trong mỗi trường hợp?

## 9. Tự kiểm tra

1. Vì sao không được sửa một migration đã phát hành?
2. Vì sao phải ghi `user_version` trong cùng transaction với lệnh đổi bảng?
3. Vì sao không chờ tới lúc app đóng mới lưu?
4. Vì sao tháng hiện tại được lưu là `null`?
5. Khi nào nên bỏ cách đọc hết vào bộ nhớ?
