import { Stepper } from '@/components/stepper';
import { addDays, formatDayLabel, toDayKey } from '@/lib/date';

type DateStepperProps = {
  value: Date;
  now: Date;
  onChange: (value: Date) => void;
};

/** Lùi hoặc tiến từng ngày, không cho chọn ngày trong tương lai. */
export function DateStepper({ value, now, onChange }: DateStepperProps) {
  return (
    <Stepper
      label={formatDayLabel(value, now)}
      previousLabel="Ngày trước"
      nextLabel="Ngày sau"
      // Khoá "YYYY-MM-DD" so sánh theo bảng chữ cái cũng chính là so theo ngày.
      canGoNext={toDayKey(value) < toDayKey(now)}
      onPrevious={() => onChange(addDays(value, -1))}
      onNext={() => onChange(addDays(value, 1))}
    />
  );
}
