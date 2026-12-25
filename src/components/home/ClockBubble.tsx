'use client';

import { useEffect, useState } from 'react';
import BubbleShell from './BubbleShell';

const TICK_ANGLES = Array.from({ length: 60 }, (_, i) => i * 6);
const SHANGHAI_TZ = 'Asia/Shanghai';

function getShanghaiHMS(now: Date = new Date()) {
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: SHANGHAI_TZ,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);
  const pick = (type: string) => Number(parts.find((p) => p.type === type)?.value ?? 0);
  return {
    h: pick('hour') % 24,
    m: pick('minute'),
    s: pick('second'),
  };
}

export default function ClockBubble({ isHovered = false }: { isHovered?: boolean }) {
  const [hms, setHms] = useState<{ h: number; m: number; s: number } | null>(null);

  useEffect(() => {
    setHms(getShanghaiHMS());
    const timer = window.setInterval(() => setHms(getShanghaiHMS()), 1000);
    return () => window.clearInterval(timer);
  }, []);

  if (!hms) {
    return (
      <BubbleShell
        isHovered={isHovered}
        className="bg-gradient-to-br from-cyan-50/85 via-white/75 to-sky-100/80 dark:from-cyan-950/55 dark:via-slate-900/70 dark:to-sky-950/45"
      >
        <span className="text-xl font-bold text-slate-400 font-mono">--:--</span>
      </BubbleShell>
    );
  }

  const { h, m, s } = hms;
  const hourAngle = (h % 12) * 30 + m * 0.5;
  const minuteAngle = m * 6 + s * 0.1;
  const secondAngle = s * 6;

  return (
    <BubbleShell
      isHovered={isHovered}
      className="bg-gradient-to-br from-cyan-50/85 via-white/75 to-sky-100/80 dark:from-cyan-950/55 dark:via-slate-900/70 dark:to-sky-950/45"
    >
      <div className="relative z-10 flex flex-col items-center">
        <svg viewBox="0 0 120 120" className="w-[88px] h-[88px] sm:w-[98px] sm:h-[98px] drop-shadow-sm">
          {TICK_ANGLES.map((angle) => {
            const isHour = angle % 30 === 0;
            return (
              <line
                key={angle}
                x1={60}
                y1={isHour ? 10 : 13}
                x2={60}
                y2={isHour ? 21 : 17}
                strokeWidth={isHour ? 2.4 : 0.8}
                strokeLinecap="round"
                transform={`rotate(${angle} 60 60)`}
                className={
                  isHour
                    ? 'stroke-cyan-600 dark:stroke-cyan-300'
                    : 'stroke-cyan-300 dark:stroke-cyan-800'
                }
              />
            );
          })}

          <line
            x1={60}
            y1={60}
            x2={60}
            y2={31}
            strokeWidth={3}
            strokeLinecap="round"
            transform={`rotate(${hourAngle} 60 60)`}
            className="stroke-slate-800 dark:stroke-cyan-200"
          />

          <line
            x1={60}
            y1={60}
            x2={60}
            y2={20}
            strokeWidth={2}
            strokeLinecap="round"
            transform={`rotate(${minuteAngle} 60 60)`}
            className="stroke-cyan-500 dark:stroke-cyan-400"
          />

          <line
            x1={60}
            y1={65}
            x2={60}
            y2={16}
            stroke="#f43f5e"
            strokeWidth={1.1}
            strokeLinecap="round"
            transform={`rotate(${secondAngle} 60 60)`}
          />

          <circle cx={60} cy={60} r={3.5} className="fill-cyan-600 dark:fill-cyan-300" />
          <circle cx={60} cy={60} r={1.4} className="fill-white dark:fill-slate-900" />
        </svg>
        <p className="text-[10px] font-mono text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums tracking-wider">
          {String(h).padStart(2, '0')}:{String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
        </p>
      </div>
    </BubbleShell>
  );
}
