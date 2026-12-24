import { Stepper } from '@/components/stepper';
import { useNow } from '@/hooks/use-now';
import { addMonths, formatMonth, toMonthKey } from '@/lib/date';
import { useMonth, useMonthStore } from '@/store/month';

/** Đổi tháng đang xem cho cả hai tab. Tự nối với store nên đặt ở đâu cũng được, không cần props. */
export function MonthStepper() {
  const month = useMonth();
  const select = useMonthStore((state) => state.select);
  const now = useNow();

  return (
    <Stepper
      label={formatMonth(month)}
      previousLabel="Tháng trước"
      nextLabel="Tháng sau"
      canGoNext={month < toMonthKey(now)}
      onPrevious={() => select(addMonths(month, -1))}
      onNext={() => select(addMonths(month, 1))}
    />
  );
}
