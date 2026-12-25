'use client';

import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import BubbleShell from './BubbleShell';
import { useApiData } from '@/hooks/useApiData';

interface Announcement {
  id: number;
  content: string;
  location: string;
}

export default function BulletinBubble({ isHovered = false }: { isHovered?: boolean }) {
  const { data } = useApiData<Announcement[]>('/api/announcements');
  const [modalOpen, setModalOpen] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const allItems = data ?? [];
  const cardItems = allItems.filter((a) => a.location === 'card' || a.location === 'both');
  const text = cardItems[0]?.content ?? allItems[0]?.content ?? '';

  return (
    <>
      <BubbleShell
        onClick={() => {
          if (allItems.length > 0) setModalOpen(true);
        }}
        isHovered={isHovered}
        className="bg-gradient-to-br from-rose-50/85 via-white/75 to-pink-100/80 dark:from-rose-950/55 dark:via-slate-900/70 dark:to-pink-950/45"
      >
        <div className="relative z-10 flex max-w-[126px] flex-col items-center text-center">
          <div className="flex items-center gap-1.5 mb-1">
            <span className="w-1.5 h-1.5 rounded-full bg-rose-500 animate-pulse" />
            <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">公告栏</h3>
          </div>
          {text ? (
            <p className="text-[11px] leading-relaxed text-slate-600 dark:text-slate-300 line-clamp-4">
              {text}
            </p>
          ) : (
            <p className="text-[11px] italic text-slate-400">暂无公告</p>
          )}
        </div>
      </BubbleShell>

      {mounted &&
        modalOpen &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center p-4"
            onClick={() => setModalOpen(false)}
          >
            <div className="fixed inset-0 bg-slate-950/45 backdrop-blur-sm" />
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative w-full max-w-md glass-card rounded-3xl p-6 shadow-2xl animate-[page-in_0.2s_ease-out]"
            >
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-rose-500" />
                  站点公告
                </h3>
                <button
                  type="button"
                  onClick={() => setModalOpen(false)}
                  className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center text-slate-500 hover:text-slate-800 dark:hover:text-slate-100"
                >
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>
              <div className="space-y-3 max-h-[60vh] overflow-y-auto">
                {allItems.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-2xl glass-subtle text-sm text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap"
                  >
                    {item.content}
                  </div>
                ))}
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
