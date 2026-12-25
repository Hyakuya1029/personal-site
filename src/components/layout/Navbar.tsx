'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { SITE_CONFIG } from '@/lib/site';
import { useTheme } from './ThemeProvider';
import { useMusic } from './MusicProvider';
import { useCommandPalette } from './CommandPalette';

interface NavItem {
  name: string;
  href: string;
}

const navItems: NavItem[] = [
  { name: '首页', href: '/' },
  { name: '博客', href: '/blog' },
  { name: '资源', href: '/resources' },
  { name: '留言', href: '/messages' },
  { name: '作品', href: '/portfolio' },
  { name: '友链', href: '/friends' },
  { name: '关于', href: '/about' },
];

export default function Navbar() {
  const pathname = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { toggle } = useTheme();
  const { songs, playing, toggle: toggleMusic, song } = useMusic();
  const { openPalette } = useCommandPalette();
  const [spinning, setSpinning] = useState(false);

  const handleToggle = () => {
    setSpinning(true);
    toggle();
    setTimeout(() => setSpinning(false), 400);
  };

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const isActive = (href: string) => {
    if (href === '/') return pathname === '/';
    return pathname.startsWith(href);
  };

  return (
    <header className="sticky top-0 z-50 pt-3 pb-1 px-4 sm:px-8 pointer-events-none">
      <nav
        className={`pointer-events-auto max-w-6xl mx-auto rounded-full px-4 sm:px-5 py-2.5 transition-all duration-300 backdrop-blur-2xl border ${
          scrolled
            ? 'bg-white/82 dark:bg-slate-900/82 border-white/90 dark:border-white/12 shadow-[0_10px_34px_-10px_rgba(15,23,42,0.14)] dark:shadow-[0_14px_38px_-10px_rgba(0,0,0,0.65)]'
            : 'bg-white/68 dark:bg-slate-900/65 border-white/75 dark:border-white/10 shadow-[0_4px_20px_-6px_rgba(15,23,42,0.06)]'
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          {/* 左侧品牌（仅保留纯净站名，不带图标） */}
          <Link
            href="/"
            className="flex items-center px-2 py-0.5 rounded-full hover:opacity-85 transition-opacity shrink-0"
          >
            <span className="text-sm sm:text-base font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
              {SITE_CONFIG.name}
            </span>
          </Link>

          {/* 中央无边框悬浮导航：当前页呈「悬停放大浮起」态，不再用圆框包裹 */}
          <div className="hidden md:flex items-center gap-7">
            {navItems.map((item) => {
              const active = isActive(item.href);
              return (
                <Link
                  key={item.name}
                  href={item.href}
                  className={`relative py-1 text-[13.5px] transition-all duration-200 ease-out inline-block origin-center ${
                    active
                      ? 'scale-[1.18] -translate-y-[1.5px] font-extrabold text-sky-600 dark:text-sky-300 drop-shadow-[0_4px_10px_rgba(14,165,233,0.32)]'
                      : 'font-medium text-slate-500 dark:text-slate-400 hover:scale-110 hover:-translate-y-[1px] hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {item.name}
                </Link>
              );
            })}
          </div>

          {/* 右侧工具组 */}
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={openPalette}
              aria-label="全局搜索"
              title="搜索与快捷命令 (Ctrl + K)"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-full text-slate-500 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10 hover:text-sky-600 dark:hover:text-sky-300 transition-colors"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <kbd className="hidden lg:inline-block text-[10px] font-mono px-1.5 py-0.5 rounded-full bg-slate-900/[0.05] dark:bg-white/[0.07] text-slate-500 dark:text-slate-400">
                ⌘K
              </kbd>
            </button>

            {songs.length > 0 && (
              <button
                type="button"
                onClick={toggleMusic}
                aria-label={playing ? '暂停背景音乐' : '播放背景音乐'}
                title={playing ? `正在播放：${song?.title ?? '音乐'}（点击暂停）` : '播放背景音乐'}
                className={`w-8 h-8 rounded-full flex items-center justify-center transition-colors ${
                  playing
                    ? 'text-orange-500 dark:text-orange-300 bg-orange-500/12 dark:bg-orange-400/15 ring-1 ring-orange-400/30'
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-900/5 dark:hover:bg-white/10'
                }`}
              >
                {playing ? (
                  <span className="flex items-end justify-center gap-[2px] w-4 h-4 pb-0.5">
                    <span className="w-[2.5px] bg-current rounded-full animate-[music-bar_0.8s_ease-in-out_infinite]" style={{ height: '65%' }} />
                    <span className="w-[2.5px] bg-current rounded-full animate-[music-bar_0.8s_ease-in-out_0.2s_infinite]" style={{ height: '100%' }} />
                    <span className="w-[2.5px] bg-current rounded-full animate-[music-bar_0.8s_ease-in-out_0.4s_infinite]" style={{ height: '45%' }} />
                  </span>
                ) : (
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
                  </svg>
                )}
              </button>
            )}

            <button
              type="button"
              onClick={handleToggle}
              className="w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
              style={{ transform: spinning ? 'rotate(180deg)' : 'rotate(0deg)', transition: 'transform 0.4s ease' }}
              aria-label="切换主题"
              title="切换深色 / 浅色模式"
            >
              <svg className="hidden dark:block w-4 h-4 text-sky-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
              <svg className="block dark:hidden w-4 h-4 text-amber-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            </button>

            <button
              type="button"
              className="md:hidden w-8 h-8 rounded-full flex items-center justify-center hover:bg-slate-900/5 dark:hover:bg-white/10 transition-colors"
              onClick={() => setMenuOpen(!menuOpen)}
              aria-label="菜单"
            >
              <svg className="w-5 h-5 text-slate-700 dark:text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                {menuOpen ? (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                ) : (
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 7h16M4 12h16M4 17h16" />
                )}
              </svg>
            </button>
          </div>
        </div>
      </nav>

      {/* 移动端展开面板 */}
      {menuOpen && (
        <div className="pointer-events-auto md:hidden max-w-6xl mx-auto mt-2 p-2 rounded-3xl glass-card shadow-xl animate-[page-in_0.18s_ease-out]">
          <div className="grid grid-cols-2 gap-1">
            {navItems.map((item) => (
              <Link
                key={item.name}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className={`px-3.5 py-2.5 rounded-2xl text-sm transition-all ${
                  isActive(item.href)
                    ? 'font-bold text-sky-600 dark:text-sky-300 translate-x-0.5'
                    : 'font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/5'
                }`}
              >
                {item.name}
              </Link>
            ))}
          </div>
        </div>
      )}
    </header>
  );
}
