import { subDomainUrl } from './site';

export interface Project {
  id: number;
  title: string;
  description: string;
  image: string;
  tags: string[];
  category: string;
  githubUrl?: string;
  demoUrl?: string;
  /** 设为 true 时会展示在首页「涟漪长河」中；不填或 false 则仅在 /portfolio 作品集页展示 */
  featured?: boolean;
  /** 作品上线日期（YYYY-MM-DD），用于在首页时间长河中按真实时间排序 */
  publishedAt?: string;
}

/*
 * 作品集数据注册表。
 * 同时供 /portfolio 页面渲染、首页长河精选（featured: true）与全局 Ctrl+K 搜索面板检索。
 */
export const PROJECTS: Project[] = [
  /*{
    id: 1,
    title: '星签',
    description: '赛博算命 — 融合传统签文意象与现代交互的趣味求签小工具',
    image: '/portfolio/fortune/fortune-text-360x150.png',
    tags: ['Next.js', 'React', 'TypeScript', '工具', '娱乐'],
    category: '前端',
    githubUrl: 'https://github.com/Hyakuya1029/fortune-telling',
    demoUrl: subDomainUrl('fortune'),
    featured: false,
    publishedAt: '2026-06-01',
  },*/
];
