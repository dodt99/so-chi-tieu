// Ngày tháng phụ thuộc múi giờ của máy. Cố định lại, nếu không thì test đạt ở Việt Nam mà trượt trên
// máy CI đang chạy giờ UTC. Phải đặt ở đây, trước khi Jest tạo ra các tiến trình con.
process.env.TZ = 'Asia/Ho_Chi_Minh';

/** @type {import('jest').Config} */
module.exports = {
  preset: 'jest-expo',
  // Reanimated có hai bản: một bản cần phần native của điện thoại, một bản toàn JavaScript. Dòng này
  // bảo Jest lấy bản thứ hai.
  resolver: 'react-native-reanimated/jest/resolver',
  // Sau mỗi test, trả lại như cũ mọi thứ bị jest.spyOn thay thế.
  restoreMocks: true,
  // Lần chạy đầu tiên, Jest phải dịch cả React Native nên test đầu của mỗi file rất chậm.
  testTimeout: 60_000,
};
