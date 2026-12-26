import { requireSession } from '@/server/auth';
import { readBody } from '@/server/http';
import { parseSyncRequest, sync } from '@/server/sync';

/**
 * File kết thúc bằng +api.ts chạy trên server, giống route.ts của Next.js. Đường dẫn là /api/sync.
 * Lúc phát triển, chính `npx expo start` làm server, cùng địa chỉ mà điện thoại đang tải code.
 */
export async function POST(request: Request) {
  const { userId } = requireSession(request);
  return Response.json(sync(userId, parseSyncRequest(await readBody(request))));
}
