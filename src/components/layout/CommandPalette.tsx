'use client';

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { useRouter } from 'next/navigation';
import { PROJECTS } from '@/lib/projects';
import { useTheme } from './ThemeProvider';
import { useMusic } from './MusicProvider';

export interface SearchablePost {
  id: string;
  title: string;
  excerpt: string;
  publishedAt: string;
  tags: string[];
}

interface SearchableResource {
  id: number;
  title: string;
  description: string;
  file_type: string;
  tags: string[] | string | null;
}

interface CommandItem {
  id: string;
  group: '导航与快捷操作' | '博客文章' | '项目作品' | '资源下载';
  title: string;
  subtitle?: string;
  badge?: string;
  keywords: string;
  onSelect: () => void;
}

interface CommandPaletteContextValue {
  openPalette: () => void;
}

const CommandPaletteContext = createContext<CommandPaletteContextValue>({
  openPalette: () => {},
});

export function useCommandPalette() {
  return useContext(CommandPaletteContext);
}

export default function CommandPaletteProvider({
  posts,
  children,
}: {
  posts: SearchablePost[];
  children: ReactNode;
}) {
  const router = useRouter();
  const { theme, toggle: toggleTheme } = useTheme();
  const { playing, songs, song, toggle: toggleMusic, next: nextSong } = useMusic();

  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const [resources, setResources] = useState<SearchableResource[] | null>(null);

  const inputRef = useRef<HTMLInputElement | null>(null);

  const openPalette = useCallback(() => {
    setOpen(true);
    setQuery('');
    setActiveIndex(0);
  }, []);

  const closePalette = useCallback(() => {
    setOpen(false);
  }, []);

  // 首次唤起面板时懒加载资源列表，避免首屏多发无谓请求
  useEffect(() => {
    if (!open || resources !== null) return;
    fetch('/api/resources')
      .then((r) => r.json())
      .then((json) => {
        if (json?.success && Array.isArray(json.data)) {
          setResources(json.data);
        } else {
          setResources([]);
        }
      })
      .catch(() => setResources([]));
  }, [open, resources]);

  // 全局快捷键 Ctrl+K / Cmd+K
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setOpen((prev) => {
          if (!prev) {
            setQuery('');
            setActiveIndex(0);
          }
          return !prev;
        });
      } else if (e.key === 'Escape' && open) {
        e.preventDefault();
        closePalette();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, closePalette]);

  useEffect(() => {
    if (open) {
      const id = requestAnimationFrame(() => inputRef.current?.focus());
      return () => cancelAnimationFrame(id);
    }
  }, [open]);

  const go = useCallback(
    (href: string) => {
      closePalette();
      router.push(href);
    },
    [closePalette, router]
  );

  const allItems = useMemo<CommandItem[]>(() => {
    const items: CommandItem[] = [];

    // 1. 博客文章
    for (const p of posts) {
      items.push({
        id: `post-${p.id}`,
        group: '博客文章',
        title: p.title,
        subtitle: p.excerpt,
        badge: p.publishedAt,
        keywords: `${p.title} ${p.excerpt} ${(p.tags ?? []).join(' ')} blog 博客 文章`,
        onSelect: () => go(`/blog/${p.id}`),
      });
    }

    // 2. 项目作品
    for (const proj of PROJECTS) {
      items.push({
        id: `proj-${proj.id}`,
        group: '项目作品',
        title: proj.title,
        subtitle: proj.description,
        badge: proj.category,
        keywords: `${proj.title} ${proj.description} ${proj.tags.join(' ')} 作品 项目 portfolio`,
        onSelect: () => go('/portfolio'),
      });
    }

    // 3. 资源下载
    for (const r of resources ?? []) {
      const tagText = Array.isArray(r.tags) ? r.tags.join(' ') : String(r.tags ?? '');
      items.push({
        id: `res-${r.id}`,
        group: '资源下载',
        title: r.title,
        subtitle: r.description || '点击直接下载该资源文件',
        badge: r.file_type?.toUpperCase() || 'FILE',
        keywords: `${r.title} ${r.description} ${tagText} ${r.file_type} 资源 下载 resource`,
        onSelect: () => {
          closePalette();
          window.open(`/api/resources/download?id=${r.id}`, '_blank', 'noopener,noreferrer');
        },
      });
    }

    // 4. 导航与快捷操作
    const navRoutes = [
      { title: '前往首页', sub: '泡泡卡片与最近动态', href: '/', kw: 'home 首页 主页' },
      { title: '浏览博客文章', sub: '全部技术分享与生活记录', href: '/blog', kw: 'blog 博客 文章' },
      { title: '打开资源下载', sub: '共享文档、代码与工具包', href: '/resources', kw: 'resources 资源 下载' },
      { title: '贴一张留言便签', sub: '前往彩色便签留言墙', href: '/messages', kw: 'messages 留言 便签' },
      { title: '查看作品集', sub: '个人项目与演示', href: '/portfolio', kw: 'portfolio 作品 项目' },
      { title: '友情链接与申请', sub: '发现好友站点或自助申请友链', href: '/friends', kw: 'friends 友链 朋友' },
      { title: '关于本站', sub: '部署架构与技术栈介绍', href: '/about', kw: 'about 关于 架构' },
    ];
    for (const n of navRoutes) {
      items.push({
        id: `nav-${n.href}`,
        group: '导航与快捷操作',
        title: n.title,
        subtitle: n.sub,
        keywords: `${n.title} ${n.sub} ${n.kw}`,
        onSelect: () => go(n.href),
      });
    }

    items.push({
      id: 'act-theme',
      group: '导航与快捷操作',
      title: theme === 'dark' ? '切换为浅色模式' : '切换为深色模式',
      subtitle: '立即切换全站日夜主题配色',
      badge: '主题',
      keywords: 'theme dark light 深色 浅色 暗黑 夜间 主题 切换',
      onSelect: () => {
        toggleTheme();
        closePalette();
      },
    });

    if (songs.length > 0) {
      items.push({
        id: 'act-music-toggle',
        group: '导航与快捷操作',
        title: playing ? '暂停背景音乐' : '播放背景音乐',
        subtitle: song ? `当前曲目：${song.title}` : '开启全局背景音乐',
        badge: '音乐',
        keywords: `music play pause 音乐 播放 暂停 bgm ${song?.title ?? ''}`,
        onSelect: () => {
          toggleMusic();
          closePalette();
        },
      });

      if (songs.length > 1) {
        items.push({
          id: 'act-music-next',
          group: '导航与快捷操作',
          title: '切换到下一首音乐',
          subtitle: '跳至歌单下一曲',
          badge: '切歌',
          keywords: 'music next 下一首 切歌 音乐',
          onSelect: () => {
            nextSong();
            closePalette();
          },
        });
      }
    }

    return items;
  }, [posts, resources, theme, songs, song, playing, go, closePalette, toggleTheme, toggleMusic, nextSong]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return allItems;
    const terms = q.split(/\s+/);
    return allItems.filter((item) => {
      const hay = `${item.title} ${item.subtitle ?? ''} ${item.keywords}`.toLowerCase();
      return terms.every((t) => hay.includes(t));
    });
  }, [allItems, query]);

  useEffect(() => {
    setActiveIndex(0);
  }, [query]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (filtered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % filtered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + filtered.length) % filtered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      filtered[activeIndex]?.onSelect();
    }
  };

  // 按分组聚合渲染，同时维护全局扁平下标用于键盘高亮
  const grouped = useMemo(() => {
    const order: Array<CommandItem['group']> = [
      '博客文章',
      '项目作品',
      '资源下载',
      '导航与快捷操作',
    ];
    const result: Array<{ group: CommandItem['group']; entries: Array<{ item: CommandItem; flatIdx: number }> }> = [];
    let cursor = 0;
    for (const g of order) {
      const matching = filtered.filter((i) => i.group === g);
      if (matching.length > 0) {
        result.push({
          group: g,
          entries: matching.map((item) => ({ item, flatIdx: cursor++ })),
        });
      }
    }
    return result;
  }, [filtered]);

  // 注意 flatIdx 必须和 filtered 的顺序一致，直接从 grouped 展平用于键盘跳转
  const flatOrdered = useMemo(
    () => grouped.flatMap((g) => g.entries.map((e) => e.item)),
    [grouped]
  );

  const handleOrderedKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (flatOrdered.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % flatOrdered.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setActiveIndex((prev) => (prev - 1 + flatOrdered.length) % flatOrdered.length);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      flatOrdered[activeIndex]?.onSelect();
    }
  };

  // 忽略未使用的旧 handler 引用提示
  void handleInputKeyDown;

  return (
    <CommandPaletteContext.Provider value={{ openPalette }}>
      {children}

      {open && (
        <div
          className="fixed inset-0 z-[90] flex items-start justify-center pt-[12vh] px-4"
          onClick={closePalette}
        >
          <div className="fixed inset-0 bg-gray-900/40 dark:bg-black/60 backdrop-blur-sm" />

          <div
            onClick={(e) => e.stopPropagation()}
            className="relative w-full max-w-xl bg-white/95 dark:bg-gray-900/95 backdrop-blur-xl rounded-2xl shadow-2xl border border-gray-200/80 dark:border-gray-700/80 overflow-hidden animate-[page-in_0.18s_ease-out]"
          >
            {/* 搜索输入栏 */}
            <div className="flex items-center gap-3 px-4 py-3.5 border-b border-gray-100 dark:border-gray-800">
              <svg className="w-5 h-5 text-sky-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
              </svg>
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                onKeyDown={handleOrderedKeyDown}
                placeholder="搜索文章、资源、作品，或输入指令（如：深色、音乐）…"
                className="flex-1 bg-transparent text-sm text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none"
              />
              <kbd className="hidden sm:inline-block px-2 py-0.5 text-[11px] font-mono text-gray-400 dark:text-gray-500 bg-gray-100 dark:bg-gray-800 rounded border border-gray-200 dark:border-gray-700">
                ESC
              </kbd>
            </div>

            {/* 结果列表 */}
            <div className="max-h-[58vh] overflow-y-auto p-2 space-y-3">
              {grouped.length === 0 ? (
                <div className="py-12 text-center text-sm text-gray-400 dark:text-gray-500">
                  没有找到与「{query}」相关的内容
                </div>
              ) : (
                grouped.map(({ group, entries }) => (
                  <div key={group}>
                    <div className="px-3 py-1 text-[11px] font-semibold tracking-wider text-gray-400 dark:text-gray-500">
                      {group}
                    </div>
                    <div className="space-y-0.5">
                      {entries.map(({ item, flatIdx }) => {
                        const isSelected = flatIdx === activeIndex;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onMouseEnter={() => setActiveIndex(flatIdx)}
                            onClick={item.onSelect}
                            className={`w-full text-left flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl transition-colors ${
                              isSelected
                                ? 'bg-sky-50 dark:bg-sky-900/35 text-sky-700 dark:text-sky-300'
                                : 'text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-800/70'
                            }`}
                          >
                            <div className="min-w-0 flex-1">
                              <div className="text-sm font-medium truncate">{item.title}</div>
                              {item.subtitle && (
                                <div className="text-xs text-gray-400 dark:text-gray-500 truncate mt-0.5">
                                  {item.subtitle}
                                </div>
                              )}
                            </div>
                            {item.badge && (
                              <span className="shrink-0 text-[11px] px-2 py-0.5 rounded-md bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400">
                                {item.badge}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* 底部提示栏 */}
            <div className="px-4 py-2 bg-gray-50/80 dark:bg-gray-800/60 border-t border-gray-100 dark:border-gray-800 flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500">
              <div className="flex items-center gap-3">
                <span>↑↓ 选择</span>
                <span>↵ 打开</span>
                <span>ESC 关闭</span>
              </div>
              <span>Ctrl + K 随时唤起</span>
            </div>
          </div>
        </div>
      )}
    </CommandPaletteContext.Provider>
  );
}
