'use client';

import BubbleShell from './BubbleShell';
import { useMusic } from '@/components/layout/MusicProvider';

export default function VinylBubble({ isHovered = false }: { isHovered?: boolean }) {
  const { songs, song, playing, toggle, prev, next } = useMusic();

  return (
    <BubbleShell
      isHovered={isHovered}
      className="bg-gradient-to-br from-orange-50/85 via-white/75 to-amber-100/85 dark:from-orange-950/55 dark:via-slate-900/70 dark:to-amber-950/45"
    >
      <div className="relative z-10 flex flex-col items-center text-center w-full">
        {/* 迷你旋转黑胶碟芯 + 播放开关 */}
        <div className="flex items-center gap-2 mb-1.5">
          <button
            type="button"
            data-no-drag
            onClick={prev}
            disabled={songs.length < 2}
            aria-label="上一首"
            className="w-6 h-6 rounded-full bg-orange-200/80 dark:bg-orange-900/70 flex items-center justify-center text-orange-700 dark:text-orange-200 hover:scale-110 transition disabled:opacity-30"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 6h2v12H6V6zm3.5 6l8.5 6V6z" />
            </svg>
          </button>

          {/* 黑胶唱盘按钮 */}
          <button
            type="button"
            data-no-drag
            onClick={toggle}
            disabled={songs.length === 0}
            aria-label={playing ? '暂停音乐' : '播放音乐'}
            className="relative w-16 h-16 rounded-full shadow-lg ring-2 ring-white/80 dark:ring-white/15 flex items-center justify-center overflow-hidden group"
            style={{
              background: 'radial-gradient(circle at center, #334155 0%, #0f172a 55%, #020617 100%)',
            }}
          >
            <div
              className="absolute inset-0 rounded-full vinyl-disc"
              style={{ animationPlayState: playing ? 'running' : 'paused' }}
            >
              <div
                className="absolute inset-0 opacity-30"
                style={{
                  background:
                    'conic-gradient(from 30deg, transparent 0deg, rgba(255,255,255,0.5) 30deg, transparent 65deg, transparent 180deg, rgba(255,255,255,0.4) 215deg, transparent 250deg)',
                }}
              />
              <div className="absolute inset-2 rounded-full border border-white/10" />
              <div className="absolute inset-3.5 rounded-full border border-white/10" />
            </div>

            <div className="relative z-10 w-7 h-7 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center text-white shadow-inner">
              {playing ? (
                <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
                </svg>
              ) : (
                <svg className="w-3.5 h-3.5 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
                  <path d="M8 5v14l11-7z" />
                </svg>
              )}
            </div>
          </button>

          <button
            type="button"
            data-no-drag
            onClick={next}
            disabled={songs.length < 2}
            aria-label="下一首"
            className="w-6 h-6 rounded-full bg-orange-200/80 dark:bg-orange-900/70 flex items-center justify-center text-orange-700 dark:text-orange-200 hover:scale-110 transition disabled:opacity-30"
          >
            <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
              <path d="M6 18l8.5-6L6 6v12zM16 6h2v12h-2V6z" />
            </svg>
          </button>
        </div>

        <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-200 mb-0.5">
          音乐
        </span>

        {song ? (
          <div className="w-full max-w-[122px] overflow-hidden">
            <p className="text-[10px] text-slate-500 dark:text-slate-400 whitespace-nowrap animate-marquee inline-flex gap-x-5">
              <span>{song.title}{song.artist ? ` · ${song.artist}` : ''}</span>
              <span>{song.title}{song.artist ? ` · ${song.artist}` : ''}</span>
              <span>{song.title}{song.artist ? ` · ${song.artist}` : ''}</span>
            </p>
          </div>
        ) : (
          <p className="text-[10px] text-slate-400 italic">暂无曲目</p>
        )}
      </div>
    </BubbleShell>
  );
}
