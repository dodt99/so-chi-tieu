import { deleteUser, readSignIn, register, requireSession } from '@/server/auth';

/** Tạo tài khoản, và đăng nhập luôn. */
export async function POST(request: Request) {
  return Response.json(register(await readSignIn(request)), { status: 201 });
}

/** Xoá tài khoản của chính người đang gọi, cùng mọi dữ liệu của họ. */
export function DELETE(request: Request) {
  deleteUser(requireSession(request).userId);
  return new Response(null, { status: 204 });
}
