import { createHash, timingSafeEqual } from 'crypto';

/*
 * 站长标识的判定。
 *
 * 判定依据是「提交时是否提供了正确的站长密码」。
 * 密码只存在于服务端环境变量里，不进代码库、不下发到浏览器。
 *
 * 安全加固：
 *   若请求中显式携带了非空的 owner_password 但校验不通过，直接由接口返回 403 拒绝入库，
 *   并对失败尝试单独限流——既防止站长本人手滑输错密码把内容当普通访客发出去，也防止密码在线爆破。
 */

const OWNER_EMAIL = (process.env.OWNER_EMAIL ?? '').trim().toLowerCase();
const OWNER_PASSWORD = process.env.OWNER_PASSWORD ?? '';

if (!OWNER_EMAIL || !OWNER_PASSWORD) {
  console.warn(
    '[owner] 站长标识未启用：请在环境变量中同时设置 OWNER_EMAIL 与 OWNER_PASSWORD' +
      `（当前 OWNER_EMAIL ${OWNER_EMAIL ? '已设置' : '缺失'}，OWNER_PASSWORD ${OWNER_PASSWORD ? '已设置' : '缺失'}）`
  );
}

function sha256(value: string): Buffer {
  return createHash('sha256').update(value, 'utf8').digest();
}

/** 定长比较：两侧先各自哈希成 32 字节，避免长度差异造成的信息泄漏 */
export function isValidOwnerPassword(password: string): boolean {
  if (!OWNER_PASSWORD || !password) return false;
  return timingSafeEqual(sha256(password), sha256(OWNER_PASSWORD));
}

/** 读取阶段：判断某条记录存的邮箱是否为站长邮箱 */
export function isOwnerEmail(email: string): boolean {
  if (!OWNER_EMAIL || !email) return false;
  return email.trim().toLowerCase() === OWNER_EMAIL;
}

export type OwnerEmailResolution =
  | { ok: true; storedEmail: string; isOwner: boolean }
  | { ok: false; error: string };

/**
 * 写入阶段：校验站长密码并决定该存哪个邮箱。
 *  - 未填站长密码        → 普通访客：若冒填站长邮箱则清空，其余原样保存
 *  - 填了站长密码且正确  → 站长本人：统一写入 OWNER_EMAIL
 *  - 填了站长密码但错误  → 直接拒绝（ok: false），由接口层计次限流并返回 403
 */
export function verifyAndResolveStoredEmail(
  submittedEmail: string,
  password: string
): OwnerEmailResolution {
  if (password) {
    if (!OWNER_EMAIL || !OWNER_PASSWORD) {
      return { ok: false, error: '服务端未配置站长标识环境变量' };
    }
    if (!isValidOwnerPassword(password)) {
      return { ok: false, error: '站长密码不正确' };
    }
    return { ok: true, storedEmail: OWNER_EMAIL, isOwner: true };
  }

  const normalized = submittedEmail.trim().toLowerCase();
  if (OWNER_EMAIL && normalized === OWNER_EMAIL) {
    return { ok: true, storedEmail: '', isOwner: false };
  }

  return { ok: true, storedEmail: submittedEmail.trim(), isOwner: false };
}
