'use client';

import { useState, useEffect } from 'react';
import { getLocationText } from '@/lib/getLocationText';
import { formatShanghaiDateTime } from '@/lib/datetime';
import { loadVisitorProfile, saveVisitorProfile } from '@/lib/visitorProfile';
import { useApiData, invalidateApiCache } from '@/hooks/useApiData';
import OwnerPasswordField from '@/components/ui/OwnerPasswordField';
import OwnerBadge from '@/components/ui/OwnerBadge';
import { useToast } from '@/components/ui/ToastProvider';

interface Comment {
  id: string;
  post_id: string;
  name: string;
  content: string;
  created_at: string;
  parent_id: string | null;
  country: string;
  region: string;
  is_owner: boolean;
}

interface CommentSectionProps {
  postId: string;
}

export default function CommentSection({ postId }: CommentSectionProps) {
  const { toast } = useToast();
  const apiUrl = `/api/comments?post_id=${encodeURIComponent(postId)}`;
  const { data, loading: isLoading, error: loadError, reload } = useApiData<Comment[]>(apiUrl);
  const comments = data ?? [];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [content, setContent] = useState('');
  const [replyTo, setReplyTo] = useState<{ id: string; name: string } | null>(null);
  const [replyName, setReplyName] = useState('');
  const [replyEmail, setReplyEmail] = useState('');
  const [replyContent, setReplyContent] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [ownerPassword, setOwnerPassword] = useState('');
  const [replyOwnerPassword, setReplyOwnerPassword] = useState('');

  // 自动回填上次保存的访客昵称与邮箱
  useEffect(() => {
    const profile = loadVisitorProfile();
    if (profile.name) {
      setName(profile.name);
      setReplyName(profile.name);
    }
    if (profile.email) {
      setEmail(profile.email);
      setReplyEmail(profile.email);
    }
  }, []);

  const handleSubmit = async (e: React.FormEvent, isReply: boolean = false) => {
    e.preventDefault();

    const submitName = isReply ? replyName : name;
    const submitEmail = isReply ? replyEmail : email;
    const submitContent = isReply ? replyContent : content;

    if (!submitName.trim() || !submitContent.trim()) {
      toast('请填写昵称和评论内容', 'error');
      return;
    }

    setIsSubmitting(true);

    try {
      const commentData: Record<string, unknown> = {
        post_id: postId,
        name: submitName.trim(),
        email: submitEmail.trim(),
        content: submitContent.trim(),
        owner_password: isReply ? replyOwnerPassword : ownerPassword,
      };

      if (isReply && replyTo) {
        commentData.parent_id = replyTo.id;
      }

      const response = await fetch('/api/comments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(commentData),
      });

      const result = await response.json().catch(() => null);
      if (!result?.success) {
        throw new Error(result?.error || '提交失败');
      }

      saveVisitorProfile({ name: submitName, email: submitEmail });
      setName(submitName.trim());
      setEmail(submitEmail.trim());
      setReplyName(submitName.trim());
      setReplyEmail(submitEmail.trim());

      if (isReply) {
        setReplyContent('');
        setReplyTo(null);
      } else {
        setContent('');
      }

      invalidateApiCache('/api/stats');
      await reload();
      toast(isReply ? '回复已发布' : '评论已发表', 'success');
    } catch (error: any) {
      toast(error?.message || '提交失败，请稍后重试', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = (comment: { id: string; name: string }) => {
    const profile = loadVisitorProfile();
    setReplyTo(comment);
    setReplyName(name || profile.name);
    setReplyEmail(email || profile.email);
    setReplyContent('');
    setTimeout(() => {
      const replyForm = document.getElementById('reply-form');
      if (replyForm) {
        replyForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        const textarea = replyForm.querySelector('textarea');
        const firstInput = replyForm.querySelector('input');
        if ((name || profile.name) && textarea) textarea.focus();
        else if (firstInput) firstInput.focus();
      }
    }, 100);
  };

  const cancelReply = () => {
    setReplyTo(null);
    setReplyContent('');
  };

  const getReplies = (parentId: string) => comments.filter((c) => c.parent_id === parentId);
  const repliedComment = replyTo ? comments.find((c) => c.id === replyTo.id) : null;
  const topLevelComments = comments.filter((c) => !c.parent_id);

  return (
    <section className="mt-6 glass-card rounded-3xl p-6 sm:p-8">
      <h2 className="text-xl font-bold mb-6 text-slate-800 dark:text-slate-100">
        评论交流 ({comments.length})
      </h2>

      {/* 回复表单 */}
      {replyTo && (
        <div
          id="reply-form"
          className="mb-6 p-4 md:p-6 bg-gradient-to-r from-sky-50 to-sky-100/80 dark:from-sky-950/50 dark:to-gray-800 border border-sky-300 dark:border-sky-700/80 rounded-2xl shadow-lg"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <svg className="w-5 h-5 text-sky-600 dark:text-sky-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 10h10a8 8 0 018 8v2M3 10l6 6m-6-6l6-6" />
              </svg>
              <span className="text-sky-700 dark:text-sky-300 font-semibold">回复 @{replyTo.name}</span>
            </div>
            <button
              type="button"
              onClick={cancelReply}
              className="text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-200/60 dark:hover:bg-gray-700 px-3 py-1 rounded-lg transition flex items-center gap-1 text-sm"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
              取消回复
            </button>
          </div>

          {repliedComment && (
            <div className="mb-4 p-3 bg-white/90 dark:bg-gray-800/90 border border-gray-200 dark:border-gray-700 rounded-xl">
              <div className="text-xs text-gray-500 dark:text-gray-400 mb-1">
                <span className="font-medium text-gray-700 dark:text-gray-200">{repliedComment.name}</span> 的评论：
              </div>
              <div className="text-sm text-gray-600 dark:text-gray-300 line-clamp-2">
                {repliedComment.content}
              </div>
            </div>
          )}

          <form onSubmit={(e) => handleSubmit(e, true)} className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  昵称 <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={replyName}
                  maxLength={40}
                  onChange={(e) => setReplyName(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none transition text-sm"
                  placeholder="你的名字"
                  required
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                  邮箱
                </label>
                <input
                  type="email"
                  value={replyEmail}
                  maxLength={120}
                  onChange={(e) => setReplyEmail(e.target.value)}
                  className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none transition text-sm"
                  placeholder="选填（不会公开展示）"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                回复内容 <span className="text-red-500">*</span>
              </label>
              <textarea
                value={replyContent}
                maxLength={1000}
                onChange={(e) => setReplyContent(e.target.value)}
                rows={3}
                className="w-full px-4 py-2 border border-gray-300 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-sky-500 focus:border-transparent outline-none transition resize-none text-sm"
                placeholder={`回复 @${replyTo.name}...`}
                required
              />
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400 dark:text-gray-500">{replyContent.length}/1000</span>
                <OwnerPasswordField value={replyOwnerPassword} onChange={setReplyOwnerPassword} />
              </div>
              <button
                type="submit"
                disabled={isSubmitting}
                className="px-6 py-2 bg-sky-500 hover:bg-sky-600 text-white text-sm font-medium rounded-xl disabled:bg-sky-400 disabled:cursor-not-allowed transition"
              >
                {isSubmitting ? '提交中...' : '提交回复'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* 主评论表单 */}
      {!replyTo && (
        <form
          onSubmit={(e) => handleSubmit(e, false)}
          className="mb-8 p-5 rounded-2xl glass-subtle"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                昵称 <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={name}
                maxLength={40}
                onChange={(e) => setName(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-sky-400 focus:border-transparent outline-none transition text-sm"
                placeholder="你的名字"
                required
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
                邮箱
              </label>
              <input
                type="email"
                value={email}
                maxLength={120}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-sky-400 focus:border-transparent outline-none transition text-sm"
                placeholder="选填（仅站长可见）"
              />
            </div>
          </div>
          <div className="mb-4">
            <label className="block text-sm font-medium text-gray-700 dark:text-gray-300 mb-1">
              评论内容 <span className="text-red-500">*</span>
            </label>
            <textarea
              value={content}
              maxLength={1000}
              onChange={(e) => setContent(e.target.value)}
              rows={4}
              className="w-full px-4 py-2.5 border border-gray-200 dark:border-gray-600 bg-gray-50 dark:bg-gray-700 text-gray-900 dark:text-gray-100 rounded-xl focus:ring-2 focus:ring-sky-400 focus:border-transparent outline-none transition resize-none text-sm"
              placeholder="写下你的想法..."
              required
            />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400 dark:text-gray-500">{content.length}/1000</span>
              <OwnerPasswordField value={ownerPassword} onChange={setOwnerPassword} />
            </div>
            <button
              type="submit"
              disabled={isSubmitting || !name.trim() || !content.trim()}
              className="px-6 py-2.5 bg-sky-500 hover:bg-sky-600 text-white text-sm font-medium rounded-xl disabled:bg-gray-300 dark:disabled:bg-gray-600 disabled:cursor-not-allowed transition"
            >
              {isSubmitting ? '提交中...' : '发表评论'}
            </button>
          </div>
        </form>
      )}

      {/* 评论列表 */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="space-y-3">
            {[1, 2].map((k) => (
              <div
                key={k}
                className="p-4 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-xl animate-pulse flex gap-3"
              >
                <div className="w-10 h-10 rounded-full bg-gray-200 dark:bg-gray-700 shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 dark:bg-gray-700 rounded w-32" />
                  <div className="h-3.5 bg-gray-200/80 dark:bg-gray-700/70 rounded w-3/4" />
                </div>
              </div>
            ))}
          </div>
        ) : loadError ? (
          <div className="text-center py-8 text-gray-500 dark:text-gray-400 text-sm">
            评论加载失败，请刷新页面重试
          </div>
        ) : topLevelComments.length === 0 ? (
          <div className="text-center py-10 text-gray-400 dark:text-gray-500 text-sm">
            暂无评论，快来发表第一条评论吧！
          </div>
        ) : (
          topLevelComments.map((comment) => {
            const loc = getLocationText(comment.country, comment.region);
            return (
              <div key={comment.id} className="space-y-3">
                {/* 主评论 */}
                <div className="p-4 bg-white dark:bg-gray-800 border border-gray-200/80 dark:border-gray-700 rounded-xl hover:shadow-md transition">
                  <div className="flex items-start gap-3">
                    <div className="w-10 h-10 rounded-full bg-gradient-to-br from-sky-500 to-purple-600 flex items-center justify-center text-white font-bold shrink-0">
                      {comment.name.charAt(0)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <h4 className="font-semibold text-gray-800 dark:text-gray-200">{comment.name}</h4>
                        {comment.is_owner && <OwnerBadge />}
                        {loc && loc !== '未知' && (
                          <span className="text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full">
                            来自 {loc}
                          </span>
                        )}
                        <span className="text-xs text-gray-400 dark:text-gray-500">
                          {formatShanghaiDateTime(comment.created_at)}
                        </span>
                      </div>
                      <p className="text-gray-700 dark:text-gray-300 mt-1.5 whitespace-pre-wrap break-words leading-relaxed">
                        {comment.content}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleReply({ id: comment.id, name: comment.name })}
                        className="text-xs font-medium text-sky-600 dark:text-sky-400 hover:text-sky-700 dark:hover:text-sky-300 mt-2"
                      >
                        回复
                      </button>
                    </div>
                  </div>
                </div>

                {/* 回复列表 */}
                {getReplies(comment.id).length > 0 && (
                  <div className="ml-4 md:ml-8 space-y-3 pl-3 md:pl-4 border-l-2 border-gray-200 dark:border-gray-700">
                    {getReplies(comment.id).map((reply) => {
                      const replyLoc = getLocationText(reply.country, reply.region);
                      return (
                        <div
                          key={reply.id}
                          className="p-4 bg-gray-50 dark:bg-gray-800/60 border border-gray-200/80 dark:border-gray-700 rounded-xl"
                        >
                          <div className="flex items-start gap-3">
                            <div className="w-8 h-8 rounded-full bg-gradient-to-br from-emerald-500 to-teal-600 flex items-center justify-center text-white font-bold text-sm shrink-0">
                              {reply.name.charAt(0)}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <h4 className="font-semibold text-gray-800 dark:text-gray-200 text-sm">
                                  {reply.name}
                                </h4>
                                {reply.is_owner && <OwnerBadge />}
                                {replyLoc && replyLoc !== '未知' && (
                                  <span className="text-xs text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/50 px-2 py-0.5 rounded-full">
                                    来自 {replyLoc}
                                  </span>
                                )}
                                <span className="text-xs text-gray-400 dark:text-gray-500">
                                  {formatShanghaiDateTime(reply.created_at)}
                                </span>
                              </div>
                              <p className="text-gray-700 dark:text-gray-300 mt-1 text-sm whitespace-pre-wrap break-words leading-relaxed">
                                {reply.content}
                              </p>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })
        )}
      </div>
    </section>
  );
}
