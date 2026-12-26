import { deleteSession, requireSession } from '@/server/auth';

/** Đăng xuất một máy từ xa. */
export function DELETE(request: Request, { id }: { id: string }) {
  const { userId } = requireSession(request);
  deleteSession(userId, id);
  return new Response(null, { status: 204 });
}
