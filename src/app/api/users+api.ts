import { readSignIn, register } from '@/server/auth';

/** Tạo tài khoản, và đăng nhập luôn. */
export async function POST(request: Request) {
  return Response.json(register(await readSignIn(request)), { status: 201 });
}
