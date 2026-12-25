'use client';

import { useEffect, useState } from 'react';
import BubbleShell from './BubbleShell';

const WEEK_NAMES = ['星期日', '星期一', '星期二', '星期三', '星期四', '星期五', '星期六'];
const SHANGHAI_TZ = 'Asia/Shanghai';

interface CalendarSnap {
  year: number;
  month: number;
  day: number;
  weekday: number;
  dayOfYear: number;
  totalDays: number;
  remainingDays: number;
  percent: string;
}

function getShanghaiCalendar(now: Date = new Date()): CalendarSnap {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: SHANGHAI_TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  const year = pick('year');
  const month = pick('month');
  const day = pick('day');
  const hour = pick('hour') % 24;
  const minute = pick('minute');
  const second = pick('second');

  const startUtc = Date.UTC(year, 0, 1);
  const endUtc = Date.UTC(year + 1, 0, 1);
  const todayUtc = Date.UTC(year, month - 1, day);
  const exactUtc = Date.UTC(year, month - 1, day, hour, minute, second);

  const dayOfYear = Math.round((todayUtc - startUtc) / 86_400_000) + 1;
  const totalDays = Math.round((endUtc - startUtc) / 86_400_000);
  const remainingDays = Math.max(0, totalDays - dayOfYear);
  const percent = Math.min(100, Math.max(0, ((exactUtc - startUtc) / (endUtc - startUtc)) * 100));
  const weekday = new Date(todayUtc).getUTCDay();

  return {
    year,
    month,
    day,
    weekday,
    dayOfYear,
    totalDays,
    remainingDays,
    percent: percent.toFixed(1),
  };
}

export default function CalendarBubble({ isHovered = false }: { isHovered?: boolean }) {
  const [info, setInfo] = useState<CalendarSnap | null>(null);
  const [flipped, setFlipped] = useState(false);

  useEffect(() => {
    setInfo(getShanghaiCalendar());
  }, []);

  return (
    <BubbleShell
      onClick={() => setFlipped((v) => !v)}
      isHovered={isHovered}
      className="bg-gradient-to-br from-amber-50/85 via-white/75 to-orange-100/80 dark:from-amber-950/55 dark:via-slate-900/70 dark:to-orange-950/45"
    >
      {!info ? (
        <div className="flex flex-col items-center justify-center">
          <div className="text-xs text-slate-400">----年</div>
          <div className="text-2xl font-bold text-slate-300 dark:text-slate-600">--月--日</div>
        </div>
      ) : !flipped ? (
        <div className="relative z-10 flex flex-col items-center justify-center text-center animate-[page-in_0.2s_ease-out]">
          <div className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-0.5">
            {info.year}年
          </div>
          <div className="text-2xl sm:text-[26px] font-extrabold leading-tight text-slate-800 dark:text-slate-100">
            {info.month}月{info.day}日
          </div>
          <div className="mt-1 text-xs font-semibold text-amber-600 dark:text-amber-300">
            {WEEK_NAMES[info.weekday]}
          </div>
        </div>
      ) : (
        <div className="relative z-10 flex flex-col items-center justify-center w-full max-w-[132px] text-center animate-[page-in_0.2s_ease-out]">
          <div className="text-[10px] font-semibold text-amber-700 dark:text-amber-300 tabular-nums">
            第 {info.dayOfYear} / {info.totalDays} 天
          </div>
          <div className="text-xl font-extrabold text-slate-800 dark:text-slate-100 tabular-nums my-1">
            {info.percent}%
          </div>
          <div className="w-full h-1.5 rounded-full bg-amber-200/75 dark:bg-amber-950/80 overflow-hidden mb-1.5">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-orange-500"
              style={{ width: `${info.percent}%` }}
            />
          </div>
          <div className="text-[10px] text-slate-500 dark:text-slate-400">
            {info.remainingDays === 0 ? '今日跨年' : `今年还剩 ${info.remainingDays} 天`}
          </div>
        </div>
      )}
    </BubbleShell>
  );
}
