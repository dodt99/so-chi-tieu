export type TransactionType = 'expense' | 'income';

export type CategoryId =
  | 'food'
  | 'transport'
  | 'shopping'
  | 'bills'
  | 'entertainment'
  | 'salary'
  | 'health'
  | 'other';

export type Transaction = {
  id: string;
  type: TransactionType;
  /**
   * Số tiền VND, luôn là số nguyên DƯƠNG. Thu hay chi do `type` quyết định.
   * Không lưu số âm để tránh hai nguồn sự thật mâu thuẫn nhau (type: 'income' mà amount: -5000).
   */
  amount: number;
  categoryId: CategoryId;
  note: string;
  /** Thời điểm phát sinh, chuỗi ISO 8601 theo UTC, ví dụ "2026-12-23T01:30:00.000Z". */
  occurredAt: string;
  /**
   * Tên file ảnh hoá đơn, ví dụ "3f2a….jpg", hoặc null nếu không có ảnh.
   * Chỉ lưu TÊN, không lưu cả đường dẫn. Xem lý do trong src/lib/receipts.ts.
   */
  receipt: string | null;
};
