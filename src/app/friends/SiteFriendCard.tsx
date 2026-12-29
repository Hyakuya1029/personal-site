'use client';

import { SITE_CONFIG } from '@/lib/site';
import { useToast } from '@/components/ui/ToastProvider';

const FIELDS = [
  { label: '网站名称', value: SITE_CONFIG.name },
  { label: '网站链接', value: SITE_CONFIG.url },
  // { label: '头像链接', value: SITE_CONFIG.avatarUrl },
  // { label: '网站简介', value: SITE_CONFIG.description },
] as const;

export default function SiteFriendCard() {
  const { toast } = useToast();

  const copyText = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      toast(`已复制${label}`, 'success');
    } catch {
      toast('复制失败，请手动选中复制', 'error');
    }
  };

  const copyAll = () => {
    const formatted = FIELDS.map((f) => `${f.label}：${f.value}`).join('\n');
    copyText(formatted, '本站全部友链信息');
  };

  return (
    <div className="mt-12 max-w-2xl mx-auto glass-card rounded-3xl p-6 sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div>
          <h3 className="text-base font-semibold text-gray-800 dark:text-gray-100">
            本站友链信息
          </h3>
          <p className="text-xs text-gray-400 dark:text-gray-500 mt-0.5">
            欢迎互换友链，点击任意一项即可快速复制
          </p>
        </div>
        <button
          type="button"
          onClick={copyAll}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-sky-50 dark:bg-sky-900/35 text-sky-600 dark:text-sky-300 hover:bg-sky-100 dark:hover:bg-sky-900/55 transition-colors"
        >
          <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
          </svg>
          一键复制全部
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
        {FIELDS.map((item) => (
          <button
            key={item.label}
            type="button"
            onClick={() => copyText(item.value, item.label)}
            title={`点击复制：${item.value}`}
            className="text-left group p-3.5 rounded-2xl glass-subtle hover:border-sky-400/45 transition-all"
          >
            <div className="flex items-center justify-between text-[11px] text-gray-400 dark:text-gray-500 mb-0.5">
              <span>{item.label}</span>
              <span className="opacity-0 group-hover:opacity-100 text-sky-500 transition-opacity">
                点击复制
              </span>
            </div>
            <div className="text-xs font-medium text-gray-700 dark:text-gray-200 truncate">
              {item.value}
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}
