type ApiOptions = {
  method?: 'GET' | 'POST' | 'DELETE';
  body?: unknown;
  token?: string;
};

/**
 * App có biết server ở đâu không.
 *
 * Điện thoại không có thanh địa chỉ, nên Expo Router tự dựng `location` giống trình duyệt. Lúc phát
 * triển nó trỏ tới máy tính của bạn. Bản phát hành thì lấy từ `origin` khai báo trong app.json,
 * chưa khai báo thì không có `location`.
 */
export const hasServer = typeof globalThis.location?.origin === 'string';

/** Quá chừng này mà server chưa trả lời thì thôi chờ. */
const TIMEOUT_MS = 10_000;

/** `status` là 0 khi không tới được server. `message` viết sẵn để hiện cho người dùng. */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    message: string,
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

export async function api<T>(
  path: string,
  { method = 'GET', body, token }: ApiOptions = {},
): Promise<T> {
  let response: Response;
  try {
    // App không có origin như trang web, nên "/api/..." vốn không biết là của ai. Expo Router tự
    // ghép vào địa chỉ máy tính đang chạy `npx expo start`. Bản phát hành thì phải khai báo địa
    // chỉ server thật trong app.json.
    response = await fetch(`/api${path}`, {
      method,
      headers: {
        ...(body !== undefined && { 'Content-Type': 'application/json' }),
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
      // Điện thoại vừa ra khỏi vùng Wi-Fi thì request có thể treo cả phút mà không báo lỗi.
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    throw new ApiError(0, 'Không kết nối được máy chủ.');
  }

  if (response.status === 204) return undefined as T;

  // Lỗi có thể đến từ thứ nằm giữa đường, như trang đăng nhập của Wi-Fi quán cà phê, và khi đó
  // nội dung là HTML chứ không phải JSON.
  const data = await response.json().catch(() => null);
  if (!response.ok || data === null) {
    throw new ApiError(response.status, data?.error ?? 'Máy chủ gặp lỗi. Hãy thử lại sau.');
  }
  return data;
}
