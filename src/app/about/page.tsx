import type { Metadata } from 'next';
import { SITE_CONFIG } from '@/lib/site';

const websiteTechs = [
  {
    name: 'Next.js 14',
    desc: 'App Router 全栈混合渲染架构',
    gradient: 'from-slate-700 to-slate-950 dark:from-slate-600 dark:to-slate-900',
  },
  {
    name: 'TypeScript',
    desc: '端到端严格静态类型保障',
    gradient: 'from-blue-500 to-indigo-600',
  },
  {
    name: 'Tailwind CSS',
    desc: '悬浮磨砂琉璃与 Bento 空间视觉',
    gradient: 'from-sky-400 to-cyan-600',
  },
  {
    name: 'Supabase',
    desc: 'RLS 隔离数据库与受控存储桶',
    gradient: 'from-emerald-400 to-teal-600',
  },
];

function TechIcon({ name }: { name: string }) {
  if (name.startsWith('Next.js')) return <span className="text-sm font-extrabold">N</span>;
  if (name === 'TypeScript') return <span className="text-sm font-extrabold tracking-tight">TS</span>;
  if (name === 'Tailwind CSS') {
    return (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M12 6c-2.67 0-4.33 1.33-5 4 .67-1.33 1.78-1.83 3.33-1.5.72.16 1.24.69 1.82 1.28C13.1 10.73 14.18 12 16.5 12c2.67 0 4.33-1.33 5-4-.67 1.33-1.78 1.83-3.33 1.5-.72-.16-1.24-.69-1.82-1.28C15.4 7.27 14.32 6 12 6zM7.5 12c-2.67 0-4.33 1.33-5 4 .67-1.33 1.78-1.83 3.33-1.5.72.16 1.24.69 1.82 1.28C8.6 16.73 9.68 18 12 18c2.67 0 4.33-1.33 5-4-.67 1.33-1.78 1.83-3.33 1.5-.72-.16-1.24-.69-1.82-1.28C10.9 13.27 9.82 12 7.5 12z" />
      </svg>
    );
  }
  if (name === 'Supabase') {
    return (
      <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
        <path d="M13.9 2.5L5 14h5.5l-1.4 7.5L19 10h-5.5l.4-7.5z" />
      </svg>
    );
  }
  return <span className="text-sm font-bold">{name.charAt(0)}</span>;
}

export const metadata: Metadata = {
  title: '关于',
  description: '关于本网站的技术栈与部署架构',
};

export default function AboutPage() {
  return (
    <main className="min-h-screen px-4 sm:px-8 pt-8 pb-16 max-w-5xl mx-auto">
      <header className="text-center mb-10">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">
          关于网站
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
          *本网站通过 Agent 开发
        </p>
      </header>

      {/* 1. 部署架构 */}
      <section className="glass-card rounded-3xl p-6 md:p-8 mb-6 stagger-item">
        <h2 className="text-lg sm:text-xl font-bold mb-5 flex items-center gap-2 text-slate-800 dark:text-slate-100">
          <svg className="w-5 h-5 text-sky-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          云原生部署链路
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
          <a
            href={SITE_CONFIG.repoUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3.5 p-4 rounded-2xl glass-subtle hover:border-sky-400/45 transition-all group"
          >
            <svg className="w-8 h-8 text-slate-700 dark:text-slate-200 shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M12 0C5.37 0 0 5.37 0 12c0 5.31 3.435 9.795 8.205 11.385.6.105.825-.255.825-.57 0-.285-.015-1.23-.015-2.235-3.015.555-3.795-.735-4.035-1.41-.135-.345-.72-1.41-1.23-1.695-.42-.225-1.02-.78-.015-.795.945-.015 1.62.87 1.845 1.23 1.08 1.815 2.805 1.305 3.495.99.105-.78.42-1.305.765-1.605-2.67-.3-5.46-1.335-5.46-5.925 0-1.305.465-2.385 1.23-3.225-.12-.3-.54-1.53.12-3.18 0 0 1.005-.315 3.3 1.23.96-.27 1.98-.405 3-.405s2.04.135 3 .405c2.295-1.56 3.3-1.23 3.3-1.23.66 1.65.24 2.88.12 3.18.765.84 1.23 1.905 1.23 3.225 0 4.605-2.805 5.625-5.475 5.925.435.375.81 1.095.81 2.22 0 1.605-.015 2.895-.015 3.3 0 .315.225.69.825.57A12.02 12.02 0 0024 12c0-6.63-5.37-12-12-12z" />
            </svg>
            <div>
              <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm group-hover:text-sky-600 dark:group-hover:text-sky-300 transition-colors">
                GitHub
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">版本托管与触发</div>
            </div>
          </a>

          <a
            href="https://vercel.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3.5 p-4 rounded-2xl glass-subtle hover:border-sky-400/45 transition-all group"
          >
            <svg className="w-7 h-7 text-slate-700 dark:text-slate-200 shrink-0" viewBox="0 0 24 24" fill="currentColor">
              <path d="M24 22.525H0l12-21.05 12 21.05z" />
            </svg>
            <div>
              <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm group-hover:text-sky-600 dark:group-hover:text-sky-300 transition-colors">
                Vercel
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">边缘构建与无服务函数</div>
            </div>
          </a>

          <a
            href="https://www.cloudflare.com"
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3.5 p-4 rounded-2xl glass-subtle hover:border-sky-400/45 transition-all group"
          >
            <svg className="w-8 h-8 text-orange-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.6}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 15a4.5 4.5 0 004.5 4.5H18a3.75 3.75 0 001.332-7.257 3 3 0 00-3.758-3.848 5.25 5.25 0 00-10.233 2.33A4.502 4.502 0 002.25 15z" />
            </svg>
            <div>
              <div className="font-semibold text-slate-800 dark:text-slate-100 text-sm group-hover:text-sky-600 dark:group-hover:text-sky-300 transition-colors">
                Cloudflare
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">DNS 代理与安全加速</div>
            </div>
          </a>
        </div>
      </section>

      {/* 2. 核心技术栈 */}
      <section className="glass-card rounded-3xl p-6 md:p-8 stagger-item" style={{ animationDelay: '0.08s' }}>
        <h2 className="text-lg sm:text-xl font-bold mb-5 flex items-center gap-2 text-slate-800 dark:text-slate-100">
          <svg className="w-5 h-5 text-sky-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 20l4-16m4 4l4 4-4 4M6 16l-4-4 4-4" />
          </svg>
          技术栈选型
        </h2>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-3.5 mb-5">
          {websiteTechs.map((tech) => (
            <div
              key={tech.name}
              className="rounded-2xl glass-subtle p-4 text-center hover:border-sky-400/45 transition-all group"
            >
              <div
                className={`w-10 h-10 mx-auto mb-2.5 rounded-xl bg-gradient-to-br ${tech.gradient} flex items-center justify-center text-white shadow-md group-hover:scale-105 transition-transform`}
              >
                <TechIcon name={tech.name} />
              </div>
              <h3 className="font-bold text-slate-800 dark:text-slate-100 text-sm mb-1">{tech.name}</h3>
              <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{tech.desc}</p>
            </div>
          ))}
        </div>

        <p className="text-xs text-slate-400 dark:text-slate-500 leading-relaxed">
          配套能力涵盖 Markdown 静态构建渲染（remark-gfm / rehype-highlight）、Nodemailer 实时邮件提醒、私有存储桶临时签名直连下载及边缘零隐私泄露属地识别。
        </p>
      </section>
    </main>
  );
}
