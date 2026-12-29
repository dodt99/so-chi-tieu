# Phần 8: Kiểm thử và phát hành

Phần cuối. App không có thêm tính năng lớn nào, nhưng có những thứ một app cần trước khi giao cho người khác dùng: test, màn hình báo lỗi, chỗ xoá tài khoản, icon riêng, và cấu hình để build ra file cài đặt. Lời giải bài tập nằm ở [08-loi-giai.md](08-loi-giai.md).

App vẫn chạy trong Expo Go như trước. Lấy code về rồi:

```bash
npm install
```

```bash
npx expo start
```

Chạy test không cần điện thoại, cũng không cần dev server:

```bash
npm test
```

Lần đầu mất chừng nửa phút vì Jest phải dịch cả React Native. Những lần sau chỉ vài giây.

## 1. Khác biệt lớn nhất: bản đã phát hành thì không gọi lại được

```text
WEB       deploy ──→ tải lại trang là có bản mới ──→ hỏng thì deploy lại, vài phút

APP       build ──→ store duyệt ──→ từng người tự cập nhật, hoặc không bao giờ
            │                              │
            │                              └─ luôn có người dùng bản của nửa năm trước
            └─ mất vài giờ tới vài ngày
```

Mọi thứ trong phần này đều từ đó mà ra:

- **Test** để lỗi không lọt vào bản build.
- **ErrorBoundary** để lỗi đã lọt thì không làm sập cả app.
- **Số phiên bản** trong Cài đặt để biết người báo lỗi đang dùng bản nào.
- **Cập nhật OTA** để sửa được code JavaScript mà không phải qua store.

## 2. Thử trên điện thoại trước

1. Chạy `npm test` và đọc tên các test. Đó là danh sách những gì app hứa.
2. Mở `src/app/(tabs)/stats.tsx`, thêm `throw new Error('thử');` vào dòng đầu của component. Mở tab Thống kê. Lúc phát triển có thể có cửa sổ lỗi đè lên trên, đóng nó đi là thấy "Màn hình này gặp lỗi". Thanh tab vẫn bấm được. Xoá dòng đó rồi bấm **Thử lại**.
3. Vào **Cài đặt**, đăng nhập, rồi bấm **Xoá tài khoản**. Sổ trên máy vẫn còn. Trình duyệt đang đăng nhập cùng tài khoản thì bị đăng xuất trong vòng 30 giây.
4. Kéo xuống cuối tab Cài đặt để thấy dòng phiên bản.

Icon và màn hình chờ mới không thấy được trong Expo Go, vì ở đó bạn đang mở app Expo Go. Phải build ra app riêng, xem mục 6.

## 3. Đọc code theo thứ tự này

1. `jest.config.js` và `src/test/months.test.ts`: test đơn giản nhất, hàm vào ra.
2. `src/test/database.test.ts` và `__mocks__/expo-sqlite.ts`: SQL thật chạy trong Node.
3. `src/test/sync.test.ts`: hai điện thoại và một server trong cùng một file test.
4. `src/test/app.test.tsx`: mở cả app rồi bấm như người dùng.
5. `src/app/_layout.tsx`: `ErrorBoundary` và `screenErrorBoundary`.
6. `src/store/session.ts`, hàm `deleteAccount`, rồi `src/server/auth.ts`, hàm `deleteUser`.
7. `src/lib/transactions.ts`, hàm `inMonth`: chỗ duy nhất được sửa vì hiệu năng.
8. `eas.json`, và `VersionCard` trong `src/app/(tabs)/settings.tsx`.

## 4. Bảng đối chiếu với web

| Web | React Native | Cần nhớ |
| --- | --- | --- |
| Vitest, Jest với jsdom | Jest với `jest-expo` | Không có trình duyệt giả. Phần native phải thay bằng bản giả |
| `@testing-library/react` | `@testing-library/react-native` | Cùng cách tìm: theo vai trò, theo chữ. `render` và `userEvent` đều phải `await` |
| Playwright, Cypress | Maestro, Detox | Cần máy ảo hoặc máy thật |
| `error.tsx` của Next.js | `ErrorBoundary` của Expo Router | Cùng ý tưởng: nhận `error` và `retry` |
| Lighthouse, tab Performance | React Native DevTools, nhấn `j` trong terminal | Đo trên máy thật, và tắt chế độ phát triển |
| Bundle analyzer | Expo Atlas | Kích thước tính cả phần native, không chỉ JavaScript |
| `vite build` ra `dist/` | EAS Build hoặc Gradle, Xcode ra APK, AAB, IPA | Phải ký bằng khoá của bạn |
| Đẩy lên Vercel | Gửi lên store, chờ duyệt | Hoặc gửi OTA nếu chỉ sửa JavaScript |
| Tên miền | `origin` trong `app.json` | App không có thanh địa chỉ nên phải khai báo |

## 5. Năm khái niệm chính

### 5.1. Test ở tầng nào

| Tầng | File | Bắt được | Không bắt được |
| --- | --- | --- | --- |
| Hàm thuần | `form.test.ts`, `months.test.ts` | Tính sai, đổi tháng sai, sai múi giờ | Gọi nhầm hàm, quên gọi |
| Database | `database.test.ts` | SQL sai, nâng cấp làm mất dữ liệu | Khác biệt của SQLite trên từng máy |
| Đồng bộ | `sync.test.ts` | Mất dữ liệu khi rớt mạng, hai máy lệch nhau | HTTP, chứng chỉ, server quá tải |
| Cả app | `app.test.tsx` | Luồng bấm bị đứt, chữ báo lỗi biến mất | Bố cục, cử chỉ, bàn phím, quyền, tốc độ |

Cột cuối là phần quan trọng. Jest chạy trong Node, không có điện thoại nào cả. Nút bị bàn phím che mất thì test vẫn đạt. Vì vậy trước mỗi lần phát hành vẫn phải cầm máy thật bấm qua một lượt.

Ở đây giả càng ít càng tốt. `__mocks__/expo-sqlite.ts` không trả về dữ liệu dựng sẵn mà dùng SQLite của Node, nên câu SQL viết sai là test trượt. Test đồng bộ gọi thẳng code thật của server, chỉ giả sợi dây mạng ở giữa.

### 5.2. Test phải trượt được

Một test luôn đạt thì không kiểm tra gì cả. Cách thử: cố tình làm hỏng code rồi chạy lại. Ví dụ, trong `deleteTransaction` ở `src/db/transactions.ts`, bỏ `pending = 1`. Test "xoá ở máy này thì máy kia cũng mất" phải trượt.

Khi viết phần này tôi đã làm hỏng code theo nhiều cách. Có hai chuyện đáng kể lại:

- **Một test đạt vì lý do sai.** "Một màn hình hỏng thì vẫn đi sang tab khác được" báo đạt, nhưng màn hình hỏng là do bản giả của Reanimated nạp lỗi, chứ không phải do dữ liệu hỏng mà test tự tạo ra.
- **Một chỗ hở vẫn còn đó.** Đổi `max($now, updated_at + 1)` thành `$now` thì cả 30 test vẫn đạt, dù đó là đoạn chữa một lỗi thật ở Phần 7. Bài tập 3 bịt chỗ này lại.

### 5.3. Đo trước khi sửa

Tôi tạo 5.000 giao dịch, tức gần ba năm nếu mỗi ngày ghi năm khoản, rồi đo từng hàm trên Hermes, bộ máy chạy JavaScript của React Native:

| Hàm | Trước | Sau |
| --- | --- | --- |
| `inMonth`, lọc theo tháng | 8 ms | 0,3 ms |
| `summarize`, `groupByDay`, `expensesByDay` | Không đáng kể | Không sửa |

Bản cũ tạo một `Date` cho từng giao dịch rồi hỏi nó thuộc tháng nào. Bản mới đổi hai đầu tháng ra chuỗi ISO một lần, rồi so sánh chuỗi.

8 ms nghe nhỏ, nhưng màn hình 120 Hz chỉ cho bạn 8,3 ms mỗi khung hình. Con số đó đo trên máy tính, điện thoại còn chậm hơn. Cùng hàm đó trên V8 của Node chỉ mất 1,7 ms, nên đừng lấy số đo từ Node hay Chrome để kết luận cho điện thoại.

Những hàm còn lại trông cũng có vẻ tối ưu được. Đo ra thấy không đáng, nên giữ nguyên bản dễ đọc.

Muốn tự đo trên máy của bạn:

- Nhấn `j` trong terminal để mở React Native DevTools, vào tab **Profiler**, bấm ghi rồi thao tác trên app.
- Tắt chế độ phát triển trước khi kết luận, vì nó làm app chậm đi nhiều lần:

```bash
npx expo start --no-dev --minify
```

Ở chế độ này thẻ đăng nhập biến mất. Mục 8 nói vì sao.

Xem gói JavaScript gồm những gì:

```bash
EXPO_ATLAS=true npx expo export --platform android
```

```bash
npx expo-atlas .expo/atlas.jsonl
```

### 5.4. Lỗi không bắt thì cả app sập

Trên web, component lỗi thì trang trắng, người dùng tải lại. Trong app đã phát hành, app đóng ngay trước mặt họ. Mở lại, vào đúng màn hình đó, sập tiếp.

`_layout.tsx` có hai lớp:

- `export function ErrorBoundary`: lớp ngoài cùng, thay cho cả app.
- `unstable_settings.screenErrorBoundary`: bọc riêng từng màn hình, nên thanh tab và nút Back còn nguyên. Đây là tuỳ chọn mới của SDK 58.

ErrorBoundary chỉ bắt lỗi xảy ra **lúc vẽ**. Lỗi trong `onPress`, trong `async`, trong `useEffect` chạy muộn thì vẫn phải `try/catch` như trước giờ.

### 5.5. App có hai lớp

```text
┌──────────────────────────────────────┐
│ JavaScript, ảnh, font                │  đổi được bằng OTA, vài phút
├──────────────────────────────────────┤
│ Native: React Native, camera, SQLite │  phải build lại và qua store
│ icon, tên app, quyền, splash         │
└──────────────────────────────────────┘
```

Biết thay đổi của mình nằm ở lớp nào thì biết phải làm gì. Sửa một câu chữ: OTA. Cài thêm thư viện có phần native, đổi icon, xin thêm quyền: build lại.

`runtimeVersion` là mã nối hai lớp. Bản OTA chỉ được giao cho app có cùng `runtimeVersion`. Nhờ vậy code JavaScript gọi camera kiểu mới không rơi vào một app cũ chưa có phần native đó.

## 6. Build ra file APK

APK giống như thư mục `dist/` được nén lại, thêm phần native và một chữ ký:

```text
1. prebuild   app.json ──→ thư mục android/, một dự án Android thật
2. Metro      src/*.tsx ──→ một file JavaScript ──→ Hermes dịch ra bytecode
3. Gradle     biên dịch Kotlin và C++ của React Native và các thư viện
4. Ký         đóng gói, ký bằng khoá ──→ app-release.apk
```

Web chỉ có bước 2. Bước 3 là lý do build lâu.

| Đuôi | Là gì | Cài thẳng lên máy được không |
| --- | --- | --- |
| `.apk` | App Android hoàn chỉnh | Được |
| `.aab` | Nguyên liệu để Google Play tự làm APK cho từng loại máy | Không |
| `.ipa` | App iPhone | Chỉ máy đã đăng ký với tài khoản Apple Developer |

### Cách A: EAS Build, không cần cài gì

Máy chủ của Expo làm cả bốn bước. Cần một tài khoản Expo miễn phí.

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest build --platform android --profile preview
```

Lần đầu nó hỏi hai câu, đều chọn **Yes**: tạo dự án trên Expo (nó ghi thêm `projectId` vào `app.json`, nhớ commit), và tạo **keystore**, tức khoá để ký. Expo giữ khoá đó giúp bạn. Build xong thì terminal hiện một đường link. Mở link trên điện thoại Android, tải về, cho phép cài từ nguồn ngoài store.

`--profile preview` trỏ tới mục cùng tên trong `eas.json`. `"distribution": "internal"` ở đó khiến kết quả là APK. Profile `production` cho ra AAB để gửi lên store.

Gói miễn phí giới hạn số lần build mỗi tháng (lúc viết bài là 15 bản Android và 15 bản iOS), và phải xếp hàng. Hết lượt thì chờ sang tháng, không bị tính tiền.

### Cách B: build trên máy của bạn

Không giới hạn số lần, không cần tài khoản. Đổi lại phải cài **Android Studio** (để có Android SDK) và **JDK 17**. Thiếu đúng bản 17 thì Gradle có thể báo `Cannot find a Java installation`. Đặt biến môi trường `ANDROID_HOME` trỏ tới thư mục SDK, rồi:

```bash
npx expo prebuild --platform android
```

```bash
cd android
```

```bash
./gradlew assembleRelease
```

Trên Windows, dòng cuối là `.\gradlew assembleRelease`. Lần đầu Gradle tải thêm vài GB công cụ, nên hãy chạy lúc mạng khoẻ.

Mặc định Gradle build cho cả bốn loại chip. Hầu hết điện thoại hiện nay dùng `arm64-v8a`, nên chỉ build loại đó cho nhanh và nhẹ:

```bash
./gradlew assembleRelease -PreactNativeArchitectures=arm64-v8a
```

Tôi đã chạy đúng lệnh này trên một máy ảo Linux 4 nhân: gần 8 phút, ra file 35,7 MB. Phần native chiếm 25 MB, JavaScript chỉ 4 MB. Cùng code đó, build cho chip x86, đã mở được trên máy ảo Android 9: thêm giao dịch, vuốt xoá, hoàn tác, đặt lời nhắc, tắt hẳn rồi mở lại đều đúng.

File nằm ở `android/app/build/outputs/apk/release/app-release.apk`. Đường dẫn này tính từ thư mục gốc của dự án. Chép file sang điện thoại rồi mở, hoặc cắm cáp USB, bật gỡ lỗi USB, và chạy ngay trong thư mục `android/`:

```bash
adb install app/build/outputs/apk/release/app-release.apk
```

Ba điều cần biết:

- **Bản này ký bằng khoá debug.** Khoá đó nằm công khai trong template, ai cũng có. Cài lên máy mình thì được, Google Play thì từ chối. Muốn có khoá riêng, làm theo [hướng dẫn của Expo](https://docs.expo.dev/guides/local-app-production/). Mất khoá là chuyện lớn, đừng để nó trong git.
- **Thư mục `android/` là đồ sinh ra.** Nó đã nằm trong `.gitignore`. Đừng sửa tay, sửa `app.json` rồi chạy `prebuild` lại.
- **`prebuild` sửa hai dòng trong `package.json`**, đổi `expo start --android` thành `expo run:android`. Muốn dùng Expo Go tiếp thì bỏ thay đổi đó: `git checkout package.json`.

### Sổ trong Expo Go không tự sang app mới

Với điện thoại, Expo Go và Sổ Chi Tiêu là hai app khác nhau, mỗi app có vùng dữ liệu riêng. App mới mở ra là một cuốn sổ trống. Tương tự, bản ký bằng khoá debug và bản ký bằng khoá của EAS không cài đè lên nhau được. Phải gỡ bản cũ, và gỡ app là mất sổ. Đã bắt đầu ghi thật thì giữ nguyên một cách build.

### iPhone

Cần tài khoản Apple Developer, 99 USD mỗi năm, kể cả khi chỉ cài lên máy mình bằng EAS. Mỗi chiếc iPhone phải đăng ký trước bằng `npx eas-cli@latest device:create`. Chưa muốn trả tiền thì Expo Go vẫn là cách tốt nhất.

## 7. Cập nhật OTA

`expo-updates` đã được cài sẵn nhưng đang tắt, vì chưa biết hỏi bản mới ở đâu. Bật lên cần tài khoản Expo:

```bash
npx eas-cli@latest update:configure
```

Lệnh này thêm `runtimeVersion` và `updates.url` vào `app.json`, thêm `channel` vào `eas.json`. Đó là thay đổi ở lớp native, nên phải build lại một lần. Từ đó về sau, sửa JavaScript xong chỉ cần:

```bash
npx eas-cli@latest update --channel preview --environment preview --message "Sửa lỗi hiển thị số tiền"
```

Mỗi lần mở, app hỏi có bản mới không, tải về ở phía sau, và **lần mở kế tiếp** mới dùng. Vì vậy người dùng luôn chậm một nhịp. `VersionCard` hiện nút "Đã có bản mới, khởi động lại" cho ai không muốn đợi, kèm mã của bản đang chạy.

`runtimeVersion` mặc định lấy theo `version` trong `app.json`. Cài thêm thư viện native thì phải tăng `version` trước khi build. Quên bước này là bản OTA mới rơi vào app cũ, gọi vào phần native không tồn tại, và sập.

Hai store cho phép OTA để sửa lỗi và cải thiện nhỏ. Dùng nó để biến app thành một thứ khác hẳn với bản đã duyệt thì bị gỡ.

## 8. Server cho bản thật

Lúc phát triển, `fetch('/api/sync')` tới được máy tính của bạn vì Expo Router biết code đang được tải từ đâu. App đã phát hành mang code bên trong, nên phải nói cho nó biết:

```json
["expo-router", { "asyncRoutes": false, "origin": "https://so.example.com" }]
```

Chưa khai báo thì `hasServer` trong `src/lib/api.ts` là `false`, và thẻ đăng nhập không hiện. App vẫn dùng được đầy đủ trên một máy. Chạy Expo Go với `--no-dev` cũng rơi vào trường hợp này.

Server của app ghi vào một file SQLite, nên nó cần **một máy chạy Node 22.13 trở lên và có ổ đĩa lâu dài**. Máy chủ VPS thì được. EAS Hosting, Vercel và những nơi kiểu serverless thì không: mỗi lần chạy là một máy khác, file ghi ra không còn. Muốn dùng những nơi đó phải đổi `src/server/database.ts` sang một database thuê ngoài.

```bash
npx expo export --platform web
```

```bash
SERVER_DATABASE=/var/lib/so-chi-tieu/server.sqlite npx expo serve --port 8080
```

Đặt HTTPS phía trước nó. Android chặn `http` thường trong bản phát hành, nên địa chỉ kiểu `http://192.168.1.10:8080` chạy được lúc phát triển mà hỏng trong APK. Và trước khi cho người lạ dùng, đọc lại danh sách những gì còn thiếu ở [mục 8 của Phần 7](07-server-va-offline.md#8-server-này-dùng-được-tới-đâu).

## 9. Lên store

| Việc | Google Play | App Store |
| --- | --- | --- |
| Phí tài khoản | 25 USD, một lần | 99 USD mỗi năm |
| Thử trước khi phát hành | Tài khoản cá nhân mới phải có 12 người thử liên tục 14 ngày | TestFlight, không bắt buộc |
| Chính sách quyền riêng tư | Bắt buộc, là một trang web | Bắt buộc, là một trang web |
| Khai báo dữ liệu thu thập | Data safety | App Privacy |
| Xoá tài khoản | Trong app, và một trang web để yêu cầu xoá | Trong app |
| Ảnh chụp màn hình | Bắt buộc | Bắt buộc |

Quy định thay đổi thường xuyên, nên đọc lại trang chính thức trước khi nộp: [thử nghiệm của Google Play](https://support.google.com/googleplay/android-developer/answer/14151465), [xoá tài khoản của Google Play](https://support.google.com/googleplay/android-developer/answer/13327111), [xoá tài khoản của Apple](https://developer.apple.com/support/offering-account-deletion-in-your-app).

Repo này đã có: nút xoá tài khoản, câu giải thích khi xin từng quyền, icon, `usesNonExemptEncryption` để khỏi bị hỏi về mã hoá ở mỗi lần gửi, và đã gỡ quyền "hiện đè lên app khác" mà template đòi nhưng app không dùng. Phần còn thiếu là việc của bạn: trang chính sách, trang yêu cầu xoá tài khoản, ảnh chụp, và một server thật nếu muốn mở đăng nhập.

Build bản để nộp, rồi gửi đi:

```bash
npx eas-cli@latest build --platform android --profile production
```

```bash
npx eas-cli@latest submit --platform android
```

Lần đầu với Google Play, bạn phải tạo app trong Play Console trước, và đưa cho EAS một khoá dịch vụ của Google. Lệnh `submit` hướng dẫn từng bước.

## 10. Bẫy thường gặp

**Thử thấy ổn trong Expo Go, build ra thì hỏng.** Expo Go chạy ở chế độ phát triển và có sẵn quyền của nó. Trước khi phát hành phải thử chính bản build, nhất là quyền, thông báo, icon và Face ID.

**Test đạt ở máy mình, trượt trên CI.** Thường là múi giờ. Máy bạn ở giờ Việt Nam, CI ở giờ UTC, và giao dịch lúc 6 giờ sáng ngày 1 thuộc hai tháng khác nhau. `jest.config.js` cố định `TZ`.

**Chép tên bước nâng cấp vào test bằng cách import từ code.** Khi có người sửa nhầm bước cũ, test đổi theo và vẫn đạt. `database.test.ts` chép nguyên cấu trúc bản 1 vào file.

**Tìm phần tử theo `testID`.** Test vẫn đạt khi nút không còn chữ và trình đọc màn hình không đọc được. Tìm theo vai trò và tên thì kiểm luôn cả hai.

**Đăng xuất thì quên trước, xoá tài khoản thì hỏi trước.** Hai hàm trông giống nhau mà thứ tự ngược nhau. Đăng xuất phải xong ngay kể cả khi mất mạng. Xoá tài khoản mà báo xong trong khi server chưa nhận được thì dữ liệu nằm lại mãi mãi.

**Để khoá bí mật trong app.** Mọi thứ trong APK đều giải nén ra đọc được, kể cả biến `EXPO_PUBLIC_`. Khoá của dịch vụ trả tiền phải nằm ở server.

**Gửi OTA xong mà không ai nhận được.** Thường là vì đã tăng `version` nhưng chưa build bản mới, nên chưa app nào có `runtimeVersion` đó.

## 11. Bài tập

**Bài 1. Lỗi thật trong repo này.** `formatCompactVnd` viết nhãn cho trục biểu đồ: `45k`, `2,5 tr`. Nó có một lỗi ở con số nằm sát ranh giới. Hãy viết test dạng bảng bằng `test.each` để tìm ra, rồi mới sửa.

**Bài 2. Test xoá và hoàn tác.** Xoá "Phở bò", bấm Hoàn tác, dòng đó phải quay lại. Thêm một test nữa: không bấm gì thì thanh Hoàn tác biến mất sau 5 giây, và test không được đợi 5 giây thật. Gợi ý: test không vuốt được, nhưng trình đọc màn hình cũng vậy.

**Bài 3. Giữ lại một lỗi đã sửa.** Mục 5.2 của Phần 7 kể về một lỗi: hoàn tác trên máy có đồng hồ chạy chậm thì giao dịch biến mất. Viết test cho nó trong `sync.test.ts`. Rồi tự làm hỏng code để chắc là test bắt được, ở cả hai chỗ dùng `max`.

**Bài 4. CI.** Mỗi lần đẩy code, GitHub tự chạy lint, kiểm tra kiểu và test.

**Bài 5. Bản mới cho người không bao giờ tắt app.** `expo-updates` chỉ hỏi bản mới khi app được mở từ đầu. Điện thoại có thể giữ app sống ở nền cả tuần. Hãy hỏi thêm khi người dùng quay lại app, nhưng không quá một lần mỗi giờ. Viết cả test.

## 12. Tự kiểm tra

1. Nút Lưu bị bàn phím che mất. Test nào trong repo bắt được?
2. Vì sao `__mocks__/expo-sqlite.ts` dùng SQLite thật thay vì trả về một mảng dựng sẵn?
3. Bạn đổi màu một nút, thêm thư viện quét mã QR, và đổi icon app. Việc nào gửi được bằng OTA?
4. Bạn build APK trên máy mình, dùng một tháng, rồi cài bản từ EAS. Điện thoại không cho. Vì sao, và gỡ bản cũ thì mất gì?
5. Vì sao xoá tài khoản phải chờ server, còn đăng xuất thì không?

## 13. Đi tiếp từ đây

Bạn đã đi hết lộ trình. Ba hướng tiếp theo, theo thứ tự tôi khuyên:

1. **Build một APK và dùng app này mỗi ngày trong hai tuần.** Những chỗ khó chịu sẽ tự hiện ra, và đó là danh sách việc tốt hơn bất kỳ khoá học nào.
2. **Thêm một tính năng từ đầu tới cuối**, ví dụ ngân sách cho từng danh mục: cột mới, bước nâng cấp mới, đồng bộ, màn hình, test. Không nhìn code cũ cho tới khi mắc.
3. **Đọc code native một lần.** Chạy `prebuild`, mở `android/` bằng Android Studio, tìm xem mỗi dòng trong `app.json` đi vào đâu.
