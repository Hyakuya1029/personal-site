/*
 * 全站统一站点元数据与域名配置。
 *
 * 后期更换一级域名时：
 *   只需在 Vercel 环境变量中设置 NEXT_PUBLIC_SITE_URL="https://你的新一级域名"（无需末尾斜杠），
 *   全站所有友链互换信息、子项目演示域名、OpenGraph metadataBase 均会自动同步切换，零代码改动。
 */

const FALLBACK_SITE_URL = 'https://hyakuya.cc.cd';

export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || FALLBACK_SITE_URL)
  .trim()
  .replace(/\/+$/, '');

function extractHost(url: string): string {
  try {
    return new URL(url).host;
  } catch {
    return 'hyakuya.cc.cd';
  }
}

export const SITE_HOST = extractHost(SITE_URL);

/** 按主域名自动拼接同根子域名（例如 fortune.hyakuya.xxx） */
export function subDomainUrl(sub: string): string {
  const cleanHost = SITE_HOST.replace(/^www\./i, '');
  return `https://${sub}.${cleanHost}/`;
}

export const SITE_CONFIG = {
  name: 'Hyakuyaの小站',
  author: 'Hyakuya',
  role: '开发者 / 创作者',
  description: '个人网站，分享自己喜欢和感兴趣的东西',
  seoDescription: '开发者 Hyakuya 的个人网站 — 记录学习、生活与技术分享',
  url: SITE_URL,
  host: SITE_HOST,
  avatarPath: '/avatar.jpg',
  avatarUrl: `${SITE_URL}/avatar.jpg`,
  githubUrl: 'https://github.com/Hyakuya1029',
  repoUrl: 'https://github.com/Hyakuya1029/personal-site',
  issuesUrl: 'https://github.com/Hyakuya1029/personal-site/issues',
  emails: ['hyakuya_site@qq.com', 'hyakuyasite@gmail.com'] as const,
} as const;
