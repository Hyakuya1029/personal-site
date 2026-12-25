'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useApiData } from '@/hooks/useApiData';

interface DailyGifData {
  date: string;
  total: number;
  file: string | null;
  caption?: string;
  src: string | null;
}

export default function DailyMoodBadge() {
  const { data, loading, error, reload } = useApiData<DailyGifData>('/api/daily-gif');
  const [open, setOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [mediaFailed, setMediaFailed] = useState(false);
  const [coords, setCoords] = useState<{ top: number; left: number; arrowLeft: number }>({
    top: 0,
    left: 0,
    arrowLeft: 128,
  });

  const btnRef = useRef<HTMLButtonElement | null>(null);
  const popRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  const hasMedia = Boolean(data?.src) && !mediaFailed && !error;
  const isVideo = Boolean(data?.file && /\.(mp4|webm)$/i.test(data.file));

  // 计算基于视口的精确坐标，并通过 Portal 直接渲染到 document.body（z-[95]），彻底杜绝被卡片内任何文字或层叠上下文遮挡
  const updatePosition = useCallback(() => {
    const btn = btnRef.current;
    if (!btn) return;
    const rect = btn.getBoundingClientRect();
    const cardW = 256; // w-64
    const vw = window.innerWidth;
    const idealLeft = rect.left + rect.width / 2 - cardW / 2;
    const clampedLeft = Math.max(12, Math.min(vw - cardW - 12, idealLeft));
    const arrowLeft = Math.max(24, Math.min(cardW - 24, rect.left + rect.width / 2 - clampedLeft));

    setCoords({
      top: rect.bottom + 10,
      left: clampedLeft,
      arrowLeft,
    });
  }, []);

  useEffect(() => {
    if (!open) return;
    updatePosition();

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node;
      if (btnRef.current?.contains(target) || popRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };

    window.addEventListener('scroll', updatePosition, { passive: true });
    window.addEventListener('resize', updatePosition);
    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      window.removeEventListener('scroll', updatePosition);
      window.removeEventListener('resize', updatePosition);
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [open, updatePosition]);

  if (!loading && !error && data && !data.src) {
    return null;
  }

  return (
    <>
      <button
        ref={btnRef}
        type="button"
        onClick={() => {
          if (!open) updatePosition();
          setOpen((v) => !v);
        }}
        aria-expanded={open}
        className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium transition-all ${
          open
            ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300 border border-emerald-400/50 shadow-sm'
            : 'glass-subtle text-slate-600 dark:text-slate-300 hover:text-emerald-600 dark:hover:text-emerald-300 hover:border-emerald-400/45'
        }`}
      >
        <span className="text-xs leading-none">💭</span>
        <span>今日状态</span>
      </button>

      {mounted &&
        open &&
        createPortal(
          <div
            ref={popRef}
            style={{ top: `${coords.top}px`, left: `${coords.left}px` }}
            className="fixed z-[95] w-64"
          >
            <div className="relative p-3 rounded-3xl glass-card shadow-2xl origin-top animate-[meme-pop_0.22s_cubic-bezier(0.34,1.56,0.64,1)]">
              {/* 指向触发胶囊的尖角 */}
              <div
                style={{ left: `${coords.arrowLeft}px` }}
                className="absolute -top-1.5 -translate-x-1/2 w-3 h-3 rotate-45 bg-white/90 dark:bg-slate-900/90 border-l border-t border-white/90 dark:border-white/15"
              />

              <div className="relative flex items-center justify-between text-[11px] text-slate-400 mb-2 px-1">
                <span className="font-semibold text-slate-700 dark:text-slate-200">
                  今日精神状态
                </span>
                <div className="flex items-center gap-2">
                  {data?.date && <span className="font-mono">{data.date.slice(5)}</span>}
                  <button
                    type="button"
                    onClick={() => setOpen(false)}
                    aria-label="关闭"
                    className="text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
                  >
                    ✕
                  </button>
                </div>
              </div>

              <div className="rounded-2xl overflow-hidden bg-slate-100/80 dark:bg-slate-800/80 border border-slate-200/60 dark:border-white/[0.08] flex items-center justify-center min-h-[140px]">
                {loading ? (
                  <div className="w-5 h-5 border-2 border-emerald-500 border-t-transparent rounded-full animate-spin" />
                ) : !hasMedia ? (
                  <button
                    type="button"
                    onClick={() => {
                      setMediaFailed(false);
                      reload();
                    }}
                    className="py-8 px-4 text-xs text-slate-400 hover:text-emerald-500 transition-colors"
                  >
                    加载失败，点此重试
                  </button>
                ) : isVideo ? (
                  <video
                    className="w-full h-auto max-h-60 object-contain"
                    src={data!.src!}
                    autoPlay
                    muted
                    loop
                    playsInline
                    onError={() => setMediaFailed(true)}
                  />
                ) : (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    className="w-full h-auto max-h-60 object-contain"
                    src={data!.src!}
                    alt={data?.caption ?? '今日精神状态'}
                    onError={() => setMediaFailed(true)}
                  />
                )}
              </div>

              {data?.caption && (
                <p className="mt-2 px-1 text-center text-xs text-slate-500 dark:text-slate-400">
                  {data.caption}
                </p>
              )}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
