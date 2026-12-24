import { create } from 'zustand';

import { useNow } from '@/hooks/use-now';
import { toMonthKey } from '@/lib/date';

type MonthStore = {
  /** "YYYY-MM", hoặc null là tháng hiện tại. */
  selected: string | null;
  select: (month: string) => void;
};

/**
 * Tháng đang xem. Hai tab cùng đọc và cùng đổi, nên nằm trong store thay vì useState.
 * Không ghi xuống máy: mở lại app thì nên thấy tháng này, không phải tháng xem dở lần trước.
 */
export const useMonthStore = create<MonthStore>()((set) => ({
  selected: null,
  // Tháng hiện tại lưu là null chứ không lưu "2026-12". App có thể nằm dưới nền qua đêm giao thừa,
  // lúc mở lại phải tự sang tháng 1.
  select: (month) => set({ selected: month === toMonthKey(new Date()) ? null : month }),
}));

/** Tháng đang xem, luôn có giá trị. */
export function useMonth(): string {
  const current = toMonthKey(useNow());
  return useMonthStore((state) => state.selected) ?? current;
}
