'use client';

import { useState, useEffect } from 'react';
import { getLocationText } from '@/lib/getLocationText';
import { formatShanghaiDate } from '@/lib/datetime';
import { loadVisitorProfile, saveVisitorProfile } from '@/lib/visitorProfile';
import { useApiData, invalidateApiCache } from '@/hooks/useApiData';
import OwnerPasswordField from '@/components/ui/OwnerPasswordField';
import OwnerBadge from '@/components/ui/OwnerBadge';
import { useToast } from '@/components/ui/ToastProvider';

interface Message {
  id: number;
  name: string;
  content: string;
  country: string;
  region: string;
  created_at: string;
  is_owner: boolean;
}

const WALL_COLORS = [
  'from-amber-50 to-yellow-100 dark:from-amber-900/30 dark:to-yellow-900/20',
  'from-sky-50 to-blue-100 dark:from-sky-900/30 dark:to-blue-900/20',
  'from-emerald-50 to-green-100 dark:from-emerald-900/30 dark:to-green-900/20',
  'from-rose-50 to-pink-100 dark:from-rose-900/30 dark:to-pink-900/20',
  'from-violet-50 to-purple-100 dark:from-violet-900/30 dark:to-purple-900/20',
  'from-orange-50 to-amber-100 dark:from-orange-900/30 dark:to-amber-900/20',
];

const BORDER_COLORS = [
  'border-amber-200 dark:border-amber-700',
  'border-sky-200 dark:border-sky-700',
  'border-emerald-200 dark:border-emerald-700',
  'border-rose-200 dark:border-rose-700',
  'border-violet-200 dark:border-violet-700',
  'border-orange-200 dark:border-orange-700',
];

const PIN_COLORS = [
  'bg-red-400',
  'bg-blue-400',
  'bg-green-400',
  'bg-yellow-400',
  'bg-purple-400',
  'bg-pink-400',
];

const ROTATIONS = [-2, 1, -1, 2, -1.5, 0.5];

export default function MessagesContent() {
  const { toast } = useToast();
  const { data, loading: isLoading, error: loadError, reload } = useApiData<Message[]>('/api/messages');
  const messages = data ?? [];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [content, setContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ownerPassword, setOwnerPassword] = useState('');

  useEffect(() => {
    const profile = loadVisitorProfile();
    if (profile.name) setName(profile.name);
    if (profile.email) setEmail(profile.email);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !content.trim()) {
      toast('请填写昵称和留言内容', 'error');
      return;
    }

    setIsSubmitting(true);
    try {
      const response = await fetch('/api/messages', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          email: email.trim(),
          content: content.trim(),
          owner_password: ownerPassword,
        }),
      });

      const result = await response.json().catch(() => null);
      if (!result?.success) throw new Error(result?.error || '提交失败');

      saveVisitorProfile({ name, email });
      setContent('');
      invalidateApiCache('/api/stats');
      invalidateApiCache('/api/messages?limit=3');
      await reload();
      toast('便签已贴上留言墙~', 'success');
    } catch (error: any) {
      toast(error?.message || '提交失败，请稍后重试', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <>
      {/* 写便签表单 */}
      <div className="mb-12 max-w-4xl mx-auto glass-card rounded-3xl p-6 md:p-8">
        <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-200 mb-4">
          写一张便签
        </h2>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                昵称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="你的名字"
                maxLength={40}
                className="glass-input"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
                邮箱
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="选填（仅站长可见）"
                maxLength={120}
                className="glass-input"
              />
            </div>
          </div>
          <div>
            <label className="block text-sm font-medium text-slate-700 dark:text-slate-300 mb-1">
              内容 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="写下你想说的话..."
              rows={3}
              maxLength={500}
              className="glass-input resize-none"
            />
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <span className="text-xs text-slate-400 dark:text-slate-500">{content.length}/500</span>
              <OwnerPasswordField value={ownerPassword} onChange={setOwnerPassword} />
            </div>
            <button
              type="submit"
              disabled={!name.trim() || !content.trim() || isSubmitting}
              className="px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:bg-slate-300 dark:disabled:bg-slate-700 text-white text-sm font-medium transition-all disabled:cursor-not-allowed hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
            >
              {isSubmitting ? '提交中...' : '贴到墙上'}
            </button>
          </div>
        </form>
      </div>

      {/* 便签墙网格 */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((k) => (
            <div
              key={k}
              className="rounded-2xl p-5 glass-card animate-pulse space-y-3 h-36"
            >
              <div className="h-4 bg-slate-200 dark:bg-slate-700 rounded w-5/6 mt-2" />
              <div className="h-4 bg-slate-200/80 dark:bg-slate-700/80 rounded w-2/3" />
              <div className="h-3 bg-slate-200/60 dark:bg-slate-700/60 rounded w-1/3 mt-auto" />
            </div>
          ))}
        </div>
      ) : loadError ? (
        <div className="text-center py-20 text-slate-400 dark:text-slate-500">
          <p className="text-lg">留言加载失败</p>
          <p className="text-sm mt-2">请刷新页面重试</p>
        </div>
      ) : messages.length === 0 ? (
        <div className="text-center py-20 text-slate-400 dark:text-slate-500">
          <p className="text-lg">墙上还没有便签</p>
          <p className="text-sm mt-2">成为第一个留言的人吧！</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {messages.map((msg, i) => {
            const location = getLocationText(msg.country, msg.region);

            return (
              <div
                key={msg.id}
                className="stagger-item"
                style={{
                  animationDelay: `${i * 0.06}s`,
                  transform: `rotate(${ROTATIONS[i % ROTATIONS.length]}deg)`,
                }}
              >
                <div
                  className={`relative bg-gradient-to-br ${WALL_COLORS[i % WALL_COLORS.length]} backdrop-blur-md rounded-2xl p-5 shadow-md border ${BORDER_COLORS[i % BORDER_COLORS.length]} transition-all duration-300 hover:shadow-xl hover:-translate-y-1 hover:rotate-0 h-full flex flex-col justify-between`}
                >
                  {/* 图钉 */}
                  <div className="absolute -top-2 left-1/2 -translate-x-1/2">
                    <div
                      className={`w-5 h-5 rounded-full ${PIN_COLORS[i % PIN_COLORS.length]} shadow-md ring-2 ring-white dark:ring-slate-700`}
                    >
                      <div className="w-2 h-2 rounded-full bg-white/60 absolute top-1 left-1" />
                    </div>
                  </div>

                  <p className="text-slate-700 dark:text-slate-200 text-sm leading-relaxed mt-2 mb-4 whitespace-pre-wrap break-words">
                    {msg.content}
                  </p>
                  <div className="flex items-center justify-between gap-2 text-xs text-slate-400 dark:text-slate-500">
                    <span className="font-medium text-slate-600 dark:text-slate-300 flex items-center gap-1.5 flex-wrap">
                      <span>— {msg.name}</span>
                      {msg.is_owner && <OwnerBadge />}
                      {location && location !== '未知' && (
                        <span className="text-emerald-600 dark:text-emerald-400 text-[10px]">
                          来自 {location}
                        </span>
                      )}
                    </span>
                    <span className="shrink-0">{formatShanghaiDate(msg.created_at)}</span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </>
  );
}
