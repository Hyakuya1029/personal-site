'use client';

import { useState } from 'react';
import { SITE_CONFIG } from '@/lib/site';
import { useToast } from '@/components/ui/ToastProvider';

export default function ApplyForm() {
  const { toast } = useToast();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const [url, setUrl] = useState('');
  const [description, setDescription] = useState('');
  const [email, setEmail] = useState('');
  const [avatar, setAvatar] = useState('');
  const [tags, setTags] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  const valid = name.trim() && url.trim() && description.trim() && email.trim();

  function reset() {
    setName('');
    setUrl('');
    setDescription('');
    setEmail('');
    setAvatar('');
    setTags('');
    setDone(false);
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!valid || submitting) return;

    setSubmitting(true);
    try {
      const res = await fetch('/api/friends/apply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: name.trim(),
          url: url.trim(),
          description: description.trim(),
          email: email.trim() || undefined,
          avatar: avatar.trim() || undefined,
          tags: tags
            .split(/[,，]/)
            .map((t) => t.trim())
            .filter(Boolean),
        }),
      });

      const data = await res.json().catch(() => null);
      if (!data?.success) throw new Error(data?.error || '提交失败');
      reset();
      setDone(true);
      toast('友链申请已提交，审核通过后展示', 'success');
    } catch (error: any) {
      toast(error?.message || '提交失败，请稍后重试', 'error');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <div className="mt-8 text-center">
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 text-white text-sm font-medium transition-all hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
        >
          申请友链
        </button>
      </div>

      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          onClick={() => {
            setOpen(false);
            reset();
          }}
        >
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" />
          <div
            className="relative glass-card rounded-3xl shadow-2xl max-w-md w-full max-h-[90vh] overflow-y-auto p-6 sm:p-7 animate-[page-in_0.2s_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <button
              type="button"
              onClick={() => {
                setOpen(false);
                reset();
              }}
              className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 dark:hover:text-gray-200 transition"
            >
              <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>

            {done ? (
              <div className="text-center py-8">
                <p className="text-sky-700 dark:text-sky-300 font-medium mb-4">
                  申请已提交，审核通过后自动显示
                </p>
                <button
                  type="button"
                  onClick={() => setDone(false)}
                  className="text-sm text-sky-500 hover:text-sky-600 underline"
                >
                  再申请一个
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-4">
                <h3 className="text-lg font-semibold text-center text-gray-700 dark:text-gray-200">
                  申请友链
                </h3>
                <p className="text-center text-xs text-gray-400 dark:text-gray-500 leading-relaxed">
                  <span className="text-red-500">*</span> 为必填项
                  <br />
                  网站链接：以「https://」开头
                  <br />
                  网站描述：精简随意即可
                  <br />
                  头像链接：图片链接，留空自动使用首字母图标
                  <br />
                  标签：多个标签用逗号分隔
                </p>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">
                    网站名称 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="text"
                    maxLength={40}
                    placeholder={`e.g. ${SITE_CONFIG.name}`}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">
                    网站链接 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="url"
                    maxLength={300}
                    placeholder={`e.g. ${SITE_CONFIG.url}`}
                    value={url}
                    onChange={(e) => setUrl(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">
                    网站描述 <span className="text-red-500">*</span>
                  </label>
                  <textarea
                    maxLength={300}
                    placeholder={`e.g. ${SITE_CONFIG.description}`}
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    rows={3}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all text-sm resize-none"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">头像链接</label>
                  <input
                    type="url"
                    maxLength={300}
                    placeholder={`e.g. ${SITE_CONFIG.avatarUrl}`}
                    value={avatar}
                    onChange={(e) => setAvatar(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">
                    联系邮箱 <span className="text-red-500">*</span>
                  </label>
                  <input
                    type="email"
                    maxLength={120}
                    placeholder={`e.g. ${SITE_CONFIG.emails[1]}`}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all text-sm"
                  />
                </div>
                <div>
                  <label className="text-sm text-gray-600 dark:text-gray-400 mb-1 block">标签</label>
                  <input
                    type="text"
                    placeholder="e.g. 技术，前端，生活，游戏"
                    value={tags}
                    onChange={(e) => setTags(e.target.value)}
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 placeholder-gray-400 dark:placeholder-gray-500 focus:outline-none focus:ring-2 focus:ring-sky-400 focus:border-transparent transition-all text-sm"
                  />
                </div>
                <button
                  type="submit"
                  disabled={!valid || submitting}
                  className="w-full px-6 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-600 disabled:bg-gray-300 dark:disabled:bg-gray-600 text-white text-sm font-medium transition-all disabled:cursor-not-allowed hover:shadow-lg hover:-translate-y-0.5 active:translate-y-0"
                >
                  {submitting ? '提交中...' : '提交申请'}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </>
  );
}
