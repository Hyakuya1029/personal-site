import { NextResponse } from 'next/server';
import { requireAdminApi } from '@/lib/adminAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

const ALLOWED_BUCKETS = ['daily-gif', 'music', 'resources'] as const;
type AllowedBucket = (typeof ALLOWED_BUCKETS)[number];

function isAllowedBucket(v: unknown): v is AllowedBucket {
  return typeof v === 'string' && (ALLOWED_BUCKETS as readonly string[]).includes(v);
}

function sanitizeStorageFileName(rawName: string): string {
  const base = rawName.trim().replace(/\\/g, '/').split('/').pop() || '';
  // 保留中英文、数字、点、横线与下划线，替换其余特殊字符
  const cleaned = base.replace(/[^\w.\-\u4e00-\u9fa5]/g, '_').replace(/\.{2,}/g, '.');
  if (!cleaned || cleaned.startsWith('.')) {
    return `file_${Date.now()}`;
  }
  return cleaned.slice(0, 140);
}

/* GET：列出指定存储桶中的文件 */
export async function GET(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  const bucket = new URL(request.url).searchParams.get('bucket');
  if (!isAllowedBucket(bucket)) {
    return NextResponse.json({ success: false, error: '无效的存储桶名称' }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase.storage.from(bucket).list('', {
      limit: 200,
      sortBy: { column: 'created_at', order: 'desc' },
    });
    if (error) throw error;

    const isPublic = bucket === 'daily-gif' || bucket === 'music';
    const files = (data ?? [])
      .filter((f) => f.id !== null && !f.name.startsWith('.'))
      .map((f) => ({
        name: f.name,
        size: Number((f.metadata as any)?.size ?? 0),
        mimetype: String((f.metadata as any)?.mimetype ?? ''),
        createdAt: f.created_at,
        publicUrl: isPublic ? supabase.storage.from(bucket).getPublicUrl(f.name).data.publicUrl : null,
      }));

    return NextResponse.json({ success: true, data: files });
  } catch (error: any) {
    console.error(`Admin Storage GET [${bucket}] Error:`, error);
    return NextResponse.json({ success: false, error: '读取存储桶列表失败' }, { status: 500 });
  }
}

/* POST：签发浏览器直传 Supabase Storage 的一次性签名上传地址（绕过 Vercel 4.5MB 请求体限制） */
export async function POST(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const bucket = body?.bucket;
  const action = String(body?.action ?? 'sign-upload');

  if (!isAllowedBucket(bucket)) {
    return NextResponse.json({ success: false, error: '无效的存储桶名称' }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();

    if (action === 'delete') {
      const fileName = String(body?.fileName ?? '').trim();
      if (!fileName || fileName.includes('..') || fileName.includes('/')) {
        return NextResponse.json({ success: false, error: '文件名不合法' }, { status: 400 });
      }
      const { error } = await supabase.storage.from(bucket).remove([fileName]);
      if (error) throw error;
      return NextResponse.json({ success: true });
    }

    const rawName = String(body?.fileName ?? '');
    if (!rawName.trim()) {
      return NextResponse.json({ success: false, error: '缺少文件名' }, { status: 400 });
    }

    const safeName = sanitizeStorageFileName(rawName);
    const { data, error } = await supabase.storage
      .from(bucket)
      .createSignedUploadUrl(safeName, { upsert: true });

    if (error || !data) throw error ?? new Error('生成上传签名失败');

    const isPublic = bucket === 'daily-gif' || bucket === 'music';
    const publicUrl = isPublic
      ? supabase.storage.from(bucket).getPublicUrl(data.path).data.publicUrl
      : null;

    return NextResponse.json({
      success: true,
      data: {
        path: data.path,
        token: data.token,
        signedUrl: data.signedUrl,
        publicUrl,
      },
    });
  } catch (error: any) {
    console.error(`Admin Storage POST [${bucket}] Error:`, error);
    return NextResponse.json({ success: false, error: error?.message || '存储桶操作失败' }, { status: 500 });
  }
}
