import rawProjects from '@/data/projects.json';
import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import { getGithubFile, isGithubConfigured, putGithubFile } from '@/lib/githubRepo';
import { cleanTagList, cleanText } from '@/lib/validate';

export const dynamic = 'force-dynamic';

const PROJECTS_FILE = 'src/data/projects.json';

export async function GET(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  const githubConfigured = isGithubConfigured();
  try {
    if (!githubConfigured) {
      return NextResponse.json({ success: true, githubConfigured: false, sha: '', data: rawProjects });
    }

    const file = await getGithubFile(PROJECTS_FILE);
    if (!file) {
      return NextResponse.json({ success: true, githubConfigured: true, sha: '', data: rawProjects });
    }
    const parsed = JSON.parse(file.content);
    return NextResponse.json({
      success: true,
      githubConfigured: true,
      sha: file.sha,
      data: Array.isArray(parsed) ? parsed : [],
    });
  } catch (error: any) {
    console.error('Admin Portfolio GET Error:', error);
    return NextResponse.json({ success: false, error: error?.message || '读取作品集失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  if (!isGithubConfigured()) {
    return NextResponse.json(
      { success: false, error: '请先配置 GITHUB_TOKEN 环境变量后再保存作品集' },
      { status: 503 }
    );
  }

  const body = await request.json().catch(() => null);
  if (!Array.isArray(body?.projects)) {
    return NextResponse.json({ success: false, error: '作品集数据格式无效' }, { status: 400 });
  }

  try {
    const normalized = body.projects.map((item: any, index: number) => ({
      id: Number.isFinite(Number(item?.id)) ? Number(item.id) : index + 1,
      title: cleanText(item?.title, 80) || `未命名作品 ${index + 1}`,
      description: cleanText(item?.description, 300),
      image: cleanText(item?.image, 300),
      tags: cleanTagList(item?.tags, 10, 24),
      category: cleanText(item?.category, 40) || '其他',
      ...(cleanText(item?.githubUrl, 300) ? { githubUrl: cleanText(item.githubUrl, 300) } : {}),
      ...(cleanText(item?.demoUrl, 300) ? { demoUrl: cleanText(item.demoUrl, 300) } : {}),
      visible: item?.visible !== false,
    }));

    const content = JSON.stringify(normalized, null, 2) + '\n';
    const result = await putGithubFile({
      filePath: PROJECTS_FILE,
      content,
      sha: cleanText(body?.sha, 80) || undefined,
      message: 'chore(portfolio): update projects.json via admin console',
    });

    return NextResponse.json({ success: true, data: result });
  } catch (error: any) {
    console.error('Admin Portfolio POST Error:', error);
    return NextResponse.json({ success: false, error: error?.message || '保存作品集失败' }, { status: 500 });
  }
}
