import { hasChanges, parseAmount, toFormValues, validateForm } from '@/lib/transaction-form';

describe('parseAmount', () => {
  // Một bảng ví dụ dễ đọc hơn nhiều so với sáu test gần giống hệt nhau.
  test.each([
    ['45000', 45_000],
    ['45.000', 45_000],
    ['45,000 ₫', 45_000],
    ['', null],
    ['abc', null],
    ['0', 0],
    ['123456789012345', 12_345_678_901],
  ])('%j → %j', (text, amount) => {
    expect(parseAmount(text)).toBe(amount);
  });
});

describe('validateForm', () => {
  const values = { ...toFormValues(), amount: 45_000, categoryId: 'food' as const };

  test('đủ thông tin thì ra giao dịch để lưu', () => {
    expect(validateForm({ ...values, note: '  Phở bò ' })).toEqual({
      ok: true,
      draft: {
        type: 'expense',
        amount: 45_000,
        categoryId: 'food',
        note: 'Phở bò',
        occurredAt: values.date.toISOString(),
      },
    });
  });

  test('báo mọi ô còn thiếu cùng một lúc', () => {
    const result = validateForm({ ...values, amount: 0, categoryId: null });
    expect(result).toEqual({
      ok: false,
      errors: { amount: expect.any(String), categoryId: expect.any(String) },
    });
  });
});

test('hai object Date khác nhau nhưng cùng một thời điểm thì không phải là thay đổi', () => {
  const values = toFormValues();
  expect(hasChanges(values, { ...values, date: new Date(values.date) })).toBe(false);
  expect(hasChanges(values, { ...values, note: 'Phở' })).toBe(true);
});
