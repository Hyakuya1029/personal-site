import Link from 'next/link';
import { notFound } from 'next/navigation';
import ReactMarkdown from 'react-markdown';
import rehypeHighlight from 'rehype-highlight';
import remarkGfm from 'remark-gfm';
import { getPostById, getAllPostIds } from '@/lib/posts';
import CommentSection from './CommentSection';
import LinkedResources from './LinkedResources';
import CodeBlock from './CodeBlock';
import ReadingEnhancer from './ReadingEnhancer';

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateStaticParams() {
  const ids = getAllPostIds();
  return ids.map((id) => ({ id }));
}

export async function generateMetadata({ params }: PageProps) {
  const { id } = await params;
  const post = getPostById(id);

  if (!post) {
    return { title: '文章未找到' };
  }

  const canonicalPath = `/blog/${encodeURIComponent(post.id)}`;

  return {
    title: post.title,
    description: post.excerpt,
    alternates: {
      canonical: canonicalPath,
    },
    openGraph: {
      type: 'article',
      title: post.title,
      description: post.excerpt,
      url: canonicalPath,
      publishedTime: post.publishedAt || undefined,
      modifiedTime: post.updatedAt || post.publishedAt || undefined,
      tags: post.tags,
    },
  };
}

export default async function PostPage({ params }: PageProps) {
  const { id } = await params;
  const post = getPostById(id);

  if (!post) {
    notFound();
  }

  return (
    <main className="min-h-screen px-4 sm:px-8 pt-6 pb-16 max-w-6xl mx-auto">
      <div className="flex justify-center gap-8">
        {/* 正文主栏 */}
        <div className="w-full max-w-4xl min-w-0">
          <nav className="mb-5 flex items-center gap-2.5 text-xs sm:text-sm">
            <Link
              href="/blog"
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full glass-card text-slate-600 dark:text-slate-300 hover:text-sky-600 dark:hover:text-sky-300 font-medium"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              返回文章列表
            </Link>
          </nav>

          <article id="post-article-content" className="glass-card rounded-3xl p-6 sm:p-10">
            <header className="mb-8 not-prose">
              <div className="flex flex-wrap gap-1.5 mb-4">
                {post.tags.map((tag) => (
                  <span
                    key={tag}
                    className="text-xs bg-sky-500/10 text-sky-700 dark:text-sky-300 border border-sky-500/15 px-2.5 py-0.5 rounded-full font-medium"
                  >
                    {tag}
                  </span>
                ))}
              </div>
              <h1 className="text-2xl sm:text-4xl font-extrabold mb-4 text-slate-900 dark:text-white leading-tight tracking-tight">
                {post.title}
              </h1>
              <div className="flex flex-wrap items-center gap-3 text-xs sm:text-sm text-slate-400 dark:text-slate-400 font-mono">
                <time>{post.publishedAt}</time>
                <span>·</span>
                <span>{post.wordCount} 字</span>
                <span>·</span>
                <span>约 {post.readingMinutes} 分钟阅读</span>
              </div>
              <hr className="mt-7 border-slate-200/70 dark:border-white/10" />
            </header>

            <div
              className="prose prose-slate md:prose-lg dark:prose-invert max-w-none
              prose-headings:tracking-tight prose-a:text-sky-600 dark:prose-a:text-sky-400
              prose-code:before:content-none prose-code:after:content-none
              prose-code:bg-slate-200/70 dark:prose-code:bg-slate-800 prose-code:px-1.5 prose-code:py-0.5 prose-code:rounded-md prose-code:font-normal
              prose-pre:bg-transparent prose-pre:p-0
            "
            >
              <ReactMarkdown
                remarkPlugins={[remarkGfm]}
                rehypePlugins={[rehypeHighlight]}
                components={{
                  pre: ({ children }) => <CodeBlock>{children}</CodeBlock>,
                }}
              >
                {post.content}
              </ReactMarkdown>
            </div>
          </article>

          <LinkedResources postId={id} />
          <CommentSection postId={id} />
        </div>

        {/* 右侧悬浮目录 + 顶部进度条 */}
        <ReadingEnhancer articleId="post-article-content" />
      </div>
    </main>
  );
}
