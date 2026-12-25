/**
 * Bản web của receipts.ts: cùng tên hàm, cùng kiểu, khác cách làm.
 *
 * Trình duyệt không cho app một thư mục riêng, nên ảnh được mã hoá thành chuỗi data: rồi nằm luôn
 * trong database. Đủ để thử app trên máy tính. Đừng làm vậy trên điện thoại: mỗi ảnh nặng vài MB,
 * và cả danh sách giao dịch được nạp vào bộ nhớ lúc mở app.
 */
export async function saveReceipt(uri: string): Promise<string> {
  // Ảnh vừa chọn là địa chỉ blob:, chỉ sống tới khi tải lại trang.
  const blob = await (await fetch(uri)).blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result as string);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(blob);
  });
}

export function receiptUri(name: string): string {
  return name;
}

/** Ảnh nằm trong chính dòng của giao dịch, xoá dòng là ảnh mất theo. Không có gì để dọn. */
export function pruneReceipts(_used: ReadonlySet<string>) {}
