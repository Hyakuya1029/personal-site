import rawProjects from '@/data/projects.json';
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
  /** 设为 false 时在前台隐藏归档（无需手改代码注释，可在管理台一键切换显示/隐藏） */
  visible?: boolean;
}

function resolveDemoUrl(raw?: string): string | undefined {
  if (!raw) return undefined;
  if (raw.startsWith('sub:')) {
    const sub = raw.slice(4).trim();
    return sub ? subDomainUrl(sub) : undefined;
  }
  return raw;
}

/** 前台公开展示的作品列表（供 /portfolio 页面与全局 Ctrl+K 搜索检索） */
export const PROJECTS: Project[] = (rawProjects as Project[])
  .filter((p) => p.visible !== false)
  .map((p) => ({
    ...p,
    demoUrl: resolveDemoUrl(p.demoUrl),
  }));
