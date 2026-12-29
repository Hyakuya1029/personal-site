export type StorageBucketName = 'daily-gif' | 'music' | 'resources';

export interface UploadedStorageFile {
  path: string;
  publicUrl: string | null;
}

/**
 * 浏览器直传大文件至 Supabase Storage：
 *   1. 先向本服务端请求 60 秒一次性签名上传链接
 *   2. 浏览器直接 PUT 至 Supabase Storage，绕过 Vercel Serverless 4.5MB 请求体限制
 */
export async function uploadFileToStorage(
  bucket: StorageBucketName,
  file: File
): Promise<UploadedStorageFile> {
  const signRes = await fetch('/api/admin/storage', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      bucket,
      action: 'sign-upload',
      fileName: file.name,
    }),
  });

  const signJson = await signRes.json().catch(() => null);
  if (!signRes.ok || !signJson?.success) {
    throw new Error(signJson?.error || '获取上传签名失败');
  }

  const { signedUrl, path, publicUrl } = signJson.data as {
    signedUrl: string;
    path: string;
    publicUrl: string | null;
  };

  const formData = new FormData();
  formData.append('cacheControl', '3600');
  formData.append('', file);

  const putRes = await fetch(signedUrl, {
    method: 'PUT',
    headers: { 'x-upsert': 'true' },
    body: formData,
  });

  if (!putRes.ok) {
    const errText = await putRes.text().catch(() => '');
    throw new Error(`上传至存储桶失败 (${putRes.status}) ${errText.slice(0, 120)}`);
  }

  return { path, publicUrl };
}
