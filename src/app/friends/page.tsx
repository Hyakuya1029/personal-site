import type { Metadata } from 'next';
import FriendsContent from './FriendsContent';

export const metadata: Metadata = {
  title: '友链',
  description: '分享其它网站和好友页面',
};

export default function FriendsPage() {
  return (
    <main className="min-h-screen px-4 sm:px-8 pt-8 pb-16 max-w-6xl mx-auto">
      <header className="mb-10 text-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">
          友情链接
        </h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
          分享其它网站和好友页面
        </p>
      </header>
      <FriendsContent />
    </main>
  );
}
