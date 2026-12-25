import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { getClientIP } from '@/lib/geo';
import { rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const BUCKET = 'resources';
const SIGNED_URL_EXPIRES_SECONDS = 60;

function isSafeStoragePath(p: string): boolean {
  if (!p || p.length > 300) return false;
  if (p.startsWith('/') || p.includes('..') || p.includes('\\') || p.includes('://')) return false;
  return true;
}

function buildDownloadFilename(title: string, fileType: string, storagePath: string): string {
  const baseName = storagePath.split('/').pop() || '';
  const extFromType = fileType && fileType !== 'other' ? `.${fileType.replace(/^\./, '')}` : '';
  const extFromPath = baseName.includes('.') ? `.${baseName.split('.').pop()}` : '';
  const ext = extFromType || extFromPath;

  const cleanTitle = title.trim() || baseName || 'download';
  if (ext && !cleanTitle.toLowerCase().endsWith(ext.toLowerCase())) {
    return `${cleanTitle}${ext}`;
  }
  return cleanTitle;
}

/*
 * 安全下载接口（修复 SSRF 与 Vercel 流量代理放大风险）：
 *   不再由 Vercel 服务端 fetch 任意外部 URL 并流式中转，
 *   而是针对私有存储桶 resources 内的受控对象生成 60 秒有效期的临时签名下载链接，
 *   直接 302 跳转至 Supabase Storage CDN 直连下载。
 */
export async function GET(request: NextRequest) {
  try {
    const ip = getClientIP(request);
    if (!rateLimit(`download:${ip}`, 20, 60_000)) {
      return NextResponse.json(
        { success: false, error: '下载请求过于频繁，请稍后再试' },
        { status: 429 }
      );
    }

    const idRaw = request.nextUrl.searchParams.get('id') || '';
    if (!/^\d+$/.test(idRaw)) {
      return NextResponse.json({ success: false, error: '无效的资源 ID' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('resources')
      .select('storage_path, title, file_type')
      .eq('id', Number(idRaw))
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ success: false, error: '资源不存在' }, { status: 404 });
    }

    if (!isSafeStoragePath(data.storage_path)) {
      console.error('非法 storage_path:', data.storage_path);
      return NextResponse.json({ success: false, error: '资源路径配置异常' }, { status: 500 });
    }

    const fileName = buildDownloadFilename(data.title, data.file_type, data.storage_path);

    const { data: signed, error: signErr } = await supabase.storage
      .from(BUCKET)
      .createSignedUrl(data.storage_path, SIGNED_URL_EXPIRES_SECONDS);

    if (signErr || !signed?.signedUrl) {
      console.error('签发下载链接失败:', signErr);
      return NextResponse.json({ success: false, error: '生成下载链接失败' }, { status: 502 });
    }

    // 手动附加 download 查询参数，避免 @supabase/supabase-js 对中文文件名二次 URL 编码
    const redirectUrl = new URL(signed.signedUrl);
    redirectUrl.searchParams.set('download', fileName);

    return NextResponse.redirect(redirectUrl.toString(), {
      status: 302,
      headers: {
        // 临时签名有效期仅 60 秒，严禁缓存 302 重定向以免后续访客拿到过期令牌
        'Cache-Control': 'private, no-store, max-age=0',
      },
    });
  } catch (error: any) {
    console.error('Download API Error:', error);
    return NextResponse.json({ success: false, error: '文件下载失败' }, { status: 500 });
  }
}
