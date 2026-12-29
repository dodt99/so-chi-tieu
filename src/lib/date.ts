const WEEKDAYS = ['Chủ nhật', 'Thứ hai', 'Thứ ba', 'Thứ tư', 'Thứ năm', 'Thứ sáu', 'Thứ bảy'];

const pad = (value: number) => String(value).padStart(2, '0');

/**
 * Khoá "YYYY-MM-DD" theo giờ của máy, dùng để nhóm giao dịch theo ngày.
 *
 * Bẫy hay gặp: `iso.slice(0, 10)` trông gọn hơn nhưng cho ra ngày theo UTC. Ở Việt Nam (UTC+7),
 * giao dịch lúc 6h sáng 23/12 có chuỗi ISO là "2026-12-22T23:00:00Z" nên sẽ rơi nhầm sang ngày 22.
 */
export function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

/** Khoá "YYYY-MM" theo giờ của máy. */
export function toMonthKey(date: Date): string {
  return toDayKey(date).slice(0, 7);
}

/** Nửa đêm ngày 1 của tháng, theo giờ của máy. */
export function startOfMonth(month: string): Date {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber - 1, 1);
}

/**
 * Luôn tính từ ngày 1. Lấy ngày hiện tại rồi setMonth(+1) thì 31/1 thành 31/2, JavaScript tự
 * đẩy tiếp sang 3/3, và người dùng thấy tháng 2 biến mất.
 */
export function addMonths(month: string, months: number): string {
  const date = startOfMonth(month);
  date.setMonth(date.getMonth() + months);
  return toMonthKey(date);
}

/** Ngày 0 của tháng sau chính là ngày cuối của tháng này. */
export function daysInMonth(month: string): number {
  const [year, monthNumber] = month.split('-').map(Number);
  return new Date(year, monthNumber, 0).getDate();
}

/** "2026-12" → "Tháng 12/2026" */
export function formatMonth(month: string): string {
  const [year, monthNumber] = month.split('-').map(Number);
  return `Tháng ${monthNumber}/${year}`;
}

/**
 * Cộng trừ ngày theo lịch, giữ nguyên giờ phút.
 * Không cộng 24 * 60 * 60 * 1000: ở nước có đổi giờ mùa hè, một ngày có thể dài 23 hoặc 25 tiếng.
 */
export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

export function formatDayLabel(date: Date, now: Date): string {
  const key = toDayKey(date);

  if (key === toDayKey(now)) return 'Hôm nay';
  if (key === toDayKey(addDays(now, -1))) return 'Hôm qua';
  return `${WEEKDAYS[date.getDay()]}, ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

export function formatTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** Số phút từ nửa đêm thành giờ: 1260 → "21:00". */
export function formatClock(minutes: number): string {
  return `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
}

export function formatFullDate(date: Date): string {
  return `${WEEKDAYS[date.getDay()]}, ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}
