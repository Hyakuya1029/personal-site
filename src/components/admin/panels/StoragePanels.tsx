'use client';

import { useCallback, useEffect, useState } from 'react';
import { uploadFileToStorage } from '@/components/admin/uploadClient';
import { useToast } from '@/components/ui/ToastProvider';

function guessResourceType(fileName: string): string {
  const ext = fileName.split('.').pop()?.toLowerCase() || '';
  if (['pdf'].includes(ext)) return 'pdf';
  if (['zip', 'rar', '7z', 'tar', 'gz'].includes(ext)) return 'archive';
  if (['doc', 'docx', 'md', 'txt'].includes(ext)) return 'document';
  if (['png', 'jpg', 'jpeg', 'webp', 'svg'].includes(ext)) return 'image';
  if (['js', 'ts', 'py', 'json', 'sql'].includes(ext)) return 'code';
  return 'other';
}

/* ============================================================================
 * 1. 资源下载库（私有桶 resources 签名直传 + 数据表管理）
 * ============================================================================ */
export function ResourcesPanel({ onChanged }: { onChanged: () => void }) {
  const [items, setItems] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    title: '',
    description: '',
    storage_path: '',
    file_type: 'other',
    post_id: '',
    tags: '',
  });
  const { toast } = useToast();

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/data?module=resources');
    const json = await res.json();
    if (json.success) setItems(json.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { path } = await uploadFileToStorage('resources', file);
      const baseTitle = file.name.replace(/\.[^.]+$/, '');
      setForm((prev) => ({
        ...prev,
        title: prev.title || baseTitle,
        storage_path: path,
        file_type: guessResourceType(file.name),
      }));
      toast(`文件已直传至私有桶：${path}`, 'success');
    } catch (err: any) {
      toast(err.message || '上传失败', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const createResource = async (e: React.FormEvent) => {
    e.preventDefault();
    const tags = form.tags
      .split(/[,，]+/)
      .map((t) => t.trim())
      .filter(Boolean);
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        module: 'resources',
        action: 'create',
        payload: { ...form, tags },
      }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      toast(json.error || '创建失败', 'error');
      return;
    }
    toast('资源条目已上架', 'success');
    setForm({ title: '', description: '', storage_path: '', file_type: 'other', post_id: '', tags: '' });
    load();
    onChanged();
  };

  const deleteResource = async (item: any) => {
    const deleteFile = confirm('是否同时从私有存储桶中彻底删除对应的源文件？\n（点“确定”连同文件一起删；点“取消”则中止操作）');
    if (!deleteFile) return;
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        module: 'resources',
        action: 'delete',
        payload: { id: item.id, storage_path: item.storage_path, deleteFile: true },
      }),
    });
    const json = await res.json();
    if (json.success) {
      toast('资源与源文件已删除', 'success');
      load();
      onChanged();
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={createResource} className="p-5 rounded-3xl glass-subtle space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">📦 上传并上架新资源（最高 50MB 直传）</h4>
          <label className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-sky-500/15 text-sky-600 dark:text-sky-300 hover:bg-sky-500/25 cursor-pointer">
            {uploading ? '正在直传文件...' : '选择文件直传私有桶'}
            <input type="file" onChange={handleFileChange} disabled={uploading} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="资源名称 *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
          <input
            required
            placeholder="私有桶内路径（上传后自动填入）*"
            value={form.storage_path}
            onChange={(e) => setForm({ ...form, storage_path: e.target.value })}
            className="px-3.5 py-2 rounded-xl text-sm font-mono bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
        </div>

        <input
          placeholder="资源说明 / 用途简介"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          className="w-full px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
        />

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            placeholder="文件类型（如 pdf / archive）"
            value={form.file_type}
            onChange={(e) => setForm({ ...form, file_type: e.target.value })}
            className="px-3.5 py-2 rounded-xl text-xs bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
          <input
            placeholder="关联博客 ID（选填，自动挂载文末）"
            value={form.post_id}
            onChange={(e) => setForm({ ...form, post_id: e.target.value })}
            className="px-3.5 py-2 rounded-xl text-xs bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
          <input
            placeholder="标签（逗号分隔）"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
            className="px-3.5 py-2 rounded-xl text-xs bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
        </div>

        <button
          type="submit"
          disabled={uploading || !form.title || !form.storage_path}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-white hover:bg-sky-400 disabled:opacity-45"
        >
          保存资源条目
        </button>
      </form>

      <div className="space-y-2">
        {items.map((r) => (
          <div key={r.id} className="p-3.5 rounded-2xl glass-subtle flex items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{r.title}</div>
              <div className="text-xs text-slate-500 truncate">{r.description || '无简介'}</div>
              <div className="text-[11px] font-mono text-slate-400 mt-0.5">
                桶路径：{r.storage_path} {r.post_id ? `· 关联文章：/blog/${r.post_id}` : ''}
              </div>
            </div>
            <button
              type="button"
              onClick={() => deleteResource(r)}
              className="px-3 py-1.5 rounded-xl text-xs text-rose-500 hover:bg-rose-500/10 shrink-0"
            >
              删除
            </button>
          </div>
        ))}
        {items.length === 0 && <div className="text-xs text-slate-400 py-4 text-center">暂无资源记录</div>}
      </div>
    </div>
  );
}

/* ============================================================================
 * 2. 背景歌单管理（公共桶 music 直传 + 歌单表上下架）
 * ============================================================================ */
export function MusicPanel({ onChanged }: { onChanged: () => void }) {
  const [songs, setSongs] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({ title: '', artist: '', audio_url: '' });
  const { toast } = useToast();

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/data?module=music');
    const json = await res.json();
    if (json.success) setSongs(json.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAudioUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      const { publicUrl } = await uploadFileToStorage('music', file);
      const baseTitle = file.name.replace(/\.[^.]+$/, '');
      setForm((prev) => ({
        ...prev,
        title: prev.title || baseTitle,
        audio_url: publicUrl || '',
      }));
      toast('音频文件已直传至 music 桶', 'success');
    } catch (err: any) {
      toast(err.message || '音频上传失败', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const addSong = async (e: React.FormEvent) => {
    e.preventDefault();
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module: 'music', action: 'create', payload: form }),
    });
    const json = await res.json();
    if (!res.ok || !json.success) {
      toast(json.error || '添加失败', 'error');
      return;
    }
    toast('新曲目已加入歌单', 'success');
    setForm({ title: '', artist: '', audio_url: '' });
    load();
    onChanged();
  };

  const toggleActive = async (song: any) => {
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        module: 'music',
        action: 'update',
        payload: { id: song.id, active: !song.active },
      }),
    });
    if ((await res.json()).success) {
      toast(song.active ? '已从播放器下架' : '已重新上架', 'success');
      load();
    }
  };

  const removeSong = async (id: number) => {
    if (!confirm('确定从歌单移除这首歌？')) return;
    const res = await fetch('/api/admin/data', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ module: 'music', action: 'delete', payload: { id } }),
    });
    if ((await res.json()).success) {
      toast('已移除曲目', 'success');
      load();
      onChanged();
    }
  };

  return (
    <div className="space-y-5">
      <form onSubmit={addSong} className="p-5 rounded-3xl glass-subtle space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">🎵 上传并添加背景音乐（最高 20MB）</h4>
          <label className="px-3.5 py-1.5 rounded-xl text-xs font-bold bg-sky-500/15 text-sky-600 dark:text-sky-300 hover:bg-sky-500/25 cursor-pointer">
            {uploading ? '正在上传音频...' : '选择 MP3 / 音频文件直传'}
            <input type="file" accept="audio/*" onChange={handleAudioUpload} disabled={uploading} className="hidden" />
          </label>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <input
            required
            placeholder="歌曲名 *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
          <input
            placeholder="歌手 / 创作者"
            value={form.artist}
            onChange={(e) => setForm({ ...form, artist: e.target.value })}
            className="px-3.5 py-2 rounded-xl text-sm bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
          />
        </div>
        <input
          required
          placeholder="音频直链 URL（上传后自动填入）*"
          value={form.audio_url}
          onChange={(e) => setForm({ ...form, audio_url: e.target.value })}
          className="w-full px-3.5 py-2 rounded-xl text-xs font-mono bg-white/70 dark:bg-slate-900/60 border border-slate-200/70 dark:border-white/10"
        />
        <button
          type="submit"
          disabled={uploading || !form.title || !form.audio_url}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-white hover:bg-sky-400 disabled:opacity-45"
        >
          加入歌单
        </button>
      </form>

      <div className="space-y-2.5">
        {songs.map((s) => (
          <div key={s.id} className="p-3.5 rounded-2xl glass-subtle flex flex-wrap items-center justify-between gap-3">
            <div className="min-w-0">
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">
                {s.title} <span className="text-xs font-normal text-slate-400">{s.artist ? `— ${s.artist}` : ''}</span>
              </div>
              <audio controls preload="none" src={s.audio_url} className="h-8 mt-1.5 max-w-xs" />
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => toggleActive(s)}
                className={`px-3 py-1 rounded-lg text-xs font-bold ${
                  s.active ? 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-300' : 'bg-slate-200/70 text-slate-500'
                }`}
              >
                {s.active ? '播放中启用' : '已停用'}
              </button>
              <button
                type="button"
                onClick={() => removeSong(s.id)}
                className="px-2.5 py-1 rounded-lg text-xs text-rose-500 hover:bg-rose-500/10"
              >
                删除
              </button>
            </div>
          </div>
        ))}
        {songs.length === 0 && <div className="text-xs text-slate-400 py-4 text-center">歌单为空</div>}
      </div>
    </div>
  );
}

/* ============================================================================
 * 3. 今日状态随机表情包图库（公共桶 daily-gif）
 * ============================================================================ */
export function MemesPanel() {
  const [files, setFiles] = useState<any[]>([]);
  const [uploading, setUploading] = useState(false);
  const { toast } = useToast();

  const load = useCallback(async () => {
    const res = await fetch('/api/admin/storage?bucket=daily-gif');
    const json = await res.json();
    if (json.success) setFiles(json.data);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const list = e.target.files;
    if (!list || list.length === 0) return;
    setUploading(true);
    try {
      for (const file of Array.from(list)) {
        await uploadFileToStorage('daily-gif', file);
      }
      toast(`成功上传 ${list.length} 张表情包`, 'success');
      load();
    } catch (err: any) {
      toast(err.message || '上传失败', 'error');
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const deleteMeme = async (fileName: string) => {
    if (!confirm(`确定删除表情包 ${fileName} 吗？`)) return;
    const res = await fetch('/api/admin/storage', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ bucket: 'daily-gif', action: 'delete', fileName }),
    });
    if ((await res.json()).success) {
      toast('表情包已移除', 'success');
      load();
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-slate-500 dark:text-slate-400">
          首页个人卡片上的「💭 今日状态」会按日期从下方图库中自动抽取一张展示（支持 webp / gif / png / jpg）。
        </p>
        <label className="px-4 py-2 rounded-xl text-xs font-bold bg-sky-500 text-white hover:bg-sky-400 cursor-pointer">
          {uploading ? '正在上传...' : '+ 批量上传表情包'}
          <input
            type="file"
            multiple
            accept="image/webp,image/gif,image/png,image/jpeg"
            onChange={handleUpload}
            disabled={uploading}
            className="hidden"
          />
        </label>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {files.map((f) => (
          <div key={f.name} className="p-3 rounded-2xl glass-subtle flex flex-col justify-between gap-2">
            <div className="aspect-square rounded-xl bg-white/40 dark:bg-slate-900/40 overflow-hidden flex items-center justify-center">
              {f.publicUrl && (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={f.publicUrl} alt={f.name} className="max-h-full max-w-full object-contain" />
              )}
            </div>
            <div className="flex items-center justify-between gap-1">
              <span className="text-[11px] font-mono text-slate-500 truncate" title={f.name}>
                {f.name}
              </span>
              <button
                type="button"
                onClick={() => deleteMeme(f.name)}
                className="text-[11px] text-rose-500 hover:underline shrink-0"
              >
                删除
              </button>
            </div>
          </div>
        ))}
        {files.length === 0 && <div className="col-span-full text-xs text-slate-400 py-8 text-center">图库为空</div>}
      </div>
    </div>
  );
}
