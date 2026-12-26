# Phần 7: Server và offline

Sau phần này sổ của bạn dùng chung được trên nhiều máy. Mất mạng vẫn ghi được như thường, có mạng lại thì tự gửi đi. Lời giải bài tập nằm ở [07-loi-giai.md](07-loi-giai.md).

**Không cần thuê server hay đăng ký gì.** Server nằm ngay trong dự án, và `npx expo start` chạy luôn cả nó. Dữ liệu của server là một file trên máy tính của bạn: `.data/server.sqlite`. Bạn cũng không cần chiếc điện thoại thứ hai, vì trình duyệt trên máy tính đóng vai máy còn lại.

Phần này thêm ba thư viện và đổi cấu hình trong `app.json`. Tắt dev server đang chạy, rồi:

```bash
npm install
```

```bash
npx expo start --clear
```

`--clear` chỉ cần lần này, để Metro bỏ bộ nhớ đệm của cấu hình cũ. Khi có người đăng nhập, terminal hiện `ExperimentalWarning: SQLite is an experimental feature`. Đó là lời nhắc của Node, không phải lỗi.

## 1. Khác biệt lớn nhất: server không còn là nơi giữ dữ liệu thật

Ở web, server giữ bản thật, trình duyệt giữ bản tạm. Mất mạng thì trang đứng lại. App ghi chi tiêu không làm thế được: bạn ghi lúc đang ở quầy tính tiền, dưới hầm gửi xe, trên máy bay.

```text
WEB       bấm Lưu ──→ chờ server ──→ màn hình đổi
                         ✗ mất mạng là hết

APP NÀY   bấm Lưu ──→ SQLite trên máy ──→ màn hình đổi     (xong, không cần mạng)
                              │
                              ▼  lúc nào có mạng thì
                         gửi lên, nhận về  ⇄  server  ⇄  máy khác
```

Vì vậy không hành động nào trong `src/store/transactions.ts` gọi mạng. Lưu xong là xong. Đồng bộ là một việc riêng, chạy phía sau, và được phép hỏng.

Cách làm này gọi là **local-first**. Cái giá: có nhiều bản dữ liệu cùng lúc, nên phải trả lời được câu hỏi "hai máy khác nhau thì theo máy nào". Gần hết bài này xoay quanh câu đó.

## 2. Thử trên điện thoại trước

1. Trên điện thoại, vào **Cài đặt → Đăng nhập → Tạo tài khoản mới**. Email nào cũng được, không có thư nào được gửi đi. Mật khẩu từ 8 ký tự.
2. Nhấn `w` trong terminal để mở trình duyệt, đăng nhập cùng tài khoản. Sổ trên điện thoại hiện ra ở đó. Trình duyệt đang có sẵn giao dịch từ những lần xem thử trước thì chúng được gộp vào chung.
3. Thêm một giao dịch trên điện thoại. Trên trình duyệt, bấm **Đồng bộ ngay**, hoặc đợi tối đa 30 giây.
4. Bật **chế độ máy bay** trên điện thoại, nhớ tắt cả Wi-Fi. Thêm hai giao dịch. Cài đặt phải ghi `Đang không có mạng. 2 thay đổi đang chờ gửi.` Tắt chế độ máy bay, đừng bấm gì, và nhìn dòng đó tự đổi.
5. Nhấn `Ctrl+C` để tắt dev server rồi ghi thêm một giao dịch. Có mạng mà không có server thì app vẫn phải ghi được. Chạy lại `npx expo start` để đi tiếp.
6. Trên trình duyệt, mở **Các máy đã đăng nhập** và đăng xuất điện thoại. Trong vòng 30 giây, tab Cài đặt trên điện thoại có dấu `!`. Sổ vẫn còn nguyên. Đăng nhập lại.

Lúc mất mạng thì **đừng tắt hẳn Expo Go**. Code JavaScript của bạn được tải từ máy tính, nên mở lại khi không có mạng là không tải được. App phát hành thật thì có sẵn code bên trong nên không bị vậy.

Trình duyệt chỉ mở được sổ trong một tab. Muốn có máy thứ ba thì mở một cửa sổ ẩn danh.

## 3. Đọc code theo thứ tự này

1. `src/types/api.ts`: những gì đi qua mạng. App và server dùng chung file này.
2. `src/app/api/sync+api.ts` rồi `src/server/sync.ts`: server nhận gì, trả gì. Đây là nửa đầu của bài.
3. `src/db/database.ts`, bước nâng cấp thứ 3, rồi `src/db/transactions.ts`: mỗi thay đổi tự đánh dấu "chưa gửi".
4. `src/db/sync.ts`: lấy hàng đợi ra gửi, và ghi kết quả nhận về. Nửa còn lại.
5. `src/lib/sync.ts`: nối hai nửa lại. Chỉ một vòng lặp.
6. `src/hooks/use-sync.ts` và `src/lib/query-client.ts`: khi nào thì đồng bộ.
7. `src/store/session.ts`, `src/lib/session-storage.ts`, `src/server/auth.ts`: đăng nhập.
8. `src/app/sign-in.tsx`: form, và câu hỏi khi sổ trên máy đang của người khác.

## 4. Bảng đối chiếu với web

| Web | React Native | Cần nhớ |
| --- | --- | --- |
| `route.ts` của Next.js | `+api.ts` của Expo Router | Cùng kiểu viết: nhận `Request`, trả `Response` |
| Cookie `HttpOnly` | `expo-secure-store` | App tự gắn token vào từng request, không có trình duyệt làm giúp |
| `fetch('/api/...')` theo tên miền của trang | Expo Router ghép vào địa chỉ đang tải code | Bản phát hành phải khai báo địa chỉ server thật |
| Sự kiện `online`, `offline` | `expo-network` | TanStack Query không tự nối, bạn phải nối |
| Quay lại tab, `visibilitychange` | `AppState` | Cũng phải tự nối |
| `<input type="password">` | `secureTextEntry` | Thêm `autoComplete` để trình quản lý mật khẩu nhận ra |
| Tải lại trang | Kéo danh sách xuống, `RefreshControl` | Thao tác ai cũng quen, nên thử là thấy có |
| Chuyển hướng sau khi đăng nhập | `Stack.Protected` | Điều kiện đổi thì màn hình tự bị gỡ |
| CORS | Không có | Đó là luật của trình duyệt. App và `curl` không bị ràng buộc |

Dòng cuối có một hệ quả: đừng coi CORS là lớp bảo vệ API. Server phải tự kiểm tra mọi thứ nhận được, xem `parseSyncRequest`.

## 5. Năm khái niệm chính

### 5.1. Hàng đợi là một cột, không phải một danh sách thao tác

Cách nghĩ đầu tiên thường là ghi lại từng việc: "thêm A", "sửa A", "sửa A", "xoá A", rồi gửi lần lượt. App này không làm vậy. Mỗi giao dịch có cột `pending`, và hàng đợi là:

```sql
SELECT ... FROM transactions WHERE pending = 1
```

- Sửa năm lần lúc mất mạng thì chỉ gửi bản cuối.
- Không phải lo gửi sai thứ tự.
- Hàng đợi nằm sẵn trong database, nên tắt app hay hết pin vẫn còn.
- Ghi giao dịch và xếp hàng là cùng một câu lệnh, không thể được cái này mất cái kia.

Danh sách thao tác chỉ cần khi server phải biết từng bước, ví dụ chuyển tiền.

### 5.2. Xoá cũng là một thông tin

Máy A xoá hẳn một dòng. Máy B vẫn còn dòng đó. Lúc đồng bộ, làm sao B biết là A đã xoá, chứ không phải A chưa từng có?

Không có cách nào, trừ khi A giữ lại dấu vết. Vì vậy xoá chỉ là đặt `deleted = 1`, và dòng này cũng được gửi đi như mọi thay đổi khác. Tên thường gọi là **tombstone**, bia mộ. Mọi câu đọc cho giao diện phải kèm `WHERE deleted = 0`.

Bản đầu của phần này dọn bia mộ ngay khi server đã nhận. Nghe hợp lý, nhưng rồi người dùng bấm **Hoàn tác** trên chiếc máy có đồng hồ chạy chậm: dòng được tạo lại từ đầu, mang giờ cũ hơn lúc xoá, và server coi nó là bản cũ. Giao dịch vừa khôi phục lại biến mất. Giờ bia mộ được giữ lại.

### 5.3. Hai máy cùng sửa: bản sửa sau thắng

Mỗi giao dịch có `updated_at`. Server chỉ nhận bản có số lớn hơn bản nó đang giữ, và điện thoại cũng theo đúng luật đó với những gì nhận về. Cả hai theo cùng một luật thì cuối cùng máy nào cũng giống nhau, bất kể ai gửi trước.

Đồng hồ của các máy không khớp nhau, nên lúc ghi không chỉ lấy giờ hiện tại:

```sql
updated_at = max($now, updated_at + 1)
```

Không có `+ 1` này, một chiếc máy chạy chậm mười phút sẽ sửa mãi không được giao dịch vừa được máy khác sửa. Bấm Lưu, thấy đã lưu, rồi nó tự quay về như cũ.

Luật này có mất mát: hai máy sửa hai trường khác nhau của cùng một giao dịch thì chỉ một bản còn lại. Với sổ cá nhân thì chấp nhận được. Bài tập 5 đi sâu vào chỗ này.

### 5.4. Hỏi "có gì mới" bằng số thứ tự, không bằng giờ

Server đánh số mọi thay đổi trong sổ của bạn: 1, 2, 3… Điện thoại nhớ số cuối cùng nó đã nhận (`cursor`), lần sau hỏi "từ 41 trở đi có gì".

Hỏi bằng giờ ("từ 10:05 trở đi") thì sẽ sót: máy B sửa lúc 10:00 nhưng mất mạng, 10:10 mới gửi lên. Máy A đã hỏi tới 10:05 rồi, nên không bao giờ thấy.

| | Dùng để | Ai đặt |
| --- | --- | --- |
| `updated_at` | Chọn bản thắng | Điện thoại, theo giờ của nó |
| `version`, `cursor` | Biết đã nhận tới đâu | Server, đếm tăng dần |

### 5.5. Bước nào cũng có thể đứt giữa chừng

Trên điện thoại, mất mạng giữa request và app bị tắt giữa chừng là chuyện hằng ngày. Mỗi chỗ có một cách đỡ:

| Chuyện xảy ra | Vì sao không sao |
| --- | --- |
| Server đã ghi, nhưng câu trả lời bị rơi | Điện thoại gửi lại y hệt. `updated_at` không lớn hơn nên server bỏ qua |
| App bị tắt khi đang ghi dữ liệu nhận về | Dữ liệu và `cursor` nằm chung một transaction, nên cùng có hoặc cùng không |
| Bạn sửa tiếp trong lúc bản trước đang được gửi | Chỉ bỏ dấu `pending` nếu `updated_at` vẫn đúng bằng bản đã gửi |
| Bạn bấm Lưu đúng lúc dữ liệu từ server về | `inOrder()` cho hai việc ghi chạy lần lượt |
| Bạn đổi tài khoản khi request cũ chưa xong | `applySyncResponse` kiểm tra sổ đang của ai trước khi ghi |

Tính chất ở dòng đầu, làm lại nhiều lần cũng như một lần, gọi là **idempotent**. Có nó rồi thì việc xử lý lỗi thành rất đơn giản: hỏng ở đâu cũng cứ làm lại từ đầu.

## 6. TanStack Query làm người hẹn giờ

Bạn quen dùng `useQuery` để giữ dữ liệu của server. Ở đây dữ liệu nằm trong SQLite, nên `useQuery` chỉ lo **khi nào** chạy: 30 giây một lần, khi quay lại app, khi có mạng lại, thử lại sau 1, 2 rồi 4 giây. Tự viết những thứ này rất dễ sai.

Màn hình **Các máy đã đăng nhập** thì dùng đúng kiểu quen thuộc, vì danh sách đó là của server và máy không giữ bản nào. Hai cách dùng nằm cạnh nhau để bạn so sánh.

Ba chỗ khác với trên web:

- **Phải tự nối hai sự kiện**, trong `src/lib/query-client.ts`. Quên thì không có lỗi nào hiện ra, chỉ là app không tự đồng bộ khi có mạng lại.
- **Mất mạng thì query không lỗi, nó chờ.** Với đồng bộ thì đúng ý. Với nút Đăng nhập thì nút xoay mãi, nên mutation đó có `networkMode: 'always'` để báo lỗi ngay.
- **Có mạng chưa chắc tới được server.** Vì vậy Cài đặt có hai câu khác nhau: "Đang không có mạng" và "Không kết nối được máy chủ".

## 7. Token và mật khẩu

**Trên điện thoại**, token nằm trong Keychain của iOS, hoặc được mã hoá bằng khoá trong Keystore của Android. Đừng cất vào `kv-store` như cài đặt: chỗ đó là file không mã hoá, và đi theo bản sao lưu của máy.

Hai cái bẫy của Keychain:

- **Gỡ app rồi mà token vẫn còn.** Cài lại app thì thấy "đã đăng nhập" trong khi sổ trống trơn. `load` trong `session.ts` so token với chủ của sổ trên máy, không khớp thì bỏ.
- **Đọc có thể hỏng**, ví dụ sau khi khôi phục máy từ bản sao lưu. Đăng nhập lại là xong, nên không được vì thế mà không cho mở sổ.

**Trên server**, mật khẩu được băm bằng `scrypt`, cố tình chậm. Token là chuỗi ngẫu nhiên và chỉ lưu bản băm. Không dùng JWT vì JWT đã phát ra thì khó thu hồi, còn ở đây xoá một dòng trong bảng `sessions` là máy bị mất cắp ngừng đồng bộ ngay.

**Đăng xuất không xoá sổ trên máy.** Khi đăng nhập bằng một tài khoản khác, app hỏi bạn muốn gộp hay thay. Tự chọn giúp thì cách nào cũng có thể gây hại: gộp nhầm là lộ sổ cho người khác, thay nhầm là mất sổ.

## 8. Server này dùng được tới đâu

Đủ để học và dùng trong nhà. Chưa đủ để đưa lên mạng cho người lạ dùng:

- Chưa giới hạn số lần đoán mật khẩu. Bài tập 4 làm việc này.
- Chưa có quên mật khẩu, chưa xác nhận email.
- Trong mạng nội bộ, dữ liệu đi qua `http`, không mã hoá. Đừng dùng mật khẩu thật của bạn.
- **Ảnh hoá đơn không đồng bộ.** Chúng là file, cần chỗ chứa file và cách gửi riêng. App nói rõ điều này trong Cài đặt.

Máy tính tắt thì điện thoại vẫn dùng bình thường, chỉ là chưa đồng bộ. Muốn chạy server không kèm chế độ phát triển:

```bash
npx expo export -p web
```

```bash
npx expo serve
```

Đưa lên một server Node thật cũng dùng được code này. EAS Hosting của Expo thì không chạy được nguyên bản, vì ở đó không có `node:sqlite`, phải đổi `src/server/database.ts` sang một database khác. Bản app phát hành còn phải biết địa chỉ server, Phần 8 sẽ nói.

## 9. Bẫy thường gặp

**Mở app thấy "Không mở được sổ" ngay sau khi cập nhật.** Bạn đã thêm cột `created_at` ở bài tập 1 của Phần 4 trên chính máy này, nên số thứ tự các bước nâng cấp bị lệch so với `main`. Giữ nguyên thứ tự các bước mà máy bạn đã chạy, và đặt bước đồng bộ của phần này xuống **cuối cùng**.

**Muốn làm lại từ đầu, xoá `.data` khi server đang chạy.** Server vẫn giữ file đã bị xoá. Có khi nó báo `attempt to write a readonly database`, có khi mọi thứ trông vẫn ổn rồi mất sạch ở lần chạy sau. Tắt server trước, xoá sau. Điện thoại sẽ báo phiên đã hết. Tạo lại tài khoản, rồi chọn **Gộp vào tài khoản mới** là sổ được gửi lên đầy đủ.

**Trên web, mất mạng thì mở form ra trang trắng.** Từ SDK 58, bản web tải code của từng màn hình khi cần, nên mất mạng là không mở được màn hình chưa mở lần nào. `"asyncRoutes": false` trong `app.json` gộp lại thành một gói. Điện thoại mặc định không chia nên không bị.

**Để lộ code server vào app.** File trong `src/server` chỉ được import từ file `+api.ts`. Import nhầm từ một màn hình thì Metro dừng lại với câu `You attempted to import the Node standard library module`. `import type` thì vô hại, vì kiểu biến mất khi build.

**Tin rằng app của mình luôn gửi đúng.** Ai cũng gọi được API bằng `curl`. Mọi câu SQL trên server đều phải kèm `user_id` lấy từ token, không bao giờ lấy từ nội dung gửi lên.

**Đồng hồ sai hẳn.** Máy đặt nhầm sang năm sau thì bản sửa của nó thắng mọi bản khác, cho tới khi có người sửa lại đúng giao dịch đó. App này chấp nhận. Có thể chặn bằng cách để server từ chối `updated_at` nằm quá xa trong tương lai.

**Lồng `inOrder` trong `inOrder`.** Việc bên trong đợi việc bên ngoài xong, việc bên ngoài lại đợi việc bên trong. App treo mà không báo lỗi.

Muốn xem server đang giữ gì:

```bash
node -e "const {DatabaseSync}=require('node:sqlite');console.table(new DatabaseSync('.data/server.sqlite').prepare('SELECT note, amount, updated_at, deleted, version FROM transactions').all())"
```

## 10. Bài tập

**Bài 1. Đánh dấu dòng chưa gửi.** Trong danh sách, giao dịch nào chưa lên server thì có thêm icon đám mây gạch chéo. Chưa đăng nhập thì không hiện, vì khi đó dòng nào cũng "chưa gửi".

**Bài 2. Đăng xuất mọi máy khác.** Thêm một nút ở màn hình danh sách máy. Làm cả server lẫn app, và chỉ dùng một request.

**Bài 3. Rời app là gửi ngay.** App đợi 1 giây sau thay đổi cuối mới gửi. Ghi xong rồi tắt màn hình liền thì chưa kịp gửi, và máy kia chưa thấy cho tới khi bạn mở lại app. Hãy gửi luôn lúc người dùng rời app.

**Bài 4. Chặn đoán mật khẩu.** Sai 5 lần thì khoá email đó 15 phút, trả về mã 429 kèm header `Retry-After`. Đăng nhập đúng thì đếm lại từ đầu. Trong lúc bị khoá, mật khẩu đúng cũng không được vào: vì sao?

**Bài 5. Đoán trước kết quả.** Có giao dịch "Ăn trưa", 50.000 ₫, cả hai máy đều đã có. Ngắt mạng cả hai. Máy A sửa số tiền thành 70.000. Một phút sau, máy B sửa ghi chú thành "Ăn trưa với Lan". Nối mạng B trước, A sau. Viết ra giấy: cuối cùng mỗi máy hiện gì? Rồi thử thật. Nếu bạn không thích kết quả đó, sẽ phải đổi thiết kế thế nào?

Để ngắt mạng trình duyệt: mở DevTools → Network → chọn **Offline**.

## 11. Tự kiểm tra

1. Vì sao nút Lưu không chờ server trả lời?
2. Máy A xoá hẳn dòng khỏi SQLite thay vì đánh dấu. Chuyện gì xảy ra ở máy B?
3. Vì sao cần cả `updated_at` lẫn `version`, mà không dùng chung một thứ?
4. Server đã ghi xong nhưng điện thoại không nhận được câu trả lời. Vì sao không bị hai dòng giống nhau?
5. Vì sao khi người dùng đăng nhập tài khoản khác, app phải hỏi thay vì tự gộp?
