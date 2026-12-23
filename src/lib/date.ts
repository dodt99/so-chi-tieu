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

export function formatDayLabel(date: Date, now: Date): string {
  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  const key = toDayKey(date);

  if (key === toDayKey(now)) return 'Hôm nay';
  if (key === toDayKey(yesterday)) return 'Hôm qua';
  return `${WEEKDAYS[date.getDay()]}, ${pad(date.getDate())}/${pad(date.getMonth() + 1)}`;
}

export function formatTime(date: Date): string {
  return `${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function formatFullDate(date: Date): string {
  return `${WEEKDAYS[date.getDay()]}, ${pad(date.getDate())}/${pad(date.getMonth() + 1)}/${date.getFullYear()}`;
}
