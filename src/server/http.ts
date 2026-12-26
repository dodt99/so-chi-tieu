/** Dừng xử lý và trả lỗi về ngay. Expo Router nhận Response được `throw` từ bất kỳ hàm nào. */
export function fail(status: number, error: string): never {
  throw Response.json({ error }, { status });
}

/**
 * Kiểu TypeScript biến mất khi chạy, nên với server mọi thứ từ ngoài vào đều là `unknown`.
 * App của bạn gửi đúng, nhưng ai cũng tự gửi được request bằng curl.
 */
export async function readBody(request: Request): Promise<Record<string, unknown>> {
  const body: unknown = await request.json().catch(() => null);
  if (typeof body !== 'object' || body === null) fail(400, 'Dữ liệu gửi lên không hợp lệ.');
  return body as Record<string, unknown>;
}
