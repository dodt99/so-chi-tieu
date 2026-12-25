# Phần 6: Tính năng của máy

Sau phần này app chụp được hoá đơn đính vào giao dịch, nhắc bạn ghi chép mỗi tối, và khoá bằng vân tay hoặc khuôn mặt. Lời giải bài tập nằm ở [06-loi-giai.md](06-loi-giai.md).

**Bạn vẫn dùng Expo Go được.** Lộ trình ban đầu nói phần này bắt buộc phải tự build app. Kiểm tra lại với SDK 58 thì không phải:

| Tính năng | Expo Go trên Android | Expo Go trên iPhone |
| --- | --- | --- |
| Chụp và chọn ảnh | Được | Được |
| Nhắc mỗi tối | Được | Được |
| Khoá app | Được | Được, nhưng máy có Face ID sẽ hỏi **mật mã** thay vì quét mặt |

Muốn thấy Face ID, tên app và biểu tượng của riêng bạn thì mới cần build, xem mục 6.

Phần này thêm bốn thư viện. Tắt dev server đang chạy, rồi:

```bash
npm install
```

```bash
npx expo start
```

Terminal sẽ có dòng cảnh báo `expo-notifications functionality is not fully supported in Expo Go`. Nó nói về thông báo gửi từ server (push), app này không dùng tới.

## 1. Khác biệt lớn nhất: hệ điều hành mới là người quyết định

Từ phần 1 tới phần 5, code của bạn làm gì là màn hình ra cái đó. Từ phần này app phải **xin**, và câu trả lời có thể là không:

```text
app.json          khai báo lúc BUILD      "app này sẽ dùng máy ảnh, vì ..."
    │
    ▼
request...()      hỏi lúc CHẠY            hộp thoại của hệ điều hành
    │
    ├── cho phép ──→ dùng
    └── từ chối ───→ iOS không bao giờ hiện hộp thoại đó nữa
                     chỉ còn đường: người dùng tự vào Cài đặt của máy
```

Còn một điều nữa khác web: thứ đã giao cho hệ điều hành thì **sống bên ngoài app**. Lịch nhắc vẫn chạy khi app đã tắt. Quyền có thể bị gỡ khi app đang ở nền. App không được báo, nên phải tự hỏi lại.

## 2. Thử trên điện thoại trước

1. Thêm một giao dịch, bấm **Chụp ảnh**. Lưu, mở lại chi tiết, chạm vào ảnh để xem trọn. Tắt hẳn app rồi mở lại, ảnh phải còn.
2. Sang tab **Cài đặt**, bật **Nhắc ghi chép mỗi tối**. Bấm **Gửi thử sau 5 giây** rồi ra ngay màn hình chính. Chạm vào thông báo, form thêm giao dịch phải mở ra.
3. Vào Cài đặt của điện thoại, tắt quyền thông báo của Expo Go, quay lại app. Dòng chữ đỏ phải hiện ra. Nhớ bật lại.
4. Bật **Khoá app**. Ra màn hình chính rồi quay lại ngay: không hỏi gì. Đợi hơn một phút mới quay lại: phải mở khoá.
5. Mở form thêm giao dịch, gõ dở số tiền, ra ngoài hơn một phút, quay lại và mở khoá. Số đang gõ phải còn nguyên.

Hộp thoại xin quyền ghi tên **Expo Go** chứ không phải Sổ Chi Tiêu, vì app đang chạy bên trong Expo Go.

Bản web đính được ảnh, còn nhắc và khoá thì không.

## 3. Đọc code theo thứ tự này

1. `src/lib/permission.ts`: một hàm xin quyền dùng cho cả app.
2. `src/lib/receipt-photo.ts` và `src/lib/receipts.ts`: lấy ảnh, rồi cất ảnh. Mở kèm `receipts.web.ts`.
3. `src/components/transaction-form.tsx`, hàm `save`: chép ảnh trước, ghi database sau.
4. `src/lib/reminder.ts` và `src/hooks/use-reminder-link.ts`: đặt lịch, và xử lý khi người dùng chạm vào thông báo.
5. `src/store/lock.ts`: phần khó nhất của bài. Đọc cùng `src/components/app-lock.tsx`.
6. `src/hooks/use-load-app.ts`: thứ tự các việc lúc mở app.
7. `app.json`: phần `plugins`.

## 4. Bảng đối chiếu với web

| Web | React Native | Cần nhớ |
| --- | --- | --- |
| `<input type="file" accept="image/*">` | `launchImageLibraryAsync()` | Không cần xin quyền, vì khung chọn ảnh là của hệ điều hành |
| `<input type="file" capture>` | `launchCameraAsync()` | Phải xin quyền máy ảnh |
| `navigator.permissions.query()` | `get...PermissionsAsync()` | Có thêm `canAskAgain`: còn được hỏi nữa không |
| `blob:` URL | `file://` trong thư mục cache | Cùng là đồ tạm, cùng không được lưu lại |
| Origin Private File System | `Paths.document` | Thư mục riêng, app khác không đọc được |
| Web Push, cần server và service worker | Thông báo cục bộ | Không cần server, không cần mạng |
| WebAuthn, passkey | `authenticateAsync()` | Chỉ trả về đúng hoặc sai. Không có chữ ký để server kiểm tra |
| `visibilitychange` | `AppState` | iOS có thêm trạng thái `inactive` |
| `file.web.ts` chọn qua cấu hình bundler | Metro tự chọn theo đuôi file | `.web.ts`, `.ios.ts`, `.android.ts`, còn lại là `.ts` |

## 5. Năm khái niệm chính

### 5.1. Hộp thoại xin quyền là của hiếm

iOS chỉ hiện một lần. Android ngừng hiện sau hai lần từ chối. Vì vậy:

- Hỏi **đúng lúc người dùng bấm tính năng đó**, không hỏi lúc mở app. Khi ấy họ hiểu vì sao cần.
- Đọc `canAskAgain` trước. Nếu là `false` thì gọi `request` sẽ không có gì hiện ra, nút của bạn trông như bị hỏng. Lúc đó hãy chỉ đường vào Cài đặt bằng `Linking.openSettings()`.
- Bị từ chối thì app vẫn phải dùng được. Không có máy ảnh vẫn chọn được ảnh có sẵn.

Tốt nhất là chọn cách không cần xin. Khung chọn ảnh của hệ điều hành chỉ đưa cho app đúng tấm ảnh được chọn, nên không cần quyền xem cả thư viện.

### 5.2. Ảnh là file, database chỉ giữ tên

```text
máy ảnh ──→ cache/abc.jpg ──chép──→ document/receipts/3f2a….jpg
            hệ điều hành dọn         ở lại tới khi app bị gỡ
            bất cứ lúc nào
                                     database: receipt = "3f2a….jpg"
```

Ba quyết định trong đoạn này, và lỗi sẽ gặp nếu làm khác đi:

| Làm | Nếu không |
| --- | --- |
| Chép ra khỏi cache | Vài tuần sau máy đầy, hệ điều hành dọn cache, ảnh biến mất |
| Lưu tên, không lưu đường dẫn | Cập nhật app trên iOS xong là mất hết ảnh, vì đường dẫn tới app đã đổi |
| Chép file trước, ghi database sau | App bị tắt giữa chừng thì database trỏ tới ảnh không tồn tại |

Hai lỗi đầu rất khó chịu, vì lúc bạn thử thì mọi thứ đều chạy.

App không xoá ảnh ngay khi xoá giao dịch, vì còn nút Hoàn tác. Thay vào đó, mỗi lần mở app nó xoá những ảnh không còn giao dịch nào dùng. Một chỗ dọn duy nhất lo được mọi trường hợp: xoá giao dịch, đổi ảnh, bỏ ảnh, app bị tắt nửa chừng.

### 5.3. Thông báo cục bộ: giao việc rồi đi

`setTimeout` chỉ sống khi app đang mở. Muốn báo lúc 21:00 mỗi ngày thì phải giao lịch cho hệ điều hành:

```tsx
await scheduleNotificationAsync({
  identifier: 'daily-reminder',
  content: { title: 'Hôm nay bạn tiêu gì?' },
  trigger: { type: SchedulableTriggerInputTypes.DAILY, hour: 21, minute: 0 },
});
```

- **`identifier` cố định.** Đặt lại cùng mã là thay lịch cũ. Để thư viện tự sinh mã thì mỗi lần đổi giờ lại thêm một lịch, và người dùng nhận mấy thông báo một tối.
- **Đặt lại mỗi lần mở app.** Lịch có thể mất mà app không biết, ví dụ khi chuyển sang máy mới.
- **Android có kênh (channel).** Phải tạo kênh trước khi xin quyền, và người dùng tắt được từng kênh.
- **Có thể trễ vài phút.** Android gom các việc lại để tiết kiệm pin. Muốn đúng giờ hơn phải khai báo thêm quyền báo thức chính xác, và một lời nhắc ghi sổ thì không đáng để đòi quyền đó.

Khi người dùng chạm vào thông báo, app có thể đang chạy hoặc đã tắt hẳn. `use-reminder-link.ts` lo cả hai, và **xoá** lần chạm sau khi xử lý. Quên xoá thì lần mở app sau form lại tự hiện ra.

### 5.4. Khoá app là bài toán về thời điểm

Gọi Face ID chỉ một dòng. Phần khó là biết **lúc nào** khoá:

```text
đang mở ──rời app──→ khoá ngay, ghi lại giờ
                       │
                  quay lại
                       ├── dưới 1 phút ──→ tự mở
                       └── lâu hơn ──────→ hỏi vân tay, khuôn mặt hoặc mật mã
```

- **Khoá lúc rời đi, không phải lúc quay về.** Hệ điều hành hiện lại hình cũ của app trước khi JavaScript kịp chạy.
- **Che lên trên, không thay thế.** Bỏ `<Stack>` đi để hiện màn hình khoá thì form đang nhập dở mất sạch.
- **Đang khoá thì không có một phút ân hạn.** Thiếu điều kiện này, ai cầm máy cũng vào được: mở app, gặp màn hình khoá, ra ngoài, quay lại ngay.
- **Bỏ qua `inactive`.** Hộp thoại Face ID cũng làm app chuyển sang `inactive`. Khoá theo nó là vừa mở khoá xong lại khoá.

Trên iOS, modal là một lớp riêng nằm trên toàn bộ cây React, `zIndex` bao nhiêu cũng không che được. `FullWindowOverlay` của `react-native-screens` gắn màn hình khoá thẳng vào cửa sổ của app nên che được.

### 5.5. Có những thứ chỉ đổi được bằng cách build lại

App trên điện thoại gồm hai phần:

| | Phần native | Phần JavaScript |
| --- | --- | --- |
| Gồm | Thư viện native, quyền, lời giải thích, tên app, biểu tượng | Code trong `src/` |
| Sửa xong thì | Phải build và cài lại | Lưu file là thấy |

Expo Go là phần native do Expo build sẵn. App của bạn chỉ mượn nó để chạy phần JavaScript. Vì vậy những gì khai báo trong `plugins` của `app.json` **không có tác dụng trong Expo Go**, chỉ hiện ra khi bạn build app riêng.

Mỗi quyền phải kèm một câu nói rõ dùng để làm gì, Apple có thể từ chối app vì câu quá chung chung. Hai dòng nữa trong `app.json` cũng đáng để ý:

- `"microphonePermission": false`: mặc định `expo-image-picker` xin luôn cả micro để quay video. App không quay video thì bỏ đi, vì một app ghi chi tiêu mà đòi micro thì ai cũng ngại.
- `"enableRemoteNotifications": false`: app chỉ dùng thông báo cục bộ, nên không khai báo quyền nhận push. Tài khoản Apple miễn phí không ký được app có quyền này.

## 6. Build app của riêng bạn (không bắt buộc)

**Development build** là bản Expo Go của riêng bạn: vẫn sửa code là thấy ngay, nhưng có đủ quyền, tên và biểu tượng của app. Chọn theo thứ bạn có:

| Bạn có | Cách làm | Chi phí |
| --- | --- | --- |
| Điện thoại Android, máy tính bất kỳ | Android Studio trên máy tính | Miễn phí |
| iPhone và máy Mac | Xcode trên máy Mac | Miễn phí với Apple ID thường, app hết hạn sau 7 ngày thì cài lại |
| Điện thoại Android, không muốn cài Android Studio | EAS Build, build trên máy chủ của Expo | Có gói miễn phí, giới hạn số lần build mỗi tháng, hết lượt thì chờ tháng sau chứ không bị tính tiền |
| iPhone, không có máy Mac | EAS Build | Cần tài khoản Apple Developer, 99 USD mỗi năm |

Nếu bạn rơi vào dòng cuối, cứ học tiếp bằng Expo Go. Phần 6 chỉ thiếu mỗi Face ID.

**Bước 1.** Thử trên một nhánh riêng, để quay lại Expo Go lúc nào cũng được:

```bash
git switch -c thu-build
```

```bash
npx expo install expo-dev-client
```

Từ lúc này `npx expo start` mặc định mở bản build riêng. Muốn mở bằng Expo Go thì thêm `--go`:

```bash
npx expo start --go
```

**Bước 2a. Build trên máy của bạn.** Cắm điện thoại bằng dây. Android phải bật gỡ lỗi USB:

```bash
npx expo run:android --device
```

iPhone phải bật Chế độ nhà phát triển (Cài đặt → Quyền riêng tư & Bảo mật):

```bash
npx expo run:ios --device
```

Lần đầu khá lâu vì phải biên dịch toàn bộ phần native. Lệnh này tạo thư mục `android/` hoặc `ios/`. Chúng được sinh ra từ `app.json` và đã nằm trong `.gitignore`, đừng sửa tay. Nó cũng đổi hai lệnh `android` và `ios` trong `package.json`.

**Bước 2b. Hoặc build bằng EAS.** Code được gửi lên máy chủ của Expo để build. Đăng nhập, tạo cấu hình, rồi build:

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest build:configure
```

```bash
npx eas-cli@latest build --platform android --profile development
```

Build xong có mã QR để tải file cài đặt về điện thoại.

**Bước 3.** Chạy `npx expo start` rồi mở app vừa cài. Từ đây chỉ build lại khi thêm thư viện native hoặc sửa `app.json`.

App mới là một app khác với Expo Go, nên **sổ của nó trống**. Dữ liệu bạn đã nhập vẫn nằm trong Expo Go.

## 7. Khoá app bảo vệ được tới đâu

Nói rõ để không tự tin nhầm. Khoá này ngăn người đang cầm chiếc điện thoại đã mở của bạn tò mò xem sổ. Nó **không mã hoá dữ liệu**: file SQLite vẫn đọc được với ai lấy được file đó ra khỏi máy.

Dữ liệu thật sự nhạy cảm, như token đăng nhập, phải nằm trong Keychain của iOS hoặc Keystore của Android. Phần 7 sẽ dùng tới chúng qua `expo-secure-store`.

## 8. Bẫy thường gặp

**Mở app thấy "Không mở được sổ" ngay sau khi cập nhật.** Bạn đã làm bài tập 1 của Phần 4 trên chính máy này. Lúc đó database đã lên phiên bản 2 với cột `created_at`, nên bước nâng cấp thứ 2 của `main`, bước thêm cột `receipt`, bị bỏ qua. Cách sửa: giữ bước của bạn ở vị trí thứ 2, và chuyển bước thêm `receipt` xuống thứ 3. Đây là chuyện có thật khi hai người cùng thêm migration trên hai nhánh.

**Dọn ảnh khi chưa chắc đã đọc được dữ liệu.** Đọc database hỏng, danh sách rỗng, và "xoá mọi ảnh không ai dùng" trở thành "xoá tất cả ảnh". `use-load-app.ts` chỉ dọn sau khi đọc thành công.

**Mở hai database cùng lúc.** Bản đầu của phần này đọc giao dịch và cài đặt bằng `Promise.all`, và bản web không mở được: `cannot start a transaction within a transaction`. Đọc lần lượt là hết.

**Hỏi mở khoá lặp mãi trên Android.** Màn hình nhập mã PIN là một ứng dụng khác, nên việc hỏi mở khoá cũng đẩy app xuống nền rồi kéo lên lại. Nếu lần quay lại nào cũng hỏi thì bấm Huỷ không bao giờ thoát được. Xem biến `asking` trong `lock.ts`.

**Người dùng tự khoá mình ở ngoài.** Bật khoá app xong rồi gỡ mật mã của máy thì không còn gì để hỏi. App phải cho vào, nếu không sổ sẽ kẹt vĩnh viễn.

**Muốn hiện lại hộp thoại xin quyền để thử.** Gỡ app (hoặc Expo Go) rồi cài lại. Gỡ là mất luôn dữ liệu trong đó.

**Android tắt app trong lúc máy ảnh đang mở.** Máy yếu có thể làm vậy, và những gì đang nhập trên form sẽ mất. `expo-image-picker` có `getPendingResultAsync()` để lấy lại tấm ảnh, app này chưa dùng.

## 9. Bài tập

**Bài 1. Dấu kẹp giấy.** Trong danh sách, giao dịch nào có ảnh thì hiện thêm một icon kẹp giấy nhỏ cạnh dòng chữ phụ. Trình đọc màn hình cũng phải biết.

**Bài 2. Chọn thời gian khoá.** Thêm ba lựa chọn dưới công tắc Khoá app: ngay lập tức, 1 phút, 5 phút. Máy đang có cài đặt cũ, chưa có trường mới này, thì phải thành 1 phút.

**Bài 3. Phóng to hoá đơn.** Ở màn hình xem ảnh, chụm hai ngón để phóng to tối đa 5 lần, kéo để xem phần bị khuất nhưng không kéo quá mép. Bạn đã có đủ kiến thức từ Phần 5.

**Bài 4. Đừng nhắc khi đã ghi.** Hôm nay đã có giao dịch thì tối nay không nhắc nữa. Lịch lặp mỗi ngày không làm được việc này, vì lúc 21:00 không có code nào của bạn chạy để kiểm tra. Hãy nghĩ cách khác, và nhớ gỡ lịch cũ.

**Bài 5. Build app của bạn.** Làm theo mục 6 nếu bạn có đủ đồ. Tìm bốn chỗ khác với lúc chạy trong Expo Go.

## 10. Tự kiểm tra

1. Vì sao không xin mọi quyền ngay lần đầu mở app cho xong?
2. Người dùng từ chối quyền máy ảnh, hôm sau bấm Chụp ảnh lần nữa. Chuyện gì xảy ra nếu code chỉ gọi `request`?
3. Vì sao cột `receipt` chứa `3f2a….jpg` chứ không phải `file:///…/3f2a….jpg`?
4. Vì sao khoá lúc rời app thay vì lúc quay lại?
5. Sửa câu giải thích quyền trong `app.json` rồi lưu, mà Expo Go vẫn hiện câu cũ. Vì sao?
