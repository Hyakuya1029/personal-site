'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { SITE_CONFIG } from '@/lib/site';
import { formatRelativeTime } from '@/lib/datetime';
import { useApiData } from '@/hooks/useApiData';
import { useToast } from '@/components/ui/ToastProvider';
import BubbleStage from './BubbleStage';
import DailyMoodBadge from './DailyMoodBadge';

interface StatusItem {
  id: number;
  content: string;
  created_at: string;
}

interface Stats {
  posts: number;
  comments: number;
  messages: number;
  friends: number;
  statuses: number;
  lastActive: string | null;
}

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
    return '你好';
  }
}

export default function HomeWorkspace() {
  const { toast } = useToast();
  const { data: statuses, loading: statusLoading, error: statusError } = useApiData<StatusItem[]>('/api/status');
  const { data: stats } = useApiData<Stats>('/api/stats');

  const [greeting, setGreeting] = useState('');
  const [contentRevealed, setContentRevealed] = useState(false);

  const bigBubbleRef = useRef<HTMLDivElement | null>(null);
  const spotlightRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    setGreeting(getShanghaiGreeting());
  }, []);

  /*
   * 为什么之前个人卡片“一下滑一瞬间就出来了、感觉不到动画”？
   *   因为之前卡片刚在屏幕最底边露头 15% 就提前把动画播完了！
   *
   * 现在的精确触发时机：
   *   只有当「下滑区大泡泡 (#home-big-bubble)」已经升到屏幕中上部（rect.top <= 视口高度 46%，
   *   此时小泡泡刚刚好被大泡泡的液桥吞并融合完毕，且你的视线正聚焦在屏幕中央！），
   *   才触发个人信息卡从左侧带弹性阻尼与皂膜流光滑入展开、右侧动态依次滑入！
   */
  useEffect(() => {
    const checkReveal = () => {
      if (window.innerWidth < 768) {
        setContentRevealed(true);
        return;
      }
      const el = bigBubbleRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;

      if (rect.top <= vh * 0.48) {
        setContentRevealed(true);
      } else if (rect.top > vh * 0.78) {
        // 往回滚到上方时重置，确保下次滑下来又能完整欣赏「气泡融合 → 名片滑出」全过程
        setContentRevealed(false);
      }
    };

    checkReveal();
    window.addEventListener('scroll', checkReveal, { passive: true });
    window.addEventListener('resize', checkReveal);
    return () => {
      window.removeEventListener('scroll', checkReveal);
      window.removeEventListener('resize', checkReveal);
    };
  }, []);

  const handleCardMouseMove = useCallback((e: React.MouseEvent<HTMLDivElement>) => {
    const spot = spotlightRef.current;
    if (!spot) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    spot.style.background = `radial-gradient(320px circle at ${x}px ${y}px, rgba(56, 189, 248, 0.15), rgba(99, 102, 241, 0.06) 45%, transparent 75%)`;
    spot.style.opacity = '1';
  }, []);

  const handleCardMouseLeave = useCallback(() => {
    if (spotlightRef.current) {
      spotlightRef.current.style.opacity = '0';
    }
  }, []);

  const summary = stats ?? {
    posts: 0,
    comments: 0,
    messages: 0,
    friends: 0,
    statuses: 0,
    lastActive: null,
  };
  const lastActiveText = summary.lastActive ? formatRelativeTime(summary.lastActive) : '';
  const statusList = statuses ?? [];

  const copyEmail = async (mail: string) => {
    try {
      await navigator.clipboard.writeText(mail);
      toast(`已复制：${mail}`, 'success');
    } catch {
      toast('复制失败，请手动复制', 'error');
    }
  };

  return (
    <main>
      {/* ════════════════════════════════════════════
          第一屏：5 颗小泡泡 + 实时流体张力融合液膜 (Canvas Metaball)
          ════════════════════════════════════════════ */}
      <BubbleStage />

      {/* ════════════════════════════════════════════
          第二屏：铺满全屏宽度与一整屏高度的「巨型琉璃大泡泡」(#home-big-bubble)
          左右顶满屏幕、向下无缝衔接页脚，不再留出悬空边距
          ════════════════════════════════════════════ */}
      <section id="home-below-fold" className="relative z-20 pt-2">
        <div
          id="home-big-bubble"
          ref={bigBubbleRef}
          className="w-full min-h-[calc(100vh-4.5rem)] glass-card !border-x-0 !border-b-0 rounded-t-[2.75rem] sm:rounded-t-[4rem] px-4 sm:px-8 py-14 sm:py-20 lg:py-24 relative flex flex-col justify-center"
        >
          {/* 大泡泡顶部横贯微光折射弧 */}
          <div className="pointer-events-none absolute inset-0 rounded-t-[2.75rem] sm:rounded-t-[4rem] overflow-hidden">
            <div className="absolute top-0 left-16 right-16 h-[2px] bg-gradient-to-r from-transparent via-sky-400/75 to-transparent" />
            <div className="absolute -top-24 left-1/2 -translate-x-1/2 w-[46rem] h-48 rounded-full bg-gradient-to-r from-sky-400/12 via-indigo-400/10 to-emerald-400/12 blur-3xl" />
          </div>

          <div className="relative z-10 w-full max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start">
            {/* ────────────────────────────────────────
                左栏（5 列 Sticky）：个人信息卡（在大气泡升到视野正中时从左侧弹性滑入展开 + 皂膜扫光）
               ──────────────────────────────────────── */}
            <div className="lg:col-span-5 lg:sticky lg:top-24 identity-card-shell">
              <div
                id="home-identity-card"
                onMouseMove={handleCardMouseMove}
                onMouseLeave={handleCardMouseLeave}
                className={`identity-condense ${
                  contentRevealed ? 'is-visible' : ''
                } relative glass-subtle rounded-[2.25rem] p-6 sm:p-8 shadow-sm`}
              >
                <div className="pointer-events-none absolute inset-0 rounded-[2.25rem] overflow-hidden">
                  <div
                    ref={spotlightRef}
                    className="absolute inset-0 opacity-0 transition-opacity duration-300"
                  />
                  <div className="identity-sheen" />
                </div>

                <div className="relative z-10">
                  {/* 第 1 层：头像 + 名字 + 今日状态 */}
                  <div
                    className="identity-child flex items-center gap-4 mb-5"
                    style={{ transitionDelay: contentRevealed ? '120ms' : '0ms' }}
                  >
                    <div className="relative shrink-0">
                      <div className="w-[72px] h-[72px] rounded-2xl overflow-hidden ring-2 ring-white dark:ring-white/20 shadow-lg">
                        <Image
                          src={SITE_CONFIG.avatarPath}
                          alt={SITE_CONFIG.author}
                          width={72}
                          height={72}
                          className="w-full h-full object-cover"
                        />
                      </div>
                      <span className="absolute -bottom-1 -right-1 w-3.5 h-3.5 rounded-full bg-emerald-500 ring-2 ring-white dark:ring-slate-900" />
                    </div>

                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <h2 className="text-2xl font-extrabold tracking-tight text-slate-900 dark:text-white truncate">
                          {SITE_CONFIG.author}
                        </h2>
                        {(lastActiveText || greeting) && (
                          <span className="text-xs text-slate-400 shrink-0">
                            {lastActiveText || greeting}
                          </span>
                        )}
                      </div>
                      <div className="flex flex-wrap items-center gap-2 mt-1.5">
                        <span className="text-xs px-2.5 py-0.5 rounded-full bg-sky-500/10 text-sky-600 dark:text-sky-300 border border-sky-500/15 font-medium">
                          {SITE_CONFIG.role}
                        </span>
                        <DailyMoodBadge />
                      </div>
                    </div>
                  </div>

                  {/* 第 2 层：简介 + 邮箱 */}
                  <div
                    className="identity-child"
                    style={{ transitionDelay: contentRevealed ? '230ms' : '0ms' }}
                  >
                    <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
                      {SITE_CONFIG.description}。有任何问题随时联系我~
                    </p>

                    <div className="flex flex-wrap items-center gap-2 mb-6">
                      {SITE_CONFIG.emails.map((mail) => (
                        <button
                          key={mail}
                          type="button"
                          onClick={() => copyEmail(mail)}
                          title="点击复制邮箱"
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white/70 dark:bg-slate-800/70 border border-slate-200/70 dark:border-white/10 text-xs text-slate-500 dark:text-slate-400 hover:text-sky-600 dark:hover:text-sky-300"
                        >
                          <svg className="w-3.5 h-3.5 text-sky-500 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                            <path strokeLinecap="round" strokeLinejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                          </svg>
                          <span>{mail}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* 第 3 层：站点统计 */}
                  <div
                    className="identity-child grid grid-cols-5 gap-2 pt-5 border-t border-slate-200/60 dark:border-white/[0.07]"
                    style={{ transitionDelay: contentRevealed ? '340ms' : '0ms' }}
                  >
                    {[
                      { label: '动态', value: summary.statuses },
                      { label: '文章', value: summary.posts, href: '/blog' },
                      { label: '评论', value: summary.comments, href: '/blog' },
                      { label: '留言', value: summary.messages, href: '/messages' },
                      { label: '友链', value: summary.friends, href: '/friends' },
                    ].map((item) =>
                      item.href ? (
                        <Link
                          key={item.label}
                          href={item.href}
                          className="rounded-2xl bg-white/65 dark:bg-slate-800/60 border border-slate-200/60 dark:border-white/[0.07] py-2.5 px-1 text-center hover:border-sky-400/50 transition-colors"
                        >
                          <div className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
                            {item.value}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{item.label}</div>
                        </Link>
                      ) : (
                        <div
                          key={item.label}
                          className="rounded-2xl bg-sky-500/10 border border-sky-400/25 py-2.5 px-1 text-center"
                        >
                          <div className="text-base sm:text-lg font-extrabold text-sky-600 dark:text-sky-300 tabular-nums">
                            {item.value}
                          </div>
                          <div className="text-[10px] text-slate-400 mt-0.5">{item.label}</div>
                        </div>
                      )
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* ────────────────────────────────────────
                右栏（7 列）：纯粹的最近动态时间轴（与左侧名片同步错峰滑入）
               ──────────────────────────────────────── */}
            <div id="home-status-column" className="lg:col-span-7">
              <div
                className={`stream-card-reveal ${
                  contentRevealed ? 'is-visible' : ''
                } flex items-center gap-2.5 mb-6 pl-1`}
                style={{ transitionDelay: contentRevealed ? '160ms' : '0ms' }}
              >
                <h2 className="text-lg sm:text-xl font-extrabold tracking-tight text-slate-800 dark:text-slate-100">
                  最近动态
                </h2>
              </div>

              {statusLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map((k) => (
                    <div key={k} className="glass-subtle rounded-3xl p-6 animate-pulse space-y-2.5">
                      <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-2/3" />
                      <div className="h-3 bg-slate-200/70 dark:bg-slate-700/60 rounded w-24" />
                    </div>
                  ))}
                </div>
              ) : statusError ? (
                <div className="glass-subtle rounded-3xl py-12 text-center text-sm text-slate-400">
                  动态加载失败，请刷新页面重试
                </div>
              ) : statusList.length === 0 ? (
                <div className="glass-subtle rounded-3xl py-12 text-center text-sm text-slate-400">
                  暂无动态
                </div>
              ) : (
                <div
                  className={`relative transition-opacity duration-500 ${
                    contentRevealed ? 'opacity-100' : 'opacity-0'
                  }`}
                  style={{ transitionDelay: contentRevealed ? '200ms' : '0ms' }}
                >
                  {/* 竖线与所有圆点统一锁定在 left-3 (12px) + -translate-x-1/2 */}
                  <div className="pointer-events-none absolute left-3 -translate-x-1/2 top-6 bottom-2 w-[2px] bg-gradient-to-b from-sky-400/80 via-indigo-400/40 to-transparent" />

                  <div className="space-y-5">
                    {statusList.map((item, idx) => (
                      <div key={item.id} className="relative pl-9">
                        <span
                          className={`absolute left-3 -translate-x-1/2 top-6 w-3.5 h-3.5 rounded-full border-2 border-white dark:border-slate-900 z-10 ${
                            idx === 0
                              ? 'bg-sky-500 ring-4 ring-sky-400/25'
                              : 'bg-slate-300 dark:bg-slate-600 ring-4 ring-slate-400/10'
                          }`}
                        />

                        <div
                          className={`stream-card-reveal ${contentRevealed ? 'is-visible' : ''}`}
                          style={{
                            transitionDelay: contentRevealed
                              ? `${240 + Math.min(idx * 90, 360)}ms`
                              : '0ms',
                          }}
                        >
                          <div className="glass-subtle card-lift p-5 sm:p-6 rounded-3xl rounded-tl-lg">
                            <p className="text-sm sm:text-[15px] text-slate-700 dark:text-slate-200 leading-relaxed whitespace-pre-wrap">
                              {item.content}
                            </p>
                            <div className="text-xs text-slate-400 dark:text-slate-500 font-mono mt-3">
                              {formatRelativeTime(item.created_at, true)}
                            </div>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="relative h-6 mt-4">
                    <span className="absolute left-3 -translate-x-1/2 top-1.5 w-2.5 h-2.5 rounded-full bg-sky-400/50 ring-4 ring-sky-400/10" />
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
