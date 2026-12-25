import type { Metadata } from 'next';
import ResourceList from './ResourceList';

export const metadata: Metadata = {
  title: '资源下载',
  description: '可下载的文件资源，包括 PDF、代码、图片等',
};

export default function ResourcesPage() {
  return (
    <main className="min-h-screen px-4 sm:px-8 pt-8 pb-16 max-w-6xl mx-auto">
      <header className="text-center mb-10">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">
          资源下载
        </h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
          分享一些可能有用的文件资源
        </p>
      </header>

      <ResourceList />
    </main>
  );
}
