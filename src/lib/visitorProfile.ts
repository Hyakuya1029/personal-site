/*
 * 访客互动昵称与邮箱本地记忆（仅保存在访客自己的浏览器 localStorage 中）。
 * 在博客评论区或留言墙填写过一次后，下次自动回填，免去重复输入。
 */

const STORAGE_KEY = 'hyakuya_visitor_profile';

export interface VisitorProfile {
  name: string;
  email: string;
}

export function loadVisitorProfile(): VisitorProfile {
  if (typeof window === 'undefined') return { name: '', email: '' };
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { name: '', email: '' };
    const parsed = JSON.parse(raw);
    return {
      name: typeof parsed?.name === 'string' ? parsed.name : '',
      email: typeof parsed?.email === 'string' ? parsed.email : '',
    };
  } catch {
    return { name: '', email: '' };
  }
}

export function saveVisitorProfile(profile: VisitorProfile): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        name: profile.name.trim(),
        email: profile.email.trim(),
      })
    );
  } catch {
    // 无痕模式或禁用存储时静默忽略
  }
}
