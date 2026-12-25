import { randomUUID } from 'expo-crypto';
import { Directory, File, Paths } from 'expo-file-system';

/**
 * Ảnh hoá đơn nằm thành file trong thư mục riêng của app, database chỉ giữ tên file.
 *
 * Chỉ giữ TÊN, vì đường dẫn đầy đủ không sống lâu: iOS đặt app vào một thư mục có mã ngẫu nhiên,
 * và mã đó có thể đổi sau mỗi lần cập nhật app. Lưu cả đường dẫn thì hôm nay ảnh vẫn hiện,
 * vài tuần sau người dùng cập nhật app là mất hết ảnh, dù file vẫn còn trên máy.
 *
 * Bản dành cho web nằm ở receipts.web.ts. Metro tự chọn file theo đuôi khi build từng nền tảng.
 */
const folder = new Directory(Paths.document, 'receipts');

/**
 * Chép ảnh vừa chụp vào chỗ ở lâu dài và trả về tên file để ghi vào database.
 *
 * Bắt buộc phải chép: ảnh từ máy ảnh nằm trong thư mục cache, và hệ điều hành được quyền dọn
 * cache bất cứ lúc nào máy sắp đầy.
 */
export async function saveReceipt(uri: string): Promise<string> {
  folder.create({ idempotent: true });
  const photo = new File(uri);
  const name = `${randomUUID()}${photo.extension}`;
  await photo.copy(new File(folder, name));
  return name;
}

/** Địa chỉ để hiện ảnh, ghép lại mỗi lần dùng. */
export function receiptUri(name: string): string {
  return new File(folder, name).uri;
}

/**
 * Xoá những ảnh không còn giao dịch nào dùng tới.
 *
 * Trong lúc app chạy không nơi nào xoá ảnh cả: xoá giao dịch xong vẫn còn nút Hoàn tác, và app có
 * thể bị tắt giữa lúc đã chép ảnh mà chưa kịp ghi database. Dọn một lần lúc mở app là đủ cho mọi
 * trường hợp.
 */
export function pruneReceipts(used: ReadonlySet<string>) {
  if (!folder.exists) return;
  for (const item of folder.list()) {
    if (item instanceof File && !used.has(item.name)) item.delete();
  }
}
