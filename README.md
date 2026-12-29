# Sổ Chi Tiêu

App quản lý thu chi cá nhân, viết bằng React Native (Expo SDK 58, TypeScript). Đây là dự án để học React Native dành cho người đã quen làm web frontend.

- [Lộ trình 8 phần](docs/00-lo-trinh.md)
- [Phần 1: Nền tảng](docs/01-nen-tang.md) (bắt đầu đọc từ đây) và [lời giải](docs/01-loi-giai.md)
- [Phần 2: Điều hướng](docs/02-dieu-huong.md) và [lời giải](docs/02-loi-giai.md)
- [Phần 3: Form và state](docs/03-form-va-state.md) và [lời giải](docs/03-loi-giai.md)
- [Phần 4: Lưu trữ trên máy](docs/04-luu-tru.md) và [lời giải](docs/04-loi-giai.md)
- [Phần 5: Cử chỉ và chuyển động](docs/05-cu-chi-va-chuyen-dong.md) và [lời giải](docs/05-loi-giai.md)
- [Phần 6: Tính năng của máy](docs/06-tinh-nang-cua-may.md) và [lời giải](docs/06-loi-giai.md)
- [Phần 7: Server và offline](docs/07-server-va-offline.md) và [lời giải](docs/07-loi-giai.md)
- [Phần 8: Kiểm thử và phát hành](docs/08-kiem-thu-va-phat-hanh.md) và [lời giải](docs/08-loi-giai.md)

## Chạy app

Cần Node.js từ 22.13 (hoặc từ 24.3) và một chiếc điện thoại. Chưa cần cài Xcode hay Android Studio.

1. Cài thư viện:

   ```bash
   npm install
   ```

2. Cài app **Expo Go** từ App Store hoặc Google Play.

3. Nếu dùng **iPhone**, đăng nhập cùng một tài khoản Expo trên máy tính và trong Expo Go. Android cùng mạng Wi-Fi với máy tính thì bỏ qua bước này:

   ```bash
   npx expo login
   ```

4. Chạy dev server:

   ```bash
   npx expo start
   ```

5. Quét mã QR: Android quét trong Expo Go, iPhone quét bằng app Camera. Điện thoại và máy tính phải cùng mạng Wi-Fi.

Nếu mạng chặn kết nối giữa hai máy (hay gặp ở công ty, quán cà phê), chạy qua tunnel. Cách này cần `npx expo login` trước, kể cả với Android:

```bash
npx expo start --tunnel
```

Nhấn `w` trong terminal để xem nhanh trên trình duyệt. Bản web chỉ để xem thử: nó không có tai thỏ, bàn phím ảo hay cảm giác cuộn thật.

### Server

`npx expo start` chạy luôn cả server đồng bộ, không phải cài gì thêm. Tài khoản và sổ gửi lên nằm trong `.data/server.sqlite` trên máy tính của bạn, và không được đưa lên git. Muốn làm lại từ đầu thì tắt dev server rồi xoá thư mục `.data`.

### Lỗi "Project is incompatible with this version of Expo Go"

Mỗi bản Expo Go chỉ chạy một phiên bản SDK, còn dự án này dùng SDK 58. Khi store cập nhật Expo Go lên SDK 59, bạn sẽ gặp lỗi này:

- **Android**: tải bản Expo Go cho SDK 58 tại <https://expo.dev/go>.
- **iPhone**: cần nâng dự án lên SDK 59.

## Build ra file APK

Xem [mục 6 của Phần 8](docs/08-kiem-thu-va-phat-hanh.md#6-build-ra-file-apk). Cách nhanh nhất, không phải cài Android Studio:

```bash
npx eas-cli@latest login
```

```bash
npx eas-cli@latest build --platform android --profile preview
```

## Lệnh khác

| Lệnh | Việc |
| --- | --- |
| `npm test` | Chạy test. Không cần điện thoại hay dev server |
| `npm run typecheck` | Kiểm tra kiểu TypeScript |
| `npm run lint` | Kiểm tra ESLint |
| `npx expo install <tên>` | Cài thư viện đúng phiên bản hợp với SDK. Dùng lệnh này thay cho `npm install <tên>` |
