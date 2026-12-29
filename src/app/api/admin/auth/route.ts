import { NextResponse } from 'next/server';
import {
  ADMIN_COOKIE_NAME,
  SESSION_TTL_SECONDS,
  createAdminSessionToken,
  getAdminEnvStatus,
  requireAdminApi,
  verifyAdminPassword,
} from '@/lib/adminAuth';
import { getClientIP } from '@/lib/geo';
import { rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

/* POST：管理员密码登录，校验通过后写入 HttpOnly 签名 Cookie */
export async function POST(request: Request) {
  const ip = getClientIP(request);
  const envStatus = getAdminEnvStatus();

  if (!envStatus.ready) {
    return NextResponse.json(
      { success: false, error: '服务端尚未完成管理台环境变量配置' },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const password = typeof body?.password === 'string' ? body.password : '';

  if (!password) {
    return NextResponse.json({ success: false, error: '请输入管理密码' }, { status: 400 });
  }

  if (!verifyAdminPassword(password)) {
    // 严格防爆破：单 IP 15 分钟内最多允许输错 5 次
    if (!rateLimit(`admin_login_fail:${ip}`, 5, 15 * 60_000)) {
      return NextResponse.json(
        { success: false, error: '密码错误次数过多，已锁定 15 分钟' },
        { status: 429 }
      );
    }
    return NextResponse.json({ success: false, error: '密码不正确' }, { status: 403 });
  }

  const token = createAdminSessionToken();
  if (!token) {
    return NextResponse.json({ success: false, error: '签发会话失败' }, { status: 500 });
  }

  const res = NextResponse.json({ success: true });
  res.cookies.set(ADMIN_COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: SESSION_TTL_SECONDS,
  });
  return res;
}

/* DELETE：安全退出登录，清除 HttpOnly 会话 Cookie */
export async function DELETE(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  const res = NextResponse.json({ success: true });
  res.cookies.set(ADMIN_COOKIE_NAME, '', {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict',
    path: '/',
    maxAge: 0,
  });
  return res;
}
