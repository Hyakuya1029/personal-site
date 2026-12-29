import { existsSync, readdirSync, readFileSync } from 'fs';
import { join } from 'path';
import matter from 'gray-matter';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import {
  deleteGithubFile,
  getGithubFile,
  isGithubConfigured,
  listGithubDir,
  putGithubFile,
} from '@/lib/githubRepo';
import { cleanTagList, cleanText } from '@/lib/validate';

export const dynamic = 'force-dynamic';

const SLUG_RE = /^[a-zA-Z0-9][a-zA-Z0-9_-]{0,99}$/;

function todayShanghai(): string {
  return new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Shanghai' }).format(new Date());
}

function fmtDate(v: unknown): string {
  if (v instanceof Date) return v.toISOString().split('T')[0];
  const s = String(v ?? '').trim();
  return /^\d{4}-\d{2}-\d{2}/.test(s) ? s.slice(0, 10) : s;
}

function parseMarkdownPost(id: string, rawFile: string, sha?: string) {
  const { data, content } = matter(rawFile);
  return {
    id,
    sha: sha ?? '',
    title: String(data.title ?? id),
    excerpt: String(data.excerpt ?? ''),
    publishedAt: fmtDate(data.publishedAt) || todayShanghai(),
    updatedAt: fmtDate(data.updatedAt),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    published: Boolean(data.published),
    content: content.replace(/^\r?\n/, ''),
  };
}

function serializeMarkdownPost(input: {
  title: string;
  excerpt: string;
  publishedAt: string;
  updatedAt?: string;
  tags: string[];
  published: boolean;
  content: string;
}): string {
  const q = (s: string) =>
    /[:#[\]{}&*!|>'"%@`]/.test(s) || s.trim() !== s ? JSON.stringify(s) : s;
  const tagLine = `[${input.tags.map((t) => q(t)).join(', ')}]`;
  const lines = [
    '---',
    `title: ${q(input.title)}`,
    `excerpt: ${q(input.excerpt)}`,
    `publishedAt: ${input.publishedAt}`,
  ];
  if (input.updatedAt) {
    lines.push(`updatedAt: ${input.updatedAt}`);
  }
  lines.push(`tags: ${tagLine}`);
  lines.push(`published: ${input.published ? 'true' : 'false'}`);
  lines.push('---', '', input.content.replace(/\r\n/g, '\n').trimEnd(), '');
  return lines.join('\n');
}

function listLocalPostsFallback() {
  const dir = join(process.cwd(), 'posts');
  if (!existsSync(dir)) return [];
  return readdirSync(dir)
    .filter((f) => f.endsWith('.md'))
    .map((f) => {
      const id = f.replace(/\.md$/, '');
      const raw = readFileSync(join(dir, f), 'utf8');
      return parseMarkdownPost(id, raw);
    })
    .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));
}

/* GET：读取全部文章（含草稿）或单篇文章详情 */
export async function GET(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  const githubConfigured = isGithubConfigured();
  const idParam = new URL(request.url).searchParams.get('id');

  try {
    if (!githubConfigured) {
      const localList = listLocalPostsFallback();
      if (idParam) {
        const found = localList.find((p) => p.id === idParam) ?? null;
        return NextResponse.json({ success: true, githubConfigured: false, data: found });
      }
      return NextResponse.json({ success: true, githubConfigured: false, data: localList });
    }

    if (idParam) {
      if (!SLUG_RE.test(idParam)) {
        return NextResponse.json({ success: false, error: '文章 ID 格式无效' }, { status: 400 });
      }
      const file = await getGithubFile(`posts/${idParam}.md`);
      if (!file) {
        return NextResponse.json({ success: false, error: '文章不存在' }, { status: 404 });
      }
      return NextResponse.json({
        success: true,
        githubConfigured: true,
        data: parseMarkdownPost(idParam, file.content, file.sha),
      });
    }

    const entries = await listGithubDir('posts');
    const mdEntries = entries.filter((e) => e.type === 'file' && e.name.endsWith('.md'));
    const posts = await Promise.all(
      mdEntries.map(async (entry) => {
        const id = entry.name.replace(/\.md$/, '');
        const file = await getGithubFile(entry.path);
        return file ? parseMarkdownPost(id, file.content, file.sha) : null;
      })
    );

    const validPosts = posts
      .filter((p): p is NonNullable<typeof p> => p !== null)
      .sort((a, b) => b.publishedAt.localeCompare(a.publishedAt));

    return NextResponse.json({ success: true, githubConfigured: true, data: validPosts });
  } catch (error: any) {
    console.error('Admin Posts GET Error:', error);
    return NextResponse.json({ success: false, error: error?.message || '读取文章失败' }, { status: 500 });
  }
}

/* POST：保存（新建/更新）或删除文章，直接向 GitHub 提交并触发 Vercel 自动构建 */
export async function POST(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  if (!isGithubConfigured()) {
    return NextResponse.json(
      { success: false, error: '请先配置 GITHUB_TOKEN 环境变量后再在线保存文章' },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  const action = String(body?.action ?? 'save');
  const id = cleanText(body?.id, 100);

  if (!id || !SLUG_RE.test(id)) {
    return NextResponse.json(
      { success: false, error: '文章文件名（ID）仅支持英文、数字、横线与下划线' },
      { status: 400 }
    );
  }

  const filePath = `posts/${id}.md`;

  try {
    if (action === 'delete') {
      await deleteGithubFile({
        filePath,
        sha: cleanText(body?.sha, 80) || undefined,
        message: `chore(blog): remove post ${id}`,
      });
      return NextResponse.json({ success: true });
    }

    const title = cleanText(body?.title, 160);
    const excerpt = cleanText(body?.excerpt, 360);
    const publishedAt = /^\d{4}-\d{2}-\d{2}$/.test(String(body?.publishedAt ?? ''))
      ? String(body.publishedAt)
      : todayShanghai();
    const updatedAt = todayShanghai();
    const tags = cleanTagList(body?.tags, 10, 24);
    const published = body?.published !== false;
    const content = typeof body?.content === 'string' ? body.content : '';

    if (!title) {
      return NextResponse.json({ success: false, error: '请填写文章标题' }, { status: 400 });
    }

    const markdown = serializeMarkdownPost({
      title,
      excerpt,
      publishedAt,
      updatedAt,
      tags,
      published,
      content,
    });

    const result = await putGithubFile({
      filePath,
      content: markdown,
      sha: cleanText(body?.sha, 80) || undefined,
      message: `${published ? 'feat' : 'chore'}(blog): ${published ? 'publish/update' : 'draft'} ${id}`,
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Admin Posts POST Error:', error);
    return NextResponse.json({ success: false, error: error?.message || '保存文章失败' }, { status: 500 });
  }
}
