'use client';

import { useApiData } from '@/hooks/useApiData';

interface LinkedResource {
  id: number;
  title: string;
  file_type: string;
  created_at: string;
}

export default function LinkedResources({ postId }: { postId: string }) {
  const { data } = useApiData<LinkedResource[]>(
    `/api/resources?post_id=${encodeURIComponent(postId)}`
  );

  const list = data ?? [];
  if (list.length === 0) return null;

  return (
    <section className="mt-6 p-6 glass-card rounded-3xl">
      <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-3.5 flex items-center gap-2">
        <svg className="w-5 h-5 text-sky-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
        </svg>
        本文关联附件
      </h3>
      <div className="space-y-2">
        {list.map((r) => (
          <a
            key={r.id}
            href={`/api/resources/download?id=${r.id}`}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-3 p-3.5 rounded-2xl glass-subtle hover:border-sky-400/45 transition-colors group"
          >
            <span className="text-xs font-mono text-slate-400 dark:text-slate-500 min-w-[4.5rem]">
              {new Date(r.created_at).toLocaleDateString('zh-CN')}
            </span>
            <span className="text-sm font-medium text-slate-700 dark:text-slate-200 group-hover:text-sky-600 dark:group-hover:text-sky-300 transition-colors flex-1">
              {r.title}
            </span>
            <span className="text-xs px-2.5 py-1 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-300 font-medium">
              下载
            </span>
          </a>
        ))}
      </div>
    </section>
  );
}
