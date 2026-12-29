/*
 * GitHub 仓库文件读写客户端（路线 A：在线管理 Markdown 博客与作品集 JSON）。
 *
 * 仅在服务端运行，所需环境变量：
 *   - GITHUB_TOKEN : 仅授权本仓库 Contents: Read & Write 的 Fine-grained Personal Access Token
 *   - GITHUB_REPO  : 可选，默认 "Hyakuya1029/personal-site"
 *   - GITHUB_BRANCH: 可选，默认 "master"
 */

const DEFAULT_REPO = 'Hyakuya1029/personal-site';
const DEFAULT_BRANCH = 'master';

function getGithubConfig() {
  const token = (process.env.GITHUB_TOKEN ?? '').trim();
  const repo = (process.env.GITHUB_REPO ?? DEFAULT_REPO).trim();
  const branch = (process.env.GITHUB_BRANCH ?? DEFAULT_BRANCH).trim();
  return { token, repo, branch, configured: Boolean(token) };
}

function ghHeaders(token: string): Record<string, string> {
  return {
    Authorization: `Bearer ${token}`,
    Accept: 'application/vnd.github+json',
    'X-GitHub-Api-Version': '2022-11-28',
    'User-Agent': 'hyakuya-personal-site-admin',
  };
}

function encodeRepoPath(filePath: string): string {
  return filePath
    .replace(/^\/+/, '')
    .split('/')
    .map((seg) => encodeURIComponent(seg))
    .join('/');
}

interface GithubDirEntry {
  name: string;
  path: string;
  sha: string;
  size: number;
  type: 'file' | 'dir';
}

export function isGithubConfigured(): boolean {
  return getGithubConfig().configured;
}

export async function listGithubDir(dirPath: string): Promise<GithubDirEntry[]> {
  const { token, repo, branch, configured } = getGithubConfig();
  if (!configured) throw new Error('尚未配置 GITHUB_TOKEN');

  const url = `https://api.github.com/repos/${repo}/contents/${encodeRepoPath(dirPath)}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: ghHeaders(token), cache: 'no-store' });
  if (res.status === 404) return [];
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub 读取目录失败 (${res.status}): ${errText.slice(0, 160)}`);
  }

  const json = await res.json();
  if (!Array.isArray(json)) return [];
  return json.map((item: any) => ({
    name: String(item.name),
    path: String(item.path),
    sha: String(item.sha),
    size: Number(item.size ?? 0),
    type: item.type === 'dir' ? 'dir' : 'file',
  }));
}

export async function getGithubFile(filePath: string): Promise<{ content: string; sha: string } | null> {
  const { token, repo, branch, configured } = getGithubConfig();
  if (!configured) throw new Error('尚未配置 GITHUB_TOKEN');

  const url = `https://api.github.com/repos/${repo}/contents/${encodeRepoPath(filePath)}?ref=${encodeURIComponent(branch)}`;
  const res = await fetch(url, { headers: ghHeaders(token), cache: 'no-store' });
  if (res.status === 404) return null;
  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub 读取文件失败 (${res.status}): ${errText.slice(0, 160)}`);
  }

  const json = await res.json();
  const base64 = String(json.content ?? '').replace(/\s+/g, '');
  const content = Buffer.from(base64, 'base64').toString('utf8');
  return { content, sha: String(json.sha) };
}

export async function putGithubFile(params: {
  filePath: string;
  content: string;
  message: string;
  sha?: string;
}): Promise<{ sha: string; commitUrl: string }> {
  const { token, repo, branch, configured } = getGithubConfig();
  if (!configured) throw new Error('尚未配置 GITHUB_TOKEN 环境变量');

  let targetSha = params.sha;
  if (!targetSha) {
    const existing = await getGithubFile(params.filePath);
    if (existing) targetSha = existing.sha;
  }

  const url = `https://api.github.com/repos/${repo}/contents/${encodeRepoPath(params.filePath)}`;
  const body: Record<string, unknown> = {
    message: params.message,
    content: Buffer.from(params.content, 'utf8').toString('base64'),
    branch,
  };
  if (targetSha) body.sha = targetSha;

  const res = await fetch(url, {
    method: 'PUT',
    headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub 提交失败 (${res.status}): ${errText.slice(0, 200)}`);
  }

  const json = await res.json();
  return {
    sha: String(json?.content?.sha ?? ''),
    commitUrl: String(json?.commit?.html_url ?? ''),
  };
}

export async function deleteGithubFile(params: {
  filePath: string;
  message: string;
  sha?: string;
}): Promise<void> {
  const { token, repo, branch, configured } = getGithubConfig();
  if (!configured) throw new Error('尚未配置 GITHUB_TOKEN 环境变量');

  let targetSha = params.sha;
  if (!targetSha) {
    const existing = await getGithubFile(params.filePath);
    if (!existing) return;
    targetSha = existing.sha;
  }

  const url = `https://api.github.com/repos/${repo}/contents/${encodeRepoPath(params.filePath)}`;
  const res = await fetch(url, {
    method: 'DELETE',
    headers: { ...ghHeaders(token), 'Content-Type': 'application/json' },
    body: JSON.stringify({
      message: params.message,
      sha: targetSha,
      branch,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`GitHub 删除文件失败 (${res.status}): ${errText.slice(0, 200)}`);
  }
}
