import type { Metadata } from 'next';
import { getAllPosts } from '@/lib/posts';
import BlogList from './BlogList';

export const metadata: Metadata = {
  title: '博客',
  description: '记录生活，分享技术思考与学习心得',
};

export default function BlogPage() {
  const posts = getAllPosts();
  const allTags = Array.from(new Set(posts.flatMap((p) => p.tags)));

  return (
    <main className="min-h-screen px-4 sm:px-8 pt-8 pb-16 max-w-5xl mx-auto">
      <header className="mb-10 text-center">
        <h1 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-slate-900 dark:text-white mb-3">
          博客
        </h1>
        <p className="text-sm sm:text-base text-slate-500 dark:text-slate-400">
          记录生活，分享思考
        </p>
      </header>
      <BlogList posts={posts} allTags={allTags} />
    </main>
  );
}
