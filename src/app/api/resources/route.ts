import { NextRequest, NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const supabase = getSupabaseAdmin();
    const postId = request.nextUrl.searchParams.get('post_id');

    // 只返回前端展示所需元数据；storage_path 不下发给浏览器，仅在下载接口内部解析签发临时链接
    let query = supabase
      .from('resources')
      .select('id, title, description, tags, file_type, post_id, created_at')
      .order('created_at', { ascending: false });

    if (postId) {
      query = query.eq('post_id', postId);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ success: true, data: data ?? [] });
  } catch (error: any) {
    console.error('Resources API Error:', error);
    return NextResponse.json({ success: false, error: '读取资源失败' }, { status: 500 });
  }
}
