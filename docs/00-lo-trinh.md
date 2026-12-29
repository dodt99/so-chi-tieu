# Lộ trình học React Native qua app Sổ Chi Tiêu

App quản lý thu chi trông đơn giản nhưng chạm gần hết những gì một app thật cần: danh sách dài, form và bàn phím, lưu dữ liệu khi không có mạng, camera, thông báo, khoá vân tay, đồng bộ server, phát hành lên store.

React, TypeScript, state và gọi API thì bạn đã biết, nên lộ trình không dạy lại. Trọng tâm là những chỗ mobile **khác** web.

## Tổng quan

| Phần | Bạn có gì sau phần này | Học được gì | Trạng thái |
| --- | --- | --- | --- |
| [1. Nền tảng](01-nen-tang.md) | Màn hình chính: số dư, danh sách theo ngày, bộ lọc, dark mode | Component gốc, StyleSheet, flexbox, safe area, SectionList | **Xong** |
| [2. Điều hướng](02-dieu-huong.md) | Tab, màn hình chi tiết, modal lọc theo danh mục | Expo Router, Stack/Tabs/modal, params có kiểu, deep link, nút Back Android | **Xong** |
| [3. Form và state](03-form-va-state.md) | Modal thêm và sửa giao dịch | TextInput, bàn phím ảo, validate, Zustand | **Xong** |
| [4. Lưu trữ trên máy](04-luu-tru.md) | Tắt app mở lại vẫn còn dữ liệu, lọc theo tháng, xoá giao dịch | SQLite, migration, vòng đời app | **Xong** |
| [5. Cử chỉ và chuyển động](05-cu-chi-va-chuyen-dong.md) | Vuốt để xoá, hoàn tác, biểu đồ chi tiêu, rung phản hồi | Reanimated, Gesture Handler, UI thread và JS thread | **Xong** |
| [6. Tính năng của máy](06-tinh-nang-cua-may.md) | Chụp hoá đơn, nhắc ghi chép mỗi tối, khoá bằng vân tay/Face ID | Xin quyền, camera, thông báo, sinh trắc học, development build | **Xong** |
| [7. Server và offline](07-server-va-offline.md) | Đăng nhập, đồng bộ nhiều máy, dùng được khi mất mạng | API route, TanStack Query, SecureStore, hàng đợi đồng bộ, xử lý xung đột | **Xong** |
| [8. Kiểm thử và phát hành](08-kiem-thu-va-phat-hanh.md) | Test, icon riêng, xoá tài khoản, cấu hình để build ra file cài đặt | Jest, Testing Library, đo hiệu năng, EAS Build, cập nhật OTA | **Xong** |

## Vì sao theo thứ tự này

- **Phần 1 đến 3** cho bạn một app dùng được. Phần lớn thói quen từ web cần sửa nằm ở đây.
- **Phần 4 đến 6** là chỗ mobile tách hẳn khỏi web: dữ liệu nằm trên máy, cử chỉ chạy 60–120 khung hình/giây, và hệ điều hành quyết định app được làm gì.
- **Phần 7 và 8** là việc của một app đi làm thật.

Học cả 8 phần chỉ cần app Expo Go. Phần 8 hướng dẫn build ra file cài đặt riêng, bạn làm lúc nào cũng được. Bản đầu của lộ trình nói phần 6 bắt buộc phải tự build app riêng (development build), nhưng với SDK 58 thì chỉ Face ID trên iPhone mới cần. Bài 6 có hướng dẫn build cho ai muốn thử.

## Cách học mỗi phần

1. Chạy app trên điện thoại thật và bấm thử trước khi đọc code.
2. Đọc bài học trong `docs/`, mở song song các file theo thứ tự bài đề nghị.
3. Làm bài tập. Phần này quan trọng nhất: đọc hiểu code và tự viết được là hai việc khác nhau.
4. Chỗ nào chưa rõ thì hỏi, xong mới sang phần kế tiếp.

## Công nghệ đã chọn

| Việc | Chọn | Lý do |
| --- | --- | --- |
| Framework | Expo | Tài liệu React Native khuyên dùng framework, và Expo là lựa chọn phổ biến nhất. Gần giống quan hệ giữa React và Next.js |
| Điều hướng | Expo Router | Route theo file như Next.js, deep link có sẵn |
| Style | StyleSheet thuần | Nên hiểu cách RN dàn layout trước. Sau này chuyển sang NativeWind (Tailwind cho RN) rất nhanh |
| State | Zustand | Nhỏ, API giống bản web |
| Database | expo-sqlite | SQL thật, chạy offline, có trong Expo Go |
| Server | API route của Expo Router, SQLite có sẵn trong Node | Chạy chung với `npx expo start`, không phải thuê hay đăng ký gì. Viết giống route handler của Next.js |
| Gọi API | TanStack Query | Bạn đã quen từ web. Lo giúp việc thử lại, chờ mạng, hẹn giờ |
| Test | Jest và Testing Library | Expo hỗ trợ chính thức, và cách viết giống hệt web |
| Build, cập nhật | EAS Build, `expo-updates` | Không cần Android Studio hay máy Mac. Bật lên cần tài khoản Expo miễn phí |
