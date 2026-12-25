import { receiptUri } from '@/lib/receipts';
import type { TransactionDraft } from '@/store/transactions';
import type { CategoryId, Transaction, TransactionType } from '@/types/transaction';

/** Những gì đang nằm trên form. Khác Transaction ở chỗ có thể còn thiếu. */
export type FormValues = {
  type: TransactionType;
  /** null là ô còn trống. Không dùng 0, vì "chưa nhập" và "nhập số 0" là hai chuyện khác nhau. */
  amount: number | null;
  categoryId: CategoryId | null;
  note: string;
  date: Date;
  /** Địa chỉ ảnh hoá đơn đang hiện trên form: ảnh đã lưu, hoặc ảnh tạm vừa chụp. */
  photoUri: string | null;
};

export type FormErrors = Partial<Record<'amount' | 'categoryId', string>>;

export type FormResult =
  // Chưa có `receipt`: phải chép ảnh vào thư mục của app xong mới biết tên file. Form lo việc đó.
  { ok: true; draft: Omit<TransactionDraft, 'receipt'> } | { ok: false; errors: FormErrors };

/** 11 chữ số, tức dưới 100 tỉ. Dài hơn thì gần như chắc chắn là gõ nhầm. */
const MAX_AMOUNT_DIGITS = 11;

export function toFormValues(transaction?: Transaction): FormValues {
  if (!transaction) {
    return {
      type: 'expense',
      amount: null,
      categoryId: null,
      note: '',
      date: new Date(),
      photoUri: null,
    };
  }

  const { type, amount, categoryId, note, occurredAt, receipt } = transaction;
  return {
    type,
    amount,
    categoryId,
    note,
    date: new Date(occurredAt),
    photoUri: receipt && receiptUri(receipt),
  };
}

/**
 * "45.000" → 45000. Chỉ giữ chữ số, nên dán "45.000 ₫" hay "45,000" đều ra đúng.
 * Đừng dùng Number(text): dấu chấm của Việt Nam bị hiểu là dấu thập phân, 45.000 thành 45.
 */
export function parseAmount(text: string): number | null {
  const digits = text.replace(/\D/g, '').slice(0, MAX_AMOUNT_DIGITS);
  return digits === '' ? null : Number(digits);
}

export function validateForm(values: FormValues): FormResult {
  const { type, amount, categoryId, note, date } = values;
  const errors: FormErrors = {};

  if (!amount) errors.amount = 'Nhập số tiền lớn hơn 0.';
  if (!categoryId) errors.categoryId = 'Chọn một danh mục.';

  if (!amount || !categoryId) return { ok: false, errors };

  return {
    ok: true,
    // Cắt khoảng trắng lúc lưu, không phải lúc đang gõ. Xem lý do ở ô ghi chú trong form.
    draft: { type, amount, categoryId, note: note.trim(), occurredAt: date.toISOString() },
  };
}

export function hasChanges(initial: FormValues, current: FormValues): boolean {
  return (
    initial.type !== current.type ||
    initial.amount !== current.amount ||
    initial.categoryId !== current.categoryId ||
    initial.note !== current.note ||
    initial.photoUri !== current.photoUri ||
    // Hai object Date luôn khác nhau khi so bằng ===, phải so theo mốc thời gian.
    initial.date.getTime() !== current.date.getTime()
  );
}
