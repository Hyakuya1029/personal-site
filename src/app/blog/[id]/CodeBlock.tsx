'use client';

import { useRef, useState, isValidElement, type ReactNode } from 'react';

function extractLanguage(children: ReactNode): string {
  if (!isValidElement(children)) return '';
  const cls = String((children.props as { className?: string })?.className ?? '');
  const match = cls.match(/language-([a-z0-9_+-]+)/i);
  return match ? match[1].toLowerCase() : '';
}

export default function CodeBlock({ children }: { children?: ReactNode }) {
  const preRef = useRef<HTMLPreElement | null>(null);
  const [copied, setCopied] = useState(false);

  const lang = extractLanguage(children);

  const handleCopy = async () => {
    const codeText = preRef.current?.textContent ?? '';
    if (!codeText) return;
    try {
      await navigator.clipboard.writeText(codeText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard failures
    }
  };

  return (
    <div className="not-prose my-6 rounded-xl overflow-hidden border border-gray-800 bg-[#0d1117] shadow-lg">
      {/* 顶栏：Mac 窗口点 + 语言标签 + 一键复制 */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#161b22] border-b border-gray-800 text-xs text-gray-400 select-none">
        <div className="flex items-center gap-2">
          <span className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-rose-500/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/80" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/80" />
          </span>
          {lang && (
            <span className="ml-1.5 font-mono text-[11px] uppercase tracking-wider text-gray-400">
              {lang}
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-md hover:bg-gray-800 text-gray-300 hover:text-white transition-colors"
        >
          {copied ? (
            <>
              <svg className="w-3.5 h-3.5 text-emerald-400" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2.5}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
              </svg>
              <span className="text-emerald-400">已复制</span>
            </>
          ) : (
            <>
              <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={1.8}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M8 16H6a2 2 0 01-2-2V6a2 2 0 012-2h8a2 2 0 012 2v2m-6 12h8a2 2 0 002-2v-8a2 2 0 00-2-2h-8a2 2 0 00-2 2v8a2 2 0 002 2z" />
              </svg>
              <span>复制</span>
            </>
          )}
        </button>
      </div>

      <pre
        ref={preRef}
        className="p-4 overflow-x-auto text-sm leading-relaxed text-gray-100 font-mono m-0"
      >
        {children}
      </pre>
    </div>
  );
}
