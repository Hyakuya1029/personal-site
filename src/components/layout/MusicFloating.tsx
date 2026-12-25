'use client';

import { useMusic } from './MusicProvider';

export default function MusicFloating() {
  const { song, active, playing, muted, toggle, prev, next, toggleMute, songs, stop } = useMusic();

  if (!song || !active) return null;

  return (
    <div className="fixed bottom-5 left-4 sm:bottom-6 sm:left-6 z-40 flex items-center gap-1.5 sm:gap-2.5 bg-white/90 dark:bg-gray-800/90 backdrop-blur-md rounded-full shadow-xl border border-gray-200/80 dark:border-gray-700/80 px-3 sm:px-4 py-2 ring-1 ring-orange-400/30 animate-[page-in_0.25s_ease-out]">
      <button
        onClick={prev}
        disabled={songs.length < 2}
        aria-label="上一首"
        className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center hover:scale-110 transition disabled:opacity-30"
      >
        <svg className="w-3 h-3 text-gray-600 dark:text-gray-300" fill="currentColor" viewBox="0 0 24 24">
          <path d="M6 6h2v12H6V6zm3.5 6l8.5 6V6z" />
        </svg>
      </button>

      <button
        onClick={toggle}
        aria-label={playing ? '暂停音乐' : '播放音乐'}
        className="w-8 h-8 rounded-full bg-orange-200 dark:bg-orange-800/90 flex items-center justify-center hover:scale-110 transition shrink-0"
      >
        {playing ? (
          <svg className="w-4 h-4 text-orange-600 dark:text-orange-200" fill="currentColor" viewBox="0 0 24 24">
            <path d="M6 4h4v16H6V4zm8 0h4v16h-4V4z" />
          </svg>
        ) : (
          <svg className="w-4 h-4 text-orange-600 dark:text-orange-200 ml-0.5" fill="currentColor" viewBox="0 0 24 24">
            <path d="M8 5v14l11-7z" />
          </svg>
        )}
      </button>

      <button
        onClick={next}
        disabled={songs.length < 2}
        aria-label="下一首"
        className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center hover:scale-110 transition disabled:opacity-30"
      >
        <svg className="w-3 h-3 text-gray-600 dark:text-gray-300" fill="currentColor" viewBox="0 0 24 24">
          <path d="M6 18l8.5-6L6 6v12zM16 6h2v12h-2V6z" />
        </svg>
      </button>

      <button
        onClick={toggleMute}
        aria-label={muted ? '取消静音' : '静音'}
        className="w-6 h-6 rounded-full bg-gray-100 dark:bg-gray-700 flex items-center justify-center hover:scale-110 transition text-gray-500 dark:text-gray-300"
      >
        {muted ? (
          <svg className="w-3.5 h-3.5 text-rose-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
            <path strokeLinecap="round" strokeLinejoin="round" d="M17 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2" />
          </svg>
        ) : (
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M15.536 8.464a5 5 0 010 7.072M5.586 15H4a1 1 0 01-1-1v-4a1 1 0 011-1h1.586l4.707-4.707C10.923 3.663 12 4.109 12 5v14c0 .891-1.077 1.337-1.707.707L5.586 15z" />
          </svg>
        )}
      </button>

      <div className="overflow-hidden max-w-[100px] sm:max-w-[130px]">
        <p className="text-xs text-gray-700 dark:text-gray-300 whitespace-nowrap animate-marquee inline-flex gap-x-6">
          <span>{song.title}{song.artist ? ` · ${song.artist}` : ''}</span>
          <span>{song.title}{song.artist ? ` · ${song.artist}` : ''}</span>
          <span>{song.title}{song.artist ? ` · ${song.artist}` : ''}</span>
        </p>
      </div>

      <button
        onClick={stop}
        aria-label="关闭播放器"
        title="关闭播放器"
        className="w-6 h-6 rounded-full hover:bg-gray-100 dark:hover:bg-gray-700 flex items-center justify-center transition text-gray-400 hover:text-gray-600 dark:hover:text-gray-200"
      >
        <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </button>
    </div>
  );
}
