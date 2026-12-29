/*
 * 可插拔后台模块注册表。
 *
 * 设计目的：
 *   1. 日常界面零负担：高频模块（defaultEnabled: true）默认展示在左侧主栏；
 *      低频模块（defaultEnabled: false）接口全部就绪但默认收起，随时可在控制台右上角「模块开关」一键勾选唤出。
 *   2. 极易扩展：后续若新增任何管理能力，只需在此数组追加一条配置，并在 AdminConsole 中挂载对应面板即可。
 */

export type AdminModuleId =
  | 'overview'
  | 'status'
  | 'friends'
  | 'interactions'
  | 'posts'
  | 'resources'
  | 'music'
  | 'memes'
  | 'portfolio';

interface AdminModuleMeta {
  id: AdminModuleId;
  label: string;
  description: string;
  category: 'core' | 'extended';
  /** 是否默认显示在导航栏；false 表示归入「低频扩展模块」，可在界面内随时一键开启/隐藏 */
  defaultEnabled: boolean;
  /** 是否依赖 GITHUB_TOKEN 读写代码仓库 */
  requiresGithub?: boolean;
}

export const ADMIN_MODULES: readonly AdminModuleMeta[] = [
  {
    id: 'overview',
    label: '总览工作台',
    description: '待办提醒、数据概览、快捷发动态与扩展模块开关',
    category: 'core',
    defaultEnabled: true,
  },
  {
    id: 'status',
    label: '动态与公告',
    description: '发布/修改/删除首页时间线动态，管理全站横幅与气泡公告',
    category: 'core',
    defaultEnabled: true,
  },
  {
    id: 'friends',
    label: '友链审核',
    description: '一键通过或拒绝友链申请（支持邮件通知对方），编辑现有友链',
    category: 'core',
    defaultEnabled: true,
  },
  {
    id: 'interactions',
    label: '留言与评论',
    description: '集中巡检留言墙便签与博客评论，支持站长快捷回复与清理',
    category: 'core',
    defaultEnabled: true,
  },
  {
    id: 'posts',
    label: '博客文章',
    description: '在线 Markdown 分栏写作与实时预览，自动同步提交至 GitHub 仓库',
    category: 'core',
    defaultEnabled: true,
    requiresGithub: true,
  },
  // ── 以下为低频扩展模块：后端接口已全量配齐，默认折叠收纳，随时一键开启 ──
  {
    id: 'portfolio',
    label: '作品集管理',
    description: '可视化增删改作品卡片与精选状态，同步至仓库 projects.json',
    category: 'extended',
    defaultEnabled: false,
    requiresGithub: true,
  },
  {
    id: 'resources',
    label: '资源下载库',
    description: '大文件签名直传私有桶（最高 50MB）与下载条目管理',
    category: 'extended',
    defaultEnabled: false,
  },
  {
    id: 'music',
    label: '背景歌单',
    description: '直传 MP3 音频至音乐桶并管理播放列表上下架',
    category: 'extended',
    defaultEnabled: false,
  },
  {
    id: 'memes',
    label: '状态表情包',
    description: '预览、直传或清理「今日状态」随机表情包图库',
    category: 'extended',
    defaultEnabled: false,
  },
] as const;

export const DEFAULT_ENABLED_MODULE_IDS: AdminModuleId[] = ADMIN_MODULES
  .filter((m) => m.defaultEnabled)
  .map((m) => m.id);
