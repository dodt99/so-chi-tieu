import { addDays } from '@/lib/date';
import type { CategoryId, Transaction, TransactionType } from '@/types/transaction';

/**
 * Dữ liệu mẫu, chỉ được thêm khi người dùng bấm "Thêm dữ liệu mẫu" lúc sổ còn trống.
 * Ngày được tính lùi từ hôm nay để có sẵn nhóm "Hôm nay", "Hôm qua" và vài tháng trước.
 */
type MockRow = [
  daysAgo: number,
  time: string,
  type: TransactionType,
  amount: number,
  categoryId: CategoryId,
  note: string,
];

const ROWS: MockRow[] = [
  [0, '07:15', 'expense', 45_000, 'food', 'Phở bò'],
  [0, '07:50', 'expense', 32_000, 'transport', 'Grab đi làm'],
  [0, '08:20', 'expense', 29_000, 'food', 'Cà phê sữa đá'],
  [0, '08:45', 'expense', 150_000, 'health', 'Mua thuốc cảm'],
  [1, '12:10', 'expense', 55_000, 'food', 'Cơm tấm'],
  [1, '18:40', 'expense', 389_000, 'shopping', 'Áo thun'],
  [1, '20:05', 'expense', 120_000, 'entertainment', 'Vé xem phim'],
  [2, '09:00', 'expense', 642_000, 'bills', 'Tiền điện'],
  [2, '09:05', 'expense', 118_000, 'bills', 'Tiền nước'],
  [2, '12:30', 'expense', 50_000, 'food', 'Bún chả'],
  [2, '17:45', 'expense', 80_000, 'transport', 'Đổ xăng'],
  [3, '10:00', 'income', 2_500_000, 'other', 'Làm web cho khách'],
  [3, '19:20', 'expense', 460_000, 'food', 'Ăn lẩu với nhóm bạn'],
  [5, '08:00', 'income', 22_000_000, 'salary', 'Lương tháng'],
  [5, '08:30', 'expense', 5_500_000, 'bills', 'Tiền thuê nhà'],
  [5, '12:15', 'expense', 60_000, 'food', 'Bún bò Huế'],
  [5, '21:00', 'expense', 260_000, 'entertainment', 'Gia hạn gói xem phim'],
  [6, '07:30', 'expense', 25_000, 'food', 'Bánh mì'],
  [6, '15:10', 'expense', 1_290_000, 'shopping', 'Bàn phím cơ'],
  [6, '18:00', 'expense', 41_000, 'transport', 'Grab về nhà'],
  [8, '11:45', 'expense', 215_000, 'bills', 'Cước internet'],
  [8, '19:30', 'expense', 347_000, 'shopping', 'Đi siêu thị'],
  [8, '20:10', 'expense', 90_000, 'other', 'Quà sinh nhật'],
  [33, '12:00', 'expense', 75_000, 'food', 'Bánh xèo'],
  [34, '19:00', 'expense', 520_000, 'shopping', 'Giày chạy bộ'],
  [35, '08:00', 'income', 22_000_000, 'salary', 'Lương tháng trước'],
  [35, '08:30', 'expense', 5_500_000, 'bills', 'Tiền thuê nhà'],
  [36, '18:20', 'expense', 80_000, 'transport', 'Đổ xăng'],
  [65, '08:00', 'income', 22_000_000, 'salary', 'Lương'],
  [65, '08:30', 'expense', 5_500_000, 'bills', 'Tiền thuê nhà'],
  [66, '20:00', 'expense', 1_150_000, 'health', 'Khám răng'],
];

export function createMockTransactions(now: Date): Transaction[] {
  return ROWS.map(([daysAgo, time, type, amount, categoryId, note], index) => {
    const [hours, minutes] = time.split(':').map(Number);
    const date = addDays(now, -daysAgo);
    date.setHours(hours, minutes, 0, 0);

    return {
      id: `mock-${index + 1}`,
      type,
      amount,
      categoryId,
      note,
      occurredAt: date.toISOString(),
      receipt: null,
    };
  });
}
