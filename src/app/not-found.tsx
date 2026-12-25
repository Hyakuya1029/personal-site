import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-[78vh] flex items-center justify-center px-4 py-12">
      <div className="glass-card rounded-3xl p-8 sm:p-12 max-w-md w-full text-center stagger-item">
        <div className="text-6xl sm:text-7xl font-extrabold tracking-tight bg-gradient-to-r from-sky-500 via-indigo-500 to-purple-500 bg-clip-text text-transparent mb-3">
          404
        </div>
        <h1 className="text-xl sm:text-2xl font-bold text-slate-800 dark:text-slate-100 mb-2">
          迷路到未知象限了
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mb-8 leading-relaxed">
          你访问的页面可能已被移动、归档，或者从未存在过。
        </p>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Link
            href="/"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 dark:bg-white text-white dark:text-slate-900 rounded-full text-sm font-semibold hover:opacity-90"
          >
            返回首页
          </Link>
          <Link
            href="/blog"
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 glass-subtle text-slate-700 dark:text-slate-200 rounded-full text-sm font-medium hover:border-sky-400/50"
          >
            浏览博客
          </Link>
        </div>
      </div>
    </main>
  );
}
