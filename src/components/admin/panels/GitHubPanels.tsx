'use client';

import { useCallback, useEffect, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useToast } from '@/components/ui/ToastProvider';

function todayIso(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
}

function GithubTokenGuide() {
  return (
    <div className="p-4 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-800 dark:text-amber-200 space-y-1.5 leading-relaxed">
      <div className="font-bold">⚠️ 尚未配置 GITHUB_TOKEN（当前为只读预览模式）</div>
      <p>
        路线 A 通过 GitHub 接口直接向仓库提交文件并自动触发 Vercel 部署。如需在线保存，只需在 GitHub 右上角头像 →{' '}
        <strong>Settings → Developer settings → Personal access tokens → Fine-grained tokens</strong> 生成一个仅勾选{' '}
        <code className="font-mono">personal-site</code> 仓库、权限开{' '}
        <code className="font-mono">Contents: Read and write</code> 的 Token，填入环境变量{' '}
        <code className="font-mono">GITHUB_TOKEN</code> 即可。
      </p>
    </div>
  );
}

/* ============================================================================
 * 1. 博客文章在线写作工作台 (posts/*.md via GitHub Contents API)
 * ============================================================================ */
interface PostDraft {
  id: string;
  sha: string;
  isNew: boolean;
  title: string;
  excerpt: string;
  publishedAt: string;
  tagsInput: string;
  published: boolean;
  content: string;
}

const EMPTY_DRAFT = (): PostDraft => ({
  id: '',
  sha: '',
  isNew: true,
  title: '',
  excerpt: '',
  publishedAt: todayIso(),
  tagsInput: '',
  published: true,
  content: '## 引言\n\n在这里开始写作...\n',
});

export function PostsPanel({ onChanged }: { onChanged: () => void }) {
  const [posts, setPosts] = useState<any[]>([]);
  const [githubConfigured, setGithubConfigured] = useState(true);
  const [draft, setDraft] = useState<PostDraft>(EMPTY_DRAFT);
  const [viewMode, setViewMode] = useState<'split' | 'edit' | 'preview'>('split');
  const [fullscreen, setFullscreen] = useState(false);
  const [metaCollapsed, setMetaCollapsed] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const { toast } = useToast();

  const loadPosts = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch('/api/admin/posts');
      const json = await res.json();
      if (json.success) {
        setPosts(json.data ?? []);
        setGithubConfigured(Boolean(json.githubConfigured));
      }
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPosts();
  }, [loadPosts]);

  const selectPost = (p: any) => {
    setDraft({
      id: p.id,
      sha: p.sha || '',
      isNew: false,
      title: p.title || '',
      excerpt: p.excerpt || '',
      publishedAt: p.publishedAt || todayIso(),
      tagsInput: Array.isArray(p.tags) ? p.tags.join(', ') : '',
      published: Boolean(p.published),
      content: p.content || '',
    });
  };

  const savePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      const tags = draft.tagsInput
        .split(/[,，]+/)
        .map((t) => t.trim())
        .filter(Boolean);

      const res = await fetch('/api/admin/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'save',
          id: draft.id.trim(),
          sha: draft.isNew ? undefined : draft.sha,
          title: draft.title,
          excerpt: draft.excerpt,
          publishedAt: draft.publishedAt,
          tags,
          published: draft.published,
          content: draft.content,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || '保存失败');

      toast('已推送至 GitHub！Vercel 正在自动构建（约 30 秒后上线）', 'success');
      setDraft((prev) => ({ ...prev, isNew: false, sha: json.data?.sha || prev.sha }));
      await loadPosts();
      onChanged();
    } catch (err: any) {
      toast(err.message || '保存失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  const deletePost = async () => {
    if (draft.isNew || !draft.id) return;
    if (!confirm(`确定从 GitHub 仓库永久删除 posts/${draft.id}.md 吗？（Git 历史仍可找回）`)) return;
    setSaving(true);
    try {
      const res = await fetch('/api/admin/posts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'delete', id: draft.id, sha: draft.sha }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || '删除失败');
      toast('已从仓库移除该文章', 'success');
      setDraft(EMPTY_DRAFT());
      await loadPosts();
      onChanged();
    } catch (err: any) {
      toast(err.message || '删除失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {!githubConfigured && <GithubTokenGuide />}

      {/* 顶部文章选择条 */}
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => setDraft(EMPTY_DRAFT())}
          className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-colors ${
            draft.isNew ? 'bg-sky-500 text-white' : 'glass-subtle text-sky-600 dark:text-sky-300'
          }`}
        >
          + 新建文章
        </button>
        {posts.map((p) => (
          <button
            key={p.id}
            type="button"
            onClick={() => selectPost(p)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center gap-1.5 ${
              !draft.isNew && draft.id === p.id
                ? 'bg-slate-800 text-white dark:bg-white dark:text-slate-900 font-bold'
                : 'glass-subtle text-slate-600 dark:text-slate-300'
            }`}
          >
            <span>{p.title || p.id}</span>
            {!p.published && (
              <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-600 dark:text-amber-300 text-[10px]">
                草稿
              </span>
            )}
          </button>
        ))}
        {loading && <span className="text-xs text-slate-400">正在同步仓库文章...</span>}
      </div>

      {/* 元数据与正文编辑器 */}
      <form
        onSubmit={savePost}
        className={
          fullscreen
            ? 'fixed inset-3 sm:inset-5 z-[70] rounded-3xl bg-white/95 dark:bg-slate-950/95 backdrop-blur-2xl border border-slate-200/80 dark:border-white/12 shadow-2xl p-5 sm:p-7 flex flex-col gap-4 overflow-y-auto'
            : 'p-5 sm:p-7 rounded-3xl glass-subtle space-y-5'
        }
      >
        {!metaCollapsed && (
          <div className="space-y-3.5">
            <div className="grid grid-cols-1 md:grid-cols-12 gap-3.5">
              <div className="md:col-span-3">
                <label className="block text-xs font-medium text-slate-500 mb-1">
                  文章 URL 标识（英文/数字/横线）*
                </label>
                <input
                  required
                  disabled={!draft.isNew}
                  value={draft.id}
                  onChange={(e) => setDraft({ ...draft, id: e.target.value })}
                  placeholder="如 hello-2027"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-mono bg-white/75 dark:bg-slate-900/65 border border-slate-200/70 dark:border-white/10 disabled:opacity-60"
                />
              </div>
              <div className="md:col-span-5">
                <label className="block text-xs font-medium text-slate-500 mb-1">文章标题 *</label>
                <input
                  required
                  value={draft.title}
                  onChange={(e) => setDraft({ ...draft, title: e.target.value })}
                  placeholder="输入文章标题..."
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/75 dark:bg-slate-900/65 border border-slate-200/70 dark:border-white/10"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-500 mb-1">发布日期</label>
                <input
                  type="date"
                  value={draft.publishedAt}
                  onChange={(e) => setDraft({ ...draft, publishedAt: e.target.value })}
                  className="w-full px-3 py-2.5 rounded-xl text-sm bg-white/75 dark:bg-slate-900/65 border border-slate-200/70 dark:border-white/10"
                />
              </div>
              <div className="md:col-span-2">
                <label className="block text-xs font-medium text-slate-500 mb-1">标签（逗号分隔）</label>
                <input
                  value={draft.tagsInput}
                  onChange={(e) => setDraft({ ...draft, tagsInput: e.target.value })}
                  placeholder="Next.js, 随笔"
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/75 dark:bg-slate-900/65 border border-slate-200/70 dark:border-white/10"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-500 mb-1">
                文章摘要（用于列表卡片与 SEO 描述）
              </label>
              <input
                value={draft.excerpt}
                onChange={(e) => setDraft({ ...draft, excerpt: e.target.value })}
                placeholder="一句话概括文章内容..."
                className="w-full px-3.5 py-2.5 rounded-xl text-sm bg-white/75 dark:bg-slate-900/65 border border-slate-200/70 dark:border-white/10"
              />
            </div>
          </div>
        )}

        {/* 视图模式切换与全屏工具栏 */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                ['split', '左右分栏'],
                ['edit', '纯编辑'],
                ['preview', '纯预览'],
              ] as const
            ).map(([m, label]) => (
              <button
                key={m}
                type="button"
                onClick={() => setViewMode(m)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                  viewMode === m
                    ? 'bg-sky-500 text-white'
                    : 'bg-slate-200/65 dark:bg-white/10 text-slate-600 dark:text-slate-300 hover:bg-slate-300/65'
                }`}
              >
                {label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setMetaCollapsed((v) => !v)}
              className="px-3 py-1.5 rounded-xl text-xs font-medium bg-slate-200/55 dark:bg-white/8 text-slate-600 dark:text-slate-300 hover:text-sky-600"
            >
              {metaCollapsed ? '展开属性栏' : '收起属性栏'}
            </button>

            <button
              type="button"
              onClick={() => setFullscreen((v) => !v)}
              className="px-3 py-1.5 rounded-xl text-xs font-bold bg-indigo-500/12 text-indigo-600 dark:text-indigo-300 hover:bg-indigo-500/20"
            >
              {fullscreen ? '退出全屏写作' : '⤢ 沉浸全屏写作'}
            </button>

            <span className="text-xs text-slate-400 pl-1">{draft.content.length} 字符</span>
          </div>

          <label className="flex items-center gap-2 text-xs font-medium text-slate-700 dark:text-slate-200 cursor-pointer">
            <input
              type="checkbox"
              checked={draft.published}
              onChange={(e) => setDraft({ ...draft, published: e.target.checked })}
              className="rounded text-sky-500"
            />
            {draft.published ? '正式公开（published: true）' : '存为私密草稿（仅后台可见）'}
          </label>
        </div>

        {/* Markdown 编辑 / 实时预览区 */}
        <div
          className={`grid gap-5 flex-1 ${
            viewMode === 'split' ? 'grid-cols-1 lg:grid-cols-2' : 'grid-cols-1'
          }`}
        >
          {viewMode !== 'preview' && (
            <textarea
              value={draft.content}
              onChange={(e) => setDraft({ ...draft, content: e.target.value })}
              placeholder="输入 Markdown 正文..."
              className={`w-full p-5 rounded-2xl text-sm sm:text-[15px] font-mono leading-7 resize-y bg-white/85 dark:bg-slate-950/75 border border-slate-200/80 dark:border-white/10 text-slate-800 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-400/40 ${
                fullscreen ? 'min-h-[68vh]' : 'min-h-[600px] xl:min-h-[680px]'
              }`}
            />
          )}

          {viewMode !== 'edit' && (
            <div
              className={`p-5 sm:p-7 rounded-2xl bg-white/65 dark:bg-slate-900/55 border border-slate-200/70 dark:border-white/10 overflow-y-auto prose prose-slate dark:prose-invert max-w-none ${
                fullscreen ? 'min-h-[68vh] max-h-[75vh]' : 'min-h-[600px] xl:min-h-[680px] max-h-[760px]'
              }`}
            >
              <ReactMarkdown remarkPlugins={[remarkGfm]}>
                {draft.content || '*预览区为空*'}
              </ReactMarkdown>
            </div>
          )}
        </div>

        <div className="flex items-center justify-between pt-2">
          <div>
            {!draft.isNew && (
              <button
                type="button"
                disabled={saving || !githubConfigured}
                onClick={deletePost}
                className="px-3.5 py-2 rounded-xl text-xs font-bold text-rose-500 hover:bg-rose-500/10 disabled:opacity-40"
              >
                删除此文章
              </button>
            )}
          </div>
          <button
            type="submit"
            disabled={saving || !githubConfigured}
            className="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 disabled:opacity-45 shadow-md shadow-sky-500/20"
          >
            {saving ? '正在推送至 GitHub...' : draft.isNew ? '发布并推送 GitHub' : '保存修改至 GitHub'}
          </button>
        </div>
      </form>
    </div>
  );
}

/* ============================================================================
 * 2. 作品集可视化管理 (src/data/projects.json via GitHub Contents API)
 * ============================================================================ */
export function PortfolioPanel({ onChanged }: { onChanged: () => void }) {
  const [projects, setProjects] = useState<any[]>([]);
  const [sha, setSha] = useState('');
  const [githubConfigured, setGithubConfigured] = useState(true);
  const [saving, setSaving] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/portfolio');
    const json = await res.json();
    if (json.success) {
      setProjects(json.data ?? []);
      setSha(json.sha || '');
      setGithubConfigured(Boolean(json.githubConfigured));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const updateItem = (idx: number, patch: Record<string, any>) => {
    setProjects((prev) => prev.map((item, i) => (i === idx ? { ...item, ...patch } : item)));
  };

  const addItem = () => {
    const nextId = projects.reduce((max, p) => Math.max(max, Number(p.id) || 0), 0) + 1;
    setProjects((prev) => [
      ...prev,
      {
        id: nextId,
        title: '新作品项目',
        description: '项目一句话介绍',
        image: '/portfolio/fortune/fortune-text-360x150.png',
        tags: ['Next.js', 'TypeScript'],
        category: '前端',
        githubUrl: '',
        demoUrl: '',
        visible: true,
      },
    ]);
  };

  const saveAll = async () => {
    setSaving(true);
    try {
      const res = await fetch('/api/admin/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ sha, projects }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) throw new Error(json.error || '保存失败');
      setSha(json.data?.sha || sha);
      toast('作品集已同步至 GitHub，Vercel 正在构建更新', 'success');
      onChanged();
    } catch (err: any) {
      toast(err.message || '保存失败', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-4">
      {!githubConfigured && <GithubTokenGuide />}

      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          无需手改代码注释，点击卡片右上角即可切换「公开显示 / 隐藏归档」（子域名演示链接可填 <code className="font-mono">sub:fortune</code>）。
        </p>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={addItem}
            className="px-3.5 py-1.5 rounded-xl text-xs font-bold glass-subtle text-sky-600 dark:text-sky-300"
          >
            + 新增作品项
          </button>
          <button
            type="button"
            disabled={saving || !githubConfigured}
            onClick={saveAll}
            className="px-4 py-1.5 rounded-xl text-xs font-bold bg-sky-500 text-white hover:bg-sky-400 disabled:opacity-45"
          >
            {saving ? '同步中...' : '同步保存至 GitHub'}
          </button>
        </div>
      </div>

      <div className="space-y-3">
        {projects.map((p, idx) => (
          <div key={p.id ?? idx} className="p-4 rounded-2xl glass-subtle space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-mono text-slate-400">#{p.id}</span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => updateItem(idx, { visible: p.visible === false })}
                  className={`px-3 py-1 rounded-full text-xs font-bold ${
                    p.visible !== false
                      ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300'
                      : 'bg-slate-200/80 dark:bg-white/10 text-slate-500'
                  }`}
                >
                  {p.visible !== false ? '公开展示中' : '已隐藏归档'}
                </button>
                <button
                  type="button"
                  onClick={() => setProjects((prev) => prev.filter((_, i) => i !== idx))}
                  className="px-2.5 py-1 rounded-lg text-xs text-rose-500 hover:bg-rose-500/10"
                >
                  移除
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                value={p.title || ''}
                onChange={(e) => updateItem(idx, { title: e.target.value })}
                placeholder="作品标题"
                className="px-3 py-1.5 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
              />
              <input
                value={p.category || ''}
                onChange={(e) => updateItem(idx, { category: e.target.value })}
                placeholder="分类（如 前端 / 工具）"
                className="px-3 py-1.5 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
              />
              <input
                value={Array.isArray(p.tags) ? p.tags.join(', ') : ''}
                onChange={(e) =>
                  updateItem(idx, {
                    tags: e.target.value
                      .split(/[,，]+/)
                      .map((t) => t.trim())
                      .filter(Boolean),
                  })
                }
                placeholder="标签（逗号分隔）"
                className="px-3 py-1.5 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
              />
            </div>

            <input
              value={p.description || ''}
              onChange={(e) => updateItem(idx, { description: e.target.value })}
              placeholder="作品描述"
              className="w-full px-3 py-1.5 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
            />

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <input
                value={p.image || ''}
                onChange={(e) => updateItem(idx, { image: e.target.value })}
                placeholder="封面路径（如 /portfolio/...）"
                className="px-3 py-1.5 rounded-xl text-xs bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
              />
              <input
                value={p.demoUrl || ''}
                onChange={(e) => updateItem(idx, { demoUrl: e.target.value })}
                placeholder="演示地址（支持 sub:fortune）"
                className="px-3 py-1.5 rounded-xl text-xs bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
              />
              <input
                value={p.githubUrl || ''}
                onChange={(e) => updateItem(idx, { githubUrl: e.target.value })}
                placeholder="GitHub 仓库链接"
                className="px-3 py-1.5 rounded-xl text-xs bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
