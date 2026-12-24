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

const compactFormatter = new Intl.NumberFormat('vi-VN', { maximumFractionDigits: 1 });

/**
 * 2500000 → "2,5 tr". Dùng cho trục biểu đồ, nơi không đủ chỗ viết đầy đủ.
 * Tự viết thay vì dùng `notation: 'compact'`, vì mỗi máy viết tắt một kiểu.
 */
export function formatCompactVnd(amount: number): string {
  if (amount >= 1e9) return `${compactFormatter.format(amount / 1e9)}\u00A0tỷ`;
  if (amount >= 1e6) return `${compactFormatter.format(amount / 1e6)}\u00A0tr`;
  if (amount >= 1e3) return `${compactFormatter.format(amount / 1e3)}k`;
  return compactFormatter.format(amount);
}

export function formatSignedVnd(type: TransactionType, amount: number): string {
  return `${type === 'income' ? '+' : '-'}${formatVnd(amount)}`;
}
