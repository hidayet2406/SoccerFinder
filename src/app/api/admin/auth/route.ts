import { NextResponse } from 'next/server';
import { timingSafeEqual } from 'node:crypto';
import {
  ADMIN_COOKIE_NAME,
  createAdminSession,
  getAdminSessionMaxAge,
} from '@/lib/admin-session';
import { checkRateLimit, getClientIp } from '@/lib/rate-limit';

export const runtime = 'nodejs';

function constantTimeEqual(input: string, expected: string): boolean {
  const left = Buffer.from(input);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function POST(request: Request) {
  const limit = checkRateLimit(`admin-login:${getClientIp(request)}`, 8, 10 * 60_000);
  if (!limit.allowed) return NextResponse.json({ error: 'Çox cəhd edildi. Bir az sonra yenidən yoxlayın.' }, { status: 429 });
  const username = process.env.ADMIN_USERNAME;
  const password = process.env.ADMIN_PASSWORD;
  const sessionSecret = process.env.ADMIN_SESSION_SECRET;
  if (!username || !password || !sessionSecret) {
    return NextResponse.json({ error: 'Admin giriş ayarları sunucuda tamamlanmamış.' }, { status: 503 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: 'Giriş bilgileri okunamadı.' }, { status: 400 });
  }
  const input = body as { username?: unknown; password?: unknown };
  const validUsername = typeof input.username === 'string' && constantTimeEqual(input.username, username);
  const validPassword = typeof input.password === 'string' && constantTimeEqual(input.password, password);
  if (!validUsername || !validPassword) {
    return NextResponse.json({ error: 'Kullanıcı adı veya parola hatalı.' }, { status: 401 });
  }

  const token = await createAdminSession(username, sessionSecret);
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: getAdminSessionMaxAge(),
  });
  return response;
}

export async function DELETE() {
  const response = NextResponse.json({ success: true });
  response.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return response;
}
