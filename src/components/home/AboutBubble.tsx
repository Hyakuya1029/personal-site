'use client';

import { useEffect, useState } from 'react';
import Image from 'next/image';
import BubbleShell from './BubbleShell';
import { SITE_CONFIG } from '@/lib/site';
import { formatRelativeTime } from '@/lib/datetime';
import { useApiData } from '@/hooks/useApiData';

function getShanghaiGreeting(): string {
  try {
    const hourStr = new Intl.DateTimeFormat('en-GB', {
      timeZone: 'Asia/Shanghai',
      hour: '2-digit',
      hour12: false,
    }).format(new Date());
    const hour = Number(hourStr) % 24;
    if (hour >= 6 && hour < 11) return '上午好';
    if (hour >= 11 && hour < 14) return '中午好';
    if (hour >= 14 && hour < 18) return '下午好';
    if (hour >= 18 && hour < 24) return '晚上好';
    return '夜深了，早点休息';
  } catch {
    return '欢迎来到我的网站';
  }
}

export default function AboutBubble({ isHovered = false }: { isHovered?: boolean }) {
  const [greeting, setGreeting] = useState('');
  const { data: stats } = useApiData<{ lastActive: string | null }>('/api/stats');

  useEffect(() => {
    setGreeting(getShanghaiGreeting());
  }, []);

  const lastActive = stats?.lastActive ? formatRelativeTime(stats.lastActive) : '';

  const scrollToContent = () => {
    document.getElementById('home-below-fold')?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <BubbleShell
      onClick={scrollToContent}
      isHovered={isHovered}
      className="bg-gradient-to-br from-sky-50/85 via-white/75 to-indigo-100/80 dark:from-sky-950/55 dark:via-slate-900/70 dark:to-indigo-950/45"
    >
      <div className="relative z-10 flex md:flex-col items-center gap-4 md:gap-0 text-left md:text-center">
        <div className="w-14 h-14 rounded-full overflow-hidden border-2 border-white dark:border-slate-700 shadow-md md:mb-2 shrink-0">
          <Image
            src={SITE_CONFIG.avatarPath}
            alt={SITE_CONFIG.author}
            width={56}
            height={56}
            priority
            className="w-full h-full object-cover"
          />
        </div>
        <div>
          <h3 className="text-base font-bold text-slate-800 dark:text-slate-100 mb-0.5">
            {SITE_CONFIG.author}
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400 mb-1">
            {SITE_CONFIG.role}
          </p>
          <p className="text-xs text-slate-600 dark:text-slate-300 min-h-[1rem]">
            {greeting || '欢迎来到我的网站'}
          </p>
          {lastActive && (
            <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1.5">
              站点动态 · {lastActive}
            </p>
          )}
        </div>
      </div>
    </BubbleShell>
  );
}
