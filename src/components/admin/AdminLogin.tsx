'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useToast } from '@/components/ui/ToastProvider';

export default function AdminLogin({ envReady }: { envReady: boolean }) {
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const router = useRouter();
  const { toast } = useToast();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!password.trim() || loading) return;

    setLoading(true);
    try {
      const res = await fetch('/api/admin/auth', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ password }),
      });
      const json = await res.json().catch(() => null);
      if (!res.ok || !json?.success) {
        toast(json?.error || '验证失败', 'error');
        return;
      }
      toast('欢迎回来，站长', 'success');
      router.refresh();
    } catch {
      toast('网络请求失败，请重试', 'error');
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="min-h-[75vh] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md glass-card rounded-3xl p-7 sm:p-9">
        <div className="mb-6">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-sky-500/12 text-sky-600 dark:text-sky-300 border border-sky-400/25">
            🔒 站长私密控制台
          </span>
          <h1 className="text-xl sm:text-2xl font-extrabold text-slate-800 dark:text-slate-100 mt-3">
            身份验证
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            请输入管理员密码解锁工作台（默认与站长密码相同，验证后 7 天内免重复输入）
          </p>
        </div>

        {!envReady && (
          <div className="mb-5 p-3.5 rounded-2xl bg-amber-500/10 border border-amber-400/30 text-xs text-amber-700 dark:text-amber-300 leading-relaxed">
            尚未检测到完整的后台环境变量（需设置 <code className="font-mono">ADMIN_PATH_SLUG</code>、
            <code className="font-mono">ADMIN_SESSION_SECRET</code> 以及 <code className="font-mono">OWNER_PASSWORD</code> 或 <code className="font-mono">ADMIN_PASSWORD</code>）。
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1.5">
              管理密码
            </label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="输入密码..."
              autoFocus
              required
              className="w-full px-4 py-2.5 rounded-2xl text-sm glass-subtle text-slate-800 dark:text-slate-100 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-sky-400/50"
            />
          </div>

          <button
            type="submit"
            disabled={loading || !envReady}
            className="w-full py-2.5 px-4 rounded-2xl text-sm font-bold text-white bg-gradient-to-r from-sky-500 to-indigo-500 hover:from-sky-400 hover:to-indigo-400 disabled:opacity-50 transition-all shadow-md shadow-sky-500/20"
          >
            {loading ? '正在验证...' : '解锁控制台'}
          </button>
        </form>
      </div>
    </main>
  );
}
