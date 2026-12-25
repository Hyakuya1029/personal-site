'use client';

import { useEffect, useState } from 'react';

interface TocHeading {
  id: string;
  text: string;
  level: 2 | 3;
}

export default function ReadingEnhancer({ articleId }: { articleId: string }) {
  const [progress, setProgress] = useState(0);
  const [headings, setHeadings] = useState<TocHeading[]>([]);
  const [activeId, setActiveId] = useState<string>('');

  // 1. 顶部极细阅读进度条
  useEffect(() => {
    const updateProgress = () => {
      const article = document.getElementById(articleId);
      if (!article) return;
      const rect = article.getBoundingClientRect();
      const viewportH = window.innerHeight;
      const totalScrollable = Math.max(1, article.offsetHeight - viewportH * 0.55);
      const scrolled = Math.max(0, -rect.top + 80);
      setProgress(Math.min(100, Math.max(0, (scrolled / totalScrollable) * 100)));
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [articleId]);

  // 2. 自动提取正文 h2 / h3 生成锚点目录并追踪当前章节
  useEffect(() => {
    const container = document.getElementById(articleId);
    if (!container) return;

    const nodes = Array.from(container.querySelectorAll('h2, h3')) as HTMLElement[];
    const list: TocHeading[] = nodes.map((el, idx) => {
      if (!el.id) {
        const slug = (el.textContent || '')
          .trim()
          .toLowerCase()
          .replace(/\s+/g, '-')
          .replace(/[^\w\u4e00-\u9fff-]/g, '');
        el.id = slug ? `${slug}-${idx + 1}` : `section-${idx + 1}`;
      }
      el.classList.add('scroll-mt-24');
      return {
        id: el.id,
        text: (el.textContent || '').trim(),
        level: el.tagName === 'H3' ? 3 : 2,
      };
    });

    setHeadings(list);
    if (list.length > 0) setActiveId(list[0].id);

    if (nodes.length === 0) return;

    const onScroll = () => {
      let current = list[0]?.id ?? '';
      for (const el of nodes) {
        if (el.getBoundingClientRect().top <= 120) {
          current = el.id;
        } else {
          break;
        }
      }
      setActiveId(current);
    };

    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [articleId]);

  const scrollToHeading = (id: string) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    setActiveId(id);
  };

  return (
    <>
      {/* 顶部极细渐变阅读进度条 */}
      <div className="fixed top-0 left-0 right-0 z-[60] h-[2.5px] bg-transparent pointer-events-none">
        <div
          className="h-full bg-gradient-to-r from-sky-400 via-indigo-500 to-purple-500 transition-[width] duration-100 ease-out"
          style={{ width: `${progress}%` }}
        />
      </div>

      {/* 桌面端宽屏右侧悬浮目录 */}
      {headings.length >= 2 && (
        <aside className="hidden xl:block w-60 shrink-0 pt-12">
          <div className="sticky top-24 p-5 rounded-3xl glass-card">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400 dark:text-slate-400 mb-3 flex items-center justify-between">
              <span>目录导航</span>
              <span className="tabular-nums text-[11px] font-mono text-sky-500">{Math.round(progress)}%</span>
            </div>
            <nav className="space-y-1 max-h-[65vh] overflow-y-auto pr-1">
              {headings.map((h) => {
                const isActive = h.id === activeId;
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => scrollToHeading(h.id)}
                    className={`block w-full text-left text-xs leading-relaxed py-1 px-2 rounded-lg transition-colors truncate ${
                      h.level === 3 ? 'pl-5' : ''
                    } ${
                      isActive
                        ? 'bg-sky-50 dark:bg-sky-900/40 text-sky-600 dark:text-sky-300 font-medium'
                        : 'text-gray-500 dark:text-gray-400 hover:text-gray-800 dark:hover:text-gray-200 hover:bg-gray-50 dark:hover:bg-gray-700/40'
                    }`}
                    title={h.text}
                  >
                    {h.text}
                  </button>
                );
              })}
            </nav>
          </div>
        </aside>
      )}
    </>
  );
}
