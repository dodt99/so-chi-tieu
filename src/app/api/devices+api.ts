import { listDevices, requireSession } from '@/server/auth';

/** Các máy đang đăng nhập vào tài khoản này. */
export function GET(request: Request) {
  const { userId, sessionId } = requireSession(request);
  return Response.json(listDevices(userId, sessionId));
}
