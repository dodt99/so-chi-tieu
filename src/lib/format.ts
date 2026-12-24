import type { TransactionType } from '@/types/transaction';

// Tạo formatter một lần ở cấp module. Khởi tạo Intl.* khá tốn trên Hermes (JS engine của RN),
// nếu tạo lại trong mỗi dòng của danh sách thì khi cuộn sẽ thấy giật.
const vndFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 0 });

/** 45000 → "45.000". Dùng trong ô nhập, nơi ký hiệu ₫ nằm riêng bên ngoài. */
export function formatAmount(amount: number): string {
  return vndFormatter.format(amount);
}

// \u00A0 là khoảng trắng không ngắt dòng, giữ "₫" luôn đi liền với số.
export function formatVnd(amount: number): string {
  return `${formatAmount(amount)}\u00A0₫`;
}

export function formatSignedVnd(type: TransactionType, amount: number): string {
  return `${type === 'income' ? '+' : '-'}${formatVnd(amount)}`;
}
