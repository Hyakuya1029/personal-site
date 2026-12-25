'use client';

import { useState } from 'react';
import Link from 'next/link';
import type { Post } from '@/lib/posts';
import FilterPill from '@/components/ui/FilterPill';

interface BlogListProps {
  posts: Post[];
  allTags: string[];
}

export default function BlogList({ posts, allTags }: BlogListProps) {
  const [activeTag, setActiveTag] = useState<string | null>(null);

  const filtered = activeTag
    ? posts.filter((p) => p.tags.includes(activeTag))
    : posts;

  return (
    <section>
      {posts.length === 0 ? (
        <div className="glass-card rounded-3xl py-16 text-center text-slate-400 dark:text-slate-500 text-sm">
          第一篇会写什么？
        </div>
      ) : (
        <>
          <div className="flex flex-wrap justify-center gap-2 mb-8">
            <FilterPill
              label="全部"
              isActive={activeTag === null}
              onClick={() => setActiveTag(null)}
            />
            {allTags.map((tag) => (
              <FilterPill
                key={tag}
                label={tag}
                isActive={activeTag === tag}
                onClick={() => setActiveTag(tag)}
              />
            ))}
          </div>

          <div className="space-y-4">
            {filtered.length === 0 ? (
              <div className="glass-card rounded-3xl py-12 text-center text-slate-400 dark:text-slate-500 text-sm">
                没有匹配的文章
              </div>
            ) : (
              filtered.map((post, i) => (
                <article
                  key={post.id}
                  className="stagger-item glass-card card-lift rounded-3xl p-6 sm:p-7"
                  style={{ animationDelay: `${i * 0.06}s` }}
                >
                  <Link href={`/blog/${post.id}`} className="block group">
                    <div className="flex items-start justify-between gap-4">
                      <h2 className="text-lg sm:text-xl font-bold text-slate-800 dark:text-slate-100 group-hover:text-sky-600 dark:group-hover:text-sky-300 transition-colors mb-2">
                        {post.title}
                      </h2>
                      <span className="w-8 h-8 rounded-full glass-subtle flex items-center justify-center text-slate-400 group-hover:text-sky-500 group-hover:translate-x-0.5 transition-all shrink-0">
                        <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                        </svg>
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300/90 mb-4 text-sm leading-relaxed">
                      {post.excerpt}
                    </p>
                    <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/60 dark:border-white/[0.07]">
                      <div className="flex items-center gap-2.5 text-xs text-slate-400 dark:text-slate-400 font-mono">
                        <time>{post.publishedAt}</time>
                        <span>·</span>
                        <span>{post.wordCount} 字</span>
                        <span>·</span>
                        <span>约 {post.readingMinutes} 分钟</span>
                      </div>
                      <div className="flex flex-wrap gap-1.5">
                        {post.tags.map((tag) => (
                          <span
                            key={tag}
                            className="text-xs bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/15 px-2.5 py-0.5 rounded-full"
                          >
                            {tag}
                          </span>
                        ))}
                      </div>
                    </div>
                  </Link>
                </article>
              ))
            )}
          </div>
        </>
      )}
    </section>
  );
}
