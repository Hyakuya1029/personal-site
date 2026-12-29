import { createHash, createHmac, randomBytes, timingSafeEqual } from 'crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';

/*
 * 隐藏式管理控制台鉴权层。
 *
 * 双重防线：
 *   1. 路径隐藏：后台入口由服务端环境变量 ADMIN_PATH_SLUG 决定，不进前端构建产物；
 *      任何非匹配路径在服务端直接触发 Next.js 原生 notFound()，与普通不存在路由无异。
 *   2. 强签名会话：登录后签发 HttpOnly + SameSite=Strict + Secure 的 HMAC-SHA256 令牌，
 *      签名密钥同时绑定 ADMIN_SESSION_SECRET 与管理员密码摘要——一旦修改密码或密钥，所有旧会话立即失效。
 */

export const ADMIN_COOKIE_NAME = 'hyakuya_admin_session';
export const SESSION_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 天

function sha256Buf(input: string): Buffer {
  return createHash('sha256').update(input, 'utf8').digest();
}

function getAdminPassword(): string {
  return process.env.ADMIN_PASSWORD || process.env.OWNER_PASSWORD || '';
}

function getSigningKey(): Buffer | null {
  const secret = (process.env.ADMIN_SESSION_SECRET ?? '').trim();
  const password = getAdminPassword();
  if (secret.length < 16 || !password) return null;
  return sha256Buf(`${secret}::${password}`);
}

/** 校验动态路由参数是否命中隐藏后台入口（定长哈希比较，防止时序侧信道探测） */
export function isMatchingAdminSlug(candidate: string): boolean {
  const expected = (process.env.ADMIN_PATH_SLUG ?? '').trim();
  if (expected.length < 6 || !candidate) return false;
  return timingSafeEqual(sha256Buf(candidate), sha256Buf(expected));
}

/** 服务端是否已完成管理台必需环境变量配置 */
export function getAdminEnvStatus() {
  const hasSlug = (process.env.ADMIN_PATH_SLUG ?? '').trim().length >= 6;
  const hasPassword = Boolean(getAdminPassword());
  const hasSecret = (process.env.ADMIN_SESSION_SECRET ?? '').trim().length >= 16;
  const hasGithub = Boolean((process.env.GITHUB_TOKEN ?? '').trim());
  return {
    ready: hasSlug && hasPassword && hasSecret,
    hasSlug,
    hasPassword,
    hasSecret,
    hasGithub,
  };
}

/** 定长校验管理员登录密码（默认自动复用 OWNER_PASSWORD，也可单独配置 ADMIN_PASSWORD） */
export function verifyAdminPassword(input: string): boolean {
  const expected = getAdminPassword();
  if (!expected || !input) return false;
  return timingSafeEqual(sha256Buf(input), sha256Buf(expected));
}

/** 签发 HMAC-SHA256 会话令牌 */
export function createAdminSessionToken(): string | null {
  const key = getSigningKey();
  if (!key) return null;
  const now = Date.now();
  const exp = now + SESSION_TTL_SECONDS * 1000;
  const nonce = randomBytes(16).toString('hex');
  const payload = `${now}.${exp}.${nonce}`;
  const sig = createHmac('sha256', key).update(payload, 'utf8').digest('hex');
  return `${payload}.${sig}`;
}

/** 校验会话令牌有效性 */
function verifyAdminSessionToken(token: string | undefined | null): boolean {
  if (!token) return false;
  const key = getSigningKey();
  if (!key) return false;

  const parts = token.split('.');
  if (parts.length !== 4) return false;

  const [iatStr, expStr, nonce, sigHex] = parts;
  const iat = Number(iatStr);
  const exp = Number(expStr);
  if (!Number.isFinite(iat) || !Number.isFinite(exp) || !nonce || !/^[0-9a-f]{64}$/i.test(sigHex)) {
    return false;
  }
  if (Date.now() > exp) return false;

  const payload = `${iatStr}.${expStr}.${nonce}`;
  const expectedSig = createHmac('sha256', key).update(payload, 'utf8').digest();
  const actualSig = Buffer.from(sigHex, 'hex');
  if (expectedSig.length !== actualSig.length) return false;

  return timingSafeEqual(expectedSig, actualSig);
}

/** 在 Server Component 中读取当前是否已登录管理台 */
export function isAdminAuthenticatedServer(): boolean {
  try {
    const cookieStore = cookies();
    const token = cookieStore.get(ADMIN_COOKIE_NAME)?.value;
    return verifyAdminSessionToken(token);
  } catch {
    return false;
  }
}

/** 从 Request Header 中解析指定 Cookie */
function readCookieFromRequest(request: Request, name: string): string | null {
  const header = request.headers.get('cookie');
  if (!header) return null;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    if (k === name) {
      return decodeURIComponent(part.slice(idx + 1).trim());
    }
  }
  return null;
}

/** 校验同源 Origin（防御跨站写请求） */
function isSameOriginRequest(request: Request): boolean {
  const method = request.method.toUpperCase();
  if (method === 'GET' || method === 'HEAD') return true;

  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (!origin || !host) return true;

  try {
    return new URL(origin).host.toLowerCase() === host.split(',')[0].trim().toLowerCase();
  } catch {
    return false;
  }
}

/** 判断当前 Request 是否携带合法且同源的管理员加密会话 Cookie（供公开评论/留言接口静默识别站长身份） */
export function isAdminRequest(request: Request): boolean {
  if (!isSameOriginRequest(request)) return false;
  const token = readCookieFromRequest(request, ADMIN_COOKIE_NAME);
  return verifyAdminSessionToken(token);
}

/**
 * 在 /api/admin/* 路由开头统一调用的守卫函数：
 *   const denied = requireAdminApi(request);
 *   if (denied) return denied;
 */
export function requireAdminApi(request: Request): NextResponse | null {
  if (!isSameOriginRequest(request)) {
    return NextResponse.json({ success: false, error: '非法跨站请求' }, { status: 403 });
  }
  const token = readCookieFromRequest(request, ADMIN_COOKIE_NAME);
  if (!verifyAdminSessionToken(token)) {
    return NextResponse.json({ success: false, error: '未登录或会话已过期，请重新验证密码' }, { status: 401 });
  }
  return null;
}
