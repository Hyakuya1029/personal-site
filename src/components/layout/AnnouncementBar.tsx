'use client';

import { useState } from 'react';
import { useApiData } from '@/hooks/useApiData';

interface Announcement {
  id: number;
  content: string;
  location: string;
}

export default function AnnouncementBar() {
  const { data } = useApiData<Announcement[]>('/api/announcements');
  const [dismissed, setDismissed] = useState(false);

  const announcements = (data ?? []).filter(
    (a) => a.location === 'banner' || a.location === 'both'
  );

  if (dismissed || announcements.length === 0) return null;

  return (
    <div className="px-4 sm:px-8 mt-2">
      <div className="max-w-6xl mx-auto rounded-2xl px-4 py-2 bg-sky-500/[0.08] dark:bg-sky-400/[0.09] backdrop-blur-md border border-sky-400/20 dark:border-sky-400/15 flex items-center justify-between gap-3 text-xs sm:text-sm text-sky-800 dark:text-sky-200">
        <div className="flex items-center gap-2.5 min-w-0 flex-1">
          <span className="relative flex h-2 w-2 shrink-0">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-sky-400 opacity-75" />
            <span className="relative inline-flex rounded-full h-2 w-2 bg-sky-500" />
          </span>
          <div className="truncate">
            {announcements.map((a) => a.content).join(' · ')}
          </div>
        </div>
        <button
          type="button"
          onClick={() => setDismissed(true)}
          aria-label="关闭公告提示"
          className="p-1 rounded-full text-sky-600/70 dark:text-sky-300/70 hover:bg-sky-500/10 transition-colors shrink-0"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
    </div>
  );
}
