'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  ADMIN_MODULES,
  DEFAULT_ENABLED_MODULE_IDS,
  type AdminModuleId,
} from '@/lib/adminModules';
import { useToast } from '@/components/ui/ToastProvider';
import {
  FriendsPanel,
  InteractionsPanel,
  OverviewPanel,
  StatusPanel,
  type OverviewStats,
} from './panels/CorePanels';
import { PortfolioPanel, PostsPanel } from './panels/GitHubPanels';
import { MemesPanel, MusicPanel, ResourcesPanel } from './panels/StoragePanels';

const MODULE_PREF_KEY = 'hyakuya_admin_enabled_modules';

export default function AdminConsole({ githubConfigured }: { githubConfigured: boolean }) {
  const [activeTab, setActiveTab] = useState<AdminModuleId>('overview');
  const [enabledModules, setEnabledModules] = useState<AdminModuleId[]>(DEFAULT_ENABLED_MODULE_IDS);
  const [stats, setStats] = useState<OverviewStats | null>(null);
  const [showModuleDrawer, setShowModuleDrawer] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  // 读取本地持久化的模块开启偏好
  useEffect(() => {
    try {
      const saved = localStorage.getItem(MODULE_PREF_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as AdminModuleId[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          const validIds = new Set(ADMIN_MODULES.map((m) => m.id));
          const merged = Array.from(
            new Set([...DEFAULT_ENABLED_MODULE_IDS, ...parsed.filter((id) => validIds.has(id))])
          );
          setEnabledModules(merged);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  const toggleModule = (id: AdminModuleId) => {
    const meta = ADMIN_MODULES.find((m) => m.id === id);
    if (!meta || meta.category === 'core') return;

    setEnabledModules((prev) => {
      const exists = prev.includes(id);
      const next = exists ? prev.filter((item) => item !== id) : [...prev, id];
      try {
        localStorage.setItem(MODULE_PREF_KEY, JSON.stringify(next));
      } catch {
        // ignore
      }
      if (exists && activeTab === id) {
        setActiveTab('overview');
      }
      return next;
    });
  };

  const navigateToModule = (id: AdminModuleId) => {
    if (!enabledModules.includes(id)) {
      setEnabledModules((prev) => {
        const next = [...prev, id];
        try {
          localStorage.setItem(MODULE_PREF_KEY, JSON.stringify(next));
        } catch {
          // ignore
        }
        return next;
      });
    }
    setActiveTab(id);
  };

  const loadStats = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/overview');
      if (res.status === 401) {
        router.refresh();
        return;
      }
      const json = await res.json();
      if (json.success) setStats(json.data);
    } catch {
      // ignore
    }
  }, [router]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  const handleLogout = async () => {
    await fetch('/api/admin/auth', { method: 'DELETE' });
    toast('已安全锁定控制台', 'success');
    router.refresh();
  };

  const visibleNavModules = ADMIN_MODULES.filter((m) => enabledModules.includes(m.id));
  const extendedModules = ADMIN_MODULES.filter((m) => m.category === 'extended');
  const currentMeta = ADMIN_MODULES.find((m) => m.id === activeTab) ?? ADMIN_MODULES[0];

  return (
    <main className="min-h-screen w-full max-w-[1600px] mx-auto px-4 sm:px-8 xl:px-12 pt-5 pb-20">
      {/* 顶栏 */}
      <div className="glass-card rounded-3xl px-6 py-4 mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <h1 className="text-base sm:text-lg font-extrabold text-slate-800 dark:text-slate-100">
              站长私密控制台
            </h1>
            {!githubConfigured && (
              <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-500/15 text-amber-700 dark:text-amber-300">
                GitHub 未连接
              </span>
            )}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{currentMeta.description}</p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setShowModuleDrawer((v) => !v)}
            className="px-3 py-1.5 rounded-full text-xs font-bold glass-subtle text-slate-700 dark:text-slate-200 hover:text-sky-600"
          >
            🧩 模块开关 ({enabledModules.length}/{ADMIN_MODULES.length})
          </button>
          <button
            type="button"
            onClick={handleLogout}
            className="px-3 py-1.5 rounded-full text-xs font-bold bg-rose-500/12 text-rose-600 dark:text-rose-300 hover:bg-rose-500/20 transition-colors"
          >
            锁定退出
          </button>
        </div>
      </div>

      {/* 顶部快捷扩展模块开关抽屉 */}
      {showModuleDrawer && (
        <div className="glass-card rounded-3xl p-4 mb-5 flex flex-wrap items-center justify-between gap-3">
          <span className="text-xs text-slate-500 dark:text-slate-400">
            点击勾选即可将不常用的扩展模块固定/收起：
          </span>
          <div className="flex flex-wrap gap-2">
            {extendedModules.map((mod) => {
              const on = enabledModules.includes(mod.id);
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => toggleModule(mod.id)}
                  className={`px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                    on
                      ? 'bg-sky-500 text-white'
                      : 'glass-subtle text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {on ? '✓ ' : '+ '}
                  {mod.label}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* 主体：左侧固定紧凑导航 + 右侧宽屏大工作区 */}
      <div className="grid grid-cols-1 lg:grid-cols-[220px_minmax(0,1fr)] xl:grid-cols-[240px_minmax(0,1fr)] gap-6 items-start">
        <aside className="glass-card rounded-3xl p-3.5 lg:sticky lg:top-20">
          <nav className="flex lg:flex-col gap-1.5 overflow-x-auto lg:overflow-visible pb-1 lg:pb-0">
            {visibleNavModules.map((mod) => {
              const active = activeTab === mod.id;
              const badgeCount = mod.id === 'friends' ? stats?.pendingFriends ?? 0 : 0;
              return (
                <button
                  key={mod.id}
                  type="button"
                  onClick={() => setActiveTab(mod.id)}
                  className={`shrink-0 text-left px-4 py-3 rounded-2xl text-sm font-bold transition-all flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-gradient-to-r from-sky-500 to-indigo-500 text-white shadow-md shadow-sky-500/20'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-slate-900/5 dark:hover:bg-white/8'
                  }`}
                >
                  <span>{mod.label}</span>
                  {badgeCount > 0 && (
                    <span
                      className={`px-1.5 py-0.5 rounded-full text-[10px] font-extrabold ${
                        active ? 'bg-white text-sky-600' : 'bg-amber-500 text-white'
                      }`}
                    >
                      {badgeCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </aside>

        <section className="glass-card rounded-3xl p-6 sm:p-8 xl:p-9 min-w-0 min-h-[72vh]">
          {activeTab === 'overview' && (
            <OverviewPanel
              stats={stats}
              onRefreshStats={loadStats}
              onNavigate={navigateToModule}
              enabledModules={enabledModules}
              onToggleModule={toggleModule}
            />
          )}
          {activeTab === 'status' && <StatusPanel onChanged={loadStats} />}
          {activeTab === 'friends' && <FriendsPanel onChanged={loadStats} />}
          {activeTab === 'interactions' && <InteractionsPanel onChanged={loadStats} />}
          {activeTab === 'posts' && <PostsPanel onChanged={loadStats} />}
          {activeTab === 'portfolio' && <PortfolioPanel onChanged={loadStats} />}
          {activeTab === 'resources' && <ResourcesPanel onChanged={loadStats} />}
          {activeTab === 'music' && <MusicPanel onChanged={loadStats} />}
          {activeTab === 'memes' && <MemesPanel />}
        </section>
      </div>
    </main>
  );
}
