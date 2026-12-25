import type { Metadata } from 'next';
import MessagesContent from './MessagesContent';

export const metadata: Metadata = {
  title: '留言',
  description: '每一条留言都是一张便签，贴在墙上成为独特的风景',
};

export default function MessagesPage() {
  return (
    <main className="min-h-screen px-4 sm:px-8 pt-8 pb-16 max-w-6xl mx-auto">
      <header className="mb-10 text-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight mb-3 text-slate-900 dark:text-white">
          留言墙
        </h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
          每一条留言都是一张便签，贴在墙上成为独特的风景
        </p>
      </header>
      <MessagesContent />
    </main>
  );
}
