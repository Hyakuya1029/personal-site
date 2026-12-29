'use client';

import { useCallback, useEffect, useState } from 'react';
import { ADMIN_MODULES, type AdminModuleId } from '@/lib/adminModules';
import { useToast } from '@/components/ui/ToastProvider';
import OwnerBadge from '@/components/ui/OwnerBadge';

function fmtTime(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString('zh-CN', {
    timeZone: 'Asia/Shanghai',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/* ============================================================================
 * 1. 总览工作台 & 可插拔扩展模块开关
 * ============================================================================ */
export interface OverviewStats {
  pendingFriends: number;
  approvedFriends: number;
  statusCount: number;
  messageCount: number;
  commentCount: number;
  postCount: number;
  githubConfigured: boolean;
}

export function OverviewPanel({
  stats,
  onRefreshStats,
  onNavigate,
  enabledModules,
  onToggleModule,
}: {
  stats: OverviewStats | null;
  onRefreshStats: () => void;
  onNavigate: (id: AdminModuleId) => void;
  enabledModules: AdminModuleId[];
  onToggleModule: (id: AdminModuleId) => void;
}) {
  const [quickStatus, setQuickStatus] = useState('');
  const [posting, setPosting] = useState(false);
  const { toast } = useToast();

  const submitQuickStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!quickStatus.trim() || posting) return;
    setPosting(true);
    try {
      const res = await fetch('/api/admin/data', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          module: 'status',
          action: 'create',
          payload: { content: quickStatus },
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || '发布失败');
      setQuickStatus('');
      toast('动态已发布，首页已实时更新', 'success');
      onRefreshStats();
    } catch (err: any) {
      toast(err.message || '发布失败', 'error');
    } finally {
      setPosting(false);
    }
  };

  const extendedModules = ADMIN_MODULES.filter((m) => m.category === 'extended');

  return (
    <div className="space-y-6">
      {/* 待审友链高亮提示 */}
      {stats && stats.pendingFriends > 0 && (
        <div className="p-4 rounded-2xl bg-amber-500/12 border border-amber-400/35 flex flex-wrap items-center justify-between gap-3">
          <div className="text-sm text-amber-800 dark:text-amber-200 font-medium">
            🔔 当前有 <strong>{stats.pendingFriends}</strong> 条新的友情链接申请等待审核
          </div>
          <button
            type="button"
            onClick={() => onNavigate('friends')}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-amber-500 text-white hover:bg-amber-400 transition-colors"
          >
            前往审核 →
          </button>
        </div>
      )}

      {/* 核心指标速览 */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: '已发博客', value: stats?.postCount ?? '—', target: 'posts' as AdminModuleId },
          { label: '生活动态', value: stats?.statusCount ?? '—', target: 'status' as AdminModuleId },
          { label: '正式友链', value: stats?.approvedFriends ?? '—', target: 'friends' as AdminModuleId },
          {
            label: '留言 / 评论',
            value: stats ? `${stats.messageCount} / ${stats.commentCount}` : '—',
            target: 'interactions' as AdminModuleId,
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => onNavigate(card.target)}
            className="text-left p-4 rounded-2xl glass-subtle hover:border-sky-400/45 transition-all"
          >
            <div className="text-xs text-slate-500 dark:text-slate-400">{card.label}</div>
            <div className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-1">
              {card.value}
            </div>
          </button>
        ))}
      </div>

      {/* 快捷发动态 */}
      <form onSubmit={submitQuickStatus} className="p-5 rounded-3xl glass-subtle space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">✨ 随手发一条动态</h3>
          <span className="text-[11px] text-slate-400">直接同步至首页「最近动态」时间轴</span>
        </div>
        <textarea
          rows={3}
          value={quickStatus}
          onChange={(e) => setQuickStatus(e.target.value)}
          placeholder="记录此刻的想法、近况或折腾笔记..."
          className="w-full px-3.5 py-2.5 rounded-2xl text-sm bg-white/60 dark:bg-slate-900/55 border border-slate-200/70 dark:border-white/10 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/40"
        />
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={posting || !quickStatus.trim()}
            className="px-4 py-2 rounded-xl text-xs font-bold text-white bg-sky-500 hover:bg-sky-400 disabled:opacity-45 transition-colors"
          >
            {posting ? '发布中...' : '立即发布'}
          </button>
        </div>
      </form>

      {/* 可插拔低频扩展模块开关 */}
      <div className="p-5 rounded-3xl glass-subtle space-y-3.5">
        <div>
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-100">
            🧩 可插拔扩展模块（按需召唤）
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            不常用的功能后端接口均已就绪，平时隐藏保持清爽；需要用哪个点一下开关即可挂载到侧边栏。
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {extendedModules.map((mod) => {
            const active = enabledModules.includes(mod.id);
            return (
              <div
                key={mod.id}
                className={`p-3.5 rounded-2xl border transition-all flex items-start justify-between gap-3 ${
                  active
                    ? 'bg-sky-500/8 border-sky-400/40'
                    : 'bg-white/35 dark:bg-slate-900/35 border-slate-200/60 dark:border-white/8'
                }`}
              >
                <div className="min-w-0">
                  <div className="text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
                    <span>{mod.label}</span>
                    {active && (
                      <button
                        type="button"
                        onClick={() => onNavigate(mod.id)}
                        className="text-[11px] font-semibold text-sky-600 dark:text-sky-300 hover:underline"
                      >
                        打开 →
                      </button>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                    {mod.description}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => onToggleModule(mod.id)}
                  aria-pressed={active}
                  className={`shrink-0 px-3 py-1 rounded-full text-xs font-bold transition-colors ${
                    active
                      ? 'bg-sky-500 text-white'
                      : 'bg-slate-200/80 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-300/80'
                  }`}
                >
                  {active ? '已启用' : '启用'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. 动态与公告管理 (status_posts + announcements)
 * ============================================================================ */
export function StatusPanel({ onChanged }: { onChanged: () => void }) {
  const [statuses, setStatuses] = useState<any[]>([]);
  const [announcements, setAnnouncements] = useState<any[]>([]);
  const [newStatus, setNewStatus] = useState('');
  const [editingStatusId, setEditingStatusId] = useState<number | null>(null);
  const [editingStatusText, setEditingStatusText] = useState('');

  const [annContent, setAnnContent] = useState('');
  const [annLocation, setAnnLocation] = useState<'both' | 'banner' | 'card'>('both');
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadAll = useCallback(async () => {
    setLoading(true);
    try {
      const [sRes, aRes] = await Promise.all([
        fetch('/api/admin/data?module=status'),
        fetch('/api/admin/data?module=announcements'),
      ]);
      const [sJson, aJson] = await Promise.all([sRes.json(), aRes.json()]);
      if (sJson.success) setStatuses(sJson.data);
      if (aJson.success) setAnnouncements(aJson.data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const mutate = async (module: 'status' | 'announcements', action: string, payload: any, msg: string) => {
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module, action, payload }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      toast(json.error || '操作失败', 'error');
      return false;
    }
    toast(msg, 'success');
    await loadAll();
    onChanged();
    return true;
  };

  return (
    <div className="space-y-8">
      {/* 公告区 */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">📢 全站公告管理</h3>
        <div className="p-4 rounded-2xl glass-subtle space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <input
              value={annContent}
              onChange={(e) => setAnnContent(e.target.value)}
              placeholder="输入新公告内容..."
              className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10 text-slate-800 dark:text-slate-100"
            />
            <select
              value={annLocation}
              onChange={(e) => setAnnLocation(e.target.value as any)}
              className="px-3 py-2 rounded-xl text-xs font-medium bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10 text-slate-700 dark:text-slate-200"
            >
              <option value="both">顶部横幅 + 首页气泡</option>
              <option value="banner">仅顶部横幅</option>
              <option value="card">仅首页气泡</option>
            </select>
            <button
              type="button"
              disabled={!annContent.trim()}
              onClick={async () => {
                const ok = await mutate(
                  'announcements',
                  'create',
                  { content: annContent, location: annLocation, active: true },
                  '公告已发布'
                );
                if (ok) setAnnContent('');
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-white hover:bg-sky-400 disabled:opacity-45"
            >
              新增公告
            </button>
          </div>

          <div className="space-y-2">
            {announcements.map((a) => (
              <div
                key={a.id}
                className="p-3 rounded-xl bg-white/50 dark:bg-slate-900/45 border border-slate-200/50 dark:border-white/8 flex flex-wrap items-center justify-between gap-2"
              >
                <div className="min-w-0 flex-1">
                  <div className="text-sm text-slate-800 dark:text-slate-100 break-words">{a.content}</div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    位置：{a.location === 'both' ? '横幅+气泡' : a.location === 'banner' ? '仅横幅' : '仅气泡'} ·{' '}
                    {fmtTime(a.created_at)}
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      mutate('announcements', 'update', { id: a.id, active: !a.active }, a.active ? '已停用' : '已启用')
                    }
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold ${
                      a.active
                        ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                        : 'bg-slate-200/70 dark:bg-white/10 text-slate-500'
                    }`}
                  >
                    {a.active ? '展示中' : '已停用'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      if (confirm('确定删除这条公告？')) {
                        mutate('announcements', 'delete', { id: a.id }, '已删除公告');
                      }
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs text-rose-500 hover:bg-rose-500/10"
                  >
                    删除
                  </button>
                </div>
              </div>
            ))}
            {!loading && announcements.length === 0 && (
              <div className="text-xs text-slate-400 py-2">暂无公告记录</div>
            )}
          </div>
        </div>
      </section>

      {/* 动态时间线区 */}
      <section className="space-y-3">
        <h3 className="text-base font-extrabold text-slate-800 dark:text-slate-100">💬 最近动态管理</h3>
        <div className="p-4 rounded-2xl glass-subtle space-y-3">
          <div className="flex flex-col sm:flex-row gap-2.5">
            <textarea
              rows={2}
              value={newStatus}
              onChange={(e) => setNewStatus(e.target.value)}
              placeholder="写一条新动态..."
              className="flex-1 px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10 text-slate-800 dark:text-slate-100"
            />
            <button
              type="button"
              disabled={!newStatus.trim()}
              onClick={async () => {
                const ok = await mutate('status', 'create', { content: newStatus }, '动态已发布');
                if (ok) setNewStatus('');
              }}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-white hover:bg-sky-400 disabled:opacity-45 self-end sm:self-stretch"
            >
              发布动态
            </button>
          </div>

          <div className="space-y-2 max-h-[460px] overflow-y-auto pr-1">
            {statuses.map((s) => (
              <div
                key={s.id}
                className="p-3.5 rounded-xl bg-white/50 dark:bg-slate-900/45 border border-slate-200/50 dark:border-white/8 space-y-2"
              >
                {editingStatusId === s.id ? (
                  <div className="space-y-2">
                    <textarea
                      rows={2}
                      value={editingStatusText}
                      onChange={(e) => setEditingStatusText(e.target.value)}
                      className="w-full px-3 py-2 rounded-xl text-sm bg-white dark:bg-slate-900 border border-sky-400/50 text-slate-800 dark:text-slate-100"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setEditingStatusId(null)}
                        className="px-3 py-1 rounded-lg text-xs text-slate-500"
                      >
                        取消
                      </button>
                      <button
                        type="button"
                        onClick={async () => {
                          const ok = await mutate(
                            'status',
                            'update',
                            { id: s.id, content: editingStatusText },
                            '动态已修改'
                          );
                          if (ok) setEditingStatusId(null);
                        }}
                        className="px-3 py-1 rounded-lg text-xs font-bold bg-sky-500 text-white"
                      >
                        保存
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="text-sm text-slate-800 dark:text-slate-100 whitespace-pre-wrap break-words">
                        {s.content}
                      </p>
                      <span className="text-[11px] text-slate-400">{fmtTime(s.created_at)}</span>
                    </div>
                    <div className="flex items-center gap-1.5 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          setEditingStatusId(s.id);
                          setEditingStatusText(s.content);
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs text-sky-600 dark:text-sky-300 hover:bg-sky-500/10"
                      >
                        编辑
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          if (confirm('确定删除这条动态？')) {
                            mutate('status', 'delete', { id: s.id }, '动态已删除');
                          }
                        }}
                        className="px-2.5 py-1 rounded-lg text-xs text-rose-500 hover:bg-rose-500/10"
                      >
                        删除
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ))}
            {!loading && statuses.length === 0 && (
              <div className="text-xs text-slate-400 py-2">暂无动态记录</div>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}

/* ============================================================================
 * 3. 友链审核与管理 (friend_applications)
 * ============================================================================ */
export function FriendsPanel({ onChanged }: { onChanged: () => void }) {
  const [friends, setFriends] = useState<any[]>([]);
  const [filter, setFilter] = useState<'pending' | 'approved' | 'rejected' | 'add'>('pending');
  const [notifyOnApprove, setNotifyOnApprove] = useState(true);
  const [form, setForm] = useState({ name: '', url: '', avatar: '', description: '', tags: '' });
  const { toast } = useToast();

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/data?module=friends');
    const json = await res.json();
    if (json.success) {
      setFriends(json.data);
      // 若当前没有待审项，自动切到已通过列表方便查看
      const pendingCount = (json.data as any[]).filter((f) => f.status === 'pending').length;
      setFilter((prev) => (prev === 'pending' && pendingCount === 0 ? 'approved' : prev));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateStatus = async (id: number, status: 'approved' | 'rejected' | 'pending') => {
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        module: 'friends',
        action: 'update',
        payload: { id, status, notifyEmail: status === 'approved' && notifyOnApprove },
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      toast(json.error || '操作失败', 'error');
      return;
    }
    toast(
      status === 'approved'
        ? json.notified
          ? '已通过审核，并已发邮件通知对方'
          : '已通过审核并上架'
        : '已更新友链状态',
      'success'
    );
    load();
    onChanged();
  };

  const removeFriend = async (id: number) => {
    if (!confirm('确定彻底删除这条友链记录？')) return;
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module: 'friends', action: 'delete', payload: { id } }),
    });
    const json = await res.json();
    if (json.success) {
      toast('友链已删除', 'success');
      load();
      onChanged();
    }
  };

  const createFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    const tags = form.tags
      .split(/[,，/\s]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        module: 'friends',
        action: 'create',
        payload: { ...form, tags },
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      toast(json.error || '添加失败', 'error');
      return;
    }
    toast('已直接上架新友链', 'success');
    setForm({ name: '', url: '', avatar: '', description: '', tags: '' });
    setFilter('approved');
    load();
    onChanged();
  };

  const counts = {
    pending: friends.filter((f) => f.status === 'pending').length,
    approved: friends.filter((f) => f.status === 'approved').length,
    rejected: friends.filter((f) => f.status === 'rejected').length,
  };

  const visibleList = friends.filter((f) => f.status === filter);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          {(
            [
              ['pending', `待审核 (${counts.pending})`],
              ['approved', `已上架 (${counts.approved})`],
              ['rejected', `已拒绝 (${counts.rejected})`],
              ['add', '+ 手动添加友链'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
                filter === key
                  ? 'bg-sky-500 text-white'
                  : 'glass-subtle text-slate-600 dark:text-slate-300 hover:text-sky-600'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        {filter === 'pending' && (
          <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer">
            <input
              type="checkbox"
              checked={notifyOnApprove}
              onChange={(e) => setNotifyOnApprove(e.target.checked)}
              className="rounded text-sky-500"
            />
            审核通过时自动发邮件通知申请者
          </label>
        )}
      </div>

      {filter === 'add' ? (
        <form onSubmit={createFriend} className="p-5 rounded-3xl glass-subtle space-y-3 max-w-xl">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">直接添加正式友链</h4>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <input
              required
              placeholder="站点名称 *"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
            />
            <input
              required
              placeholder="站点链接 https://... *"
              value={form.url}
              onChange={(e) => setForm({ ...form, url: e.target.value })}
              className="px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
            />
          </div>
          <input
            placeholder="头像图片链接 https://...（选填）"
            value={form.avatar}
            onChange={(e) => setForm({ ...form, avatar: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
          <input
            placeholder="一句话简介（选填）"
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
          <input
            placeholder="标签（逗号分隔，如：技术, 生活）"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
            className="w-full px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
          <button
            type="submit"
            className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-white hover:bg-sky-400"
          >
            保存并上架
          </button>
        </form>
      ) : (
        <div className="space-y-2.5">
          {visibleList.map((f) => (
            <div
              key={f.id}
              className="p-4 rounded-2xl glass-subtle flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <div className="min-w-0 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <a
                    href={f.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-sm font-bold text-sky-600 dark:text-sky-300 hover:underline"
                  >
                    {f.name} ↗
                  </a>
                  <span className="text-xs text-slate-400 truncate">{f.url}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300">{f.description}</p>
                <div className="text-[11px] text-slate-400 flex flex-wrap gap-3">
                  <span>邮箱：{f.email || '未留'}</span>
                  <span>属地：{[f.country, f.region].filter(Boolean).join(' ')}</span>
                  <span>时间：{fmtTime(f.created_at)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {f.status !== 'approved' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(f.id, 'approved')}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-500 text-white hover:bg-emerald-400"
                  >
                    通过
                  </button>
                )}
                {f.status !== 'rejected' && (
                  <button
                    type="button"
                    onClick={() => updateStatus(f.id, 'rejected')}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500/15 text-amber-700 dark:text-amber-300 hover:bg-amber-500/25"
                  >
                    {f.status === 'approved' ? '下架' : '拒绝'}
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => removeFriend(f.id)}
                  className="px-2.5 py-1.5 rounded-xl text-xs text-rose-500 hover:bg-rose-500/10"
                >
                  删除
                </button>
              </div>
            </div>
          ))}
          {visibleList.length === 0 && (
            <div className="text-xs text-slate-400 py-8 text-center">当前分类下暂无记录</div>
          )}
        </div>
      )}
    </div>
  );
}

/* ============================================================================
 * 4. 留言墙与博客评论巡检 (messages + comments)
 * ============================================================================ */
export function InteractionsPanel({ onChanged }: { onChanged: () => void }) {
  const [tab, setTab] = useState<'messages' | 'comments'>('messages');
  const [messages, setMessages] = useState<any[]>([]);
  const [comments, setComments] = useState<any[]>([]);
  const [ownerNote, setOwnerNote] = useState('');
  const [replyTarget, setReplyTarget] = useState<any | null>(null);
  const [replyText, setReplyText] = useState('');
  const { toast } = useToast();

  const load = useCallback(async () => {
    const [mRes, cRes] = await Promise.all([
      fetch('/api/admin/data?module=messages'),
      fetch('/api/admin/data?module=comments'),
    ]);
    const [mJson, cJson] = await Promise.all([mRes.json(), cRes.json()]);
    if (mJson.success) setMessages(mJson.data);
    if (cJson.success) setComments(cJson.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const postOwnerNote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ownerNote.trim()) return;
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module: 'messages', action: 'create', payload: { content: ownerNote } }),
    });
    const json = await res.json();
    if (json.success) {
      setOwnerNote('');
      toast('已以站长身份贴上便签', 'success');
      load();
      onChanged();
    } else {
      toast(json.error || '发送失败', 'error');
    }
  };

  const submitReply = async (c: any) => {
    if (!replyText.trim()) return;
    // 若被回复评论本身已经是二级回复，则挂在其一级父评论下
    const parentId = c.parent_id || c.id;
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        module: 'comments',
        action: 'reply',
        payload: { post_id: c.post_id, parent_id: parentId, content: replyText },
      }),
    });
    const json = await res.json();
    if (json.success) {
      setReplyTarget(null);
      setReplyText('');
      toast('已以站长身份回复评论', 'success');
      load();
      onChanged();
    } else {
      toast(json.error || '回复失败', 'error');
    }
  };

  const deleteItem = async (module: 'messages' | 'comments', id: string | number) => {
    if (!confirm('确定删除这条记录？')) return;
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module, action: 'delete', payload: { id } }),
    });
    const json = await res.json();
    if (json.success) {
      toast('已删除', 'success');
      load();
      onChanged();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex gap-2">
        <button
          type="button"
          onClick={() => setTab('messages')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold ${
            tab === 'messages' ? 'bg-sky-500 text-white' : 'glass-subtle text-slate-600 dark:text-slate-300'
          }`}
        >
          留言墙便签 ({messages.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('comments')}
          className={`px-4 py-1.5 rounded-full text-xs font-bold ${
            tab === 'comments' ? 'bg-sky-500 text-white' : 'glass-subtle text-slate-600 dark:text-slate-300'
          }`}
        >
          博客文章评论 ({comments.length})
        </button>
      </div>

      {tab === 'messages' ? (
        <div className="space-y-3">
          <form onSubmit={postOwnerNote} className="flex gap-2">
            <input
              value={ownerNote}
              onChange={(e) => setOwnerNote(e.target.value)}
              placeholder="以站长身份在留言墙贴一张免密码便签..."
              className="flex-1 px-3.5 py-2 rounded-xl text-sm glass-subtle"
            />
            <button
              type="submit"
              disabled={!ownerNote.trim()}
              className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-white disabled:opacity-45"
            >
              贴便签
            </button>
          </form>

          <div className="space-y-2 max-h-[520px] overflow-y-auto pr-1">
            {messages.map((m) => (
              <div key={m.id} className="p-3.5 rounded-2xl glass-subtle flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex items-center gap-2 text-xs font-bold text-slate-800 dark:text-slate-100">
                    <span>{m.name}</span>
                    {m.is_owner && <OwnerBadge />}
                    <span className="font-normal text-slate-400">
                      {[m.country, m.region].filter(Boolean).join(' ')} · {fmtTime(m.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 mt-1 whitespace-pre-wrap break-words">
                    {m.content}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => deleteItem('messages', m.id)}
                  className="px-2.5 py-1 rounded-lg text-xs text-rose-500 hover:bg-rose-500/10 shrink-0"
                >
                  删除
                </button>
              </div>
            ))}
            {messages.length === 0 && <div className="text-xs text-slate-400 py-6 text-center">暂无留言</div>}
          </div>
        </div>
      ) : (
        <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1">
          {comments.map((c) => (
            <div key={c.id} className="p-3.5 rounded-2xl glass-subtle space-y-2">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="font-bold text-slate-800 dark:text-slate-100">{c.name}</span>
                    {c.is_owner && <OwnerBadge />}
                    <a
                      href={`/blog/${encodeURIComponent(c.post_id)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-2 py-0.5 rounded-md bg-sky-500/10 text-sky-600 dark:text-sky-300 font-mono text-[11px]"
                    >
                      /blog/{c.post_id}
                    </a>
                    <span className="text-slate-400">
                      {[c.country, c.region].filter(Boolean).join(' ')} · {fmtTime(c.created_at)}
                    </span>
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-200 mt-1 whitespace-pre-wrap break-words">
                    {c.content}
                  </p>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => {
                      setReplyTarget(replyTarget?.id === c.id ? null : c);
                      setReplyText('');
                    }}
                    className="px-2.5 py-1 rounded-lg text-xs text-sky-600 dark:text-sky-300 hover:bg-sky-500/10"
                  >
                    回复
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteItem('comments', c.id)}
                    className="px-2.5 py-1 rounded-lg text-xs text-rose-500 hover:bg-rose-500/10"
                  >
                    删除
                  </button>
                </div>
              </div>

              {replyTarget?.id === c.id && (
                <div className="flex gap-2 pt-1">
                  <input
                    autoFocus
                    value={replyText}
                    onChange={(e) => setReplyText(e.target.value)}
                    placeholder={`以站长身份回复 @${c.name}...`}
                    className="flex-1 px-3 py-1.5 rounded-xl text-xs bg-white dark:bg-slate-900 border border-sky-400/50"
                  />
                  <button
                    type="button"
                    onClick={() => submitReply(c)}
                    className="px-3 py-1.5 rounded-xl text-xs font-bold bg-sky-500 text-white"
                  >
                    发送回复
                  </button>
                </div>
              )}
            </div>
          ))}
          {comments.length === 0 && <div className="text-xs text-slate-400 py-6 text-center">暂无评论</div>}
        </div>
      )}
    </div>
  );
}
