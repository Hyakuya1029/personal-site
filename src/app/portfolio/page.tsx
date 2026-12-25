import type { Metadata } from 'next';
import { PROJECTS } from '@/lib/projects';
import ProjectList from './ProjectList';

export const metadata: Metadata = {
  title: '作品集',
  description: '展示我的项目作品和技术成果',
};

export default function PortfolioPage() {
  const categories = Array.from(new Set(PROJECTS.map((p) => p.category)));

  return (
    <main className="min-h-screen px-4 sm:px-8 pt-8 pb-16 max-w-6xl mx-auto">
      <header className="mb-10 text-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">
          作品集
        </h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
          展示我的项目作品和技术成果
        </p>
      </header>
      <ProjectList projects={PROJECTS} categories={categories} />
    </main>
  );
}
