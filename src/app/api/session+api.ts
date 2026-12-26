import { deleteSession, readSignIn, requireSession, signIn } from '@/server/auth';

/** Đăng nhập. */
export async function POST(request: Request) {
  return Response.json(signIn(await readSignIn(request)));
}

/** Đăng xuất chính máy đang gọi. */
export function DELETE(request: Request) {
  const { userId, sessionId } = requireSession(request);
  deleteSession(userId, sessionId);
  return new Response(null, { status: 204 });
}
