/**
 * Các mốc tròn trên trục tiền, từ thấp lên cao, tối đa ba mốc. Mốc cuối luôn ≥ `max`.
 * Ví dụ max = 5.592.000 cho ra 2, 4 và 6 triệu.
 */
export function axisTicks(max: number): number[] {
  const rough = max / 3;
  const magnitude = 10 ** Math.floor(Math.log10(rough));
  const step = [1, 2, 2.5, 5, 10].map((n) => n * magnitude).find((value) => value >= rough)!;
  const count = Math.ceil(max / step);
  return Array.from({ length: count }, (_, index) => step * (index + 1));
}
