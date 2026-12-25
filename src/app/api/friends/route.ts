import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

/* 已通过审核的友链，仅返回公开展示所需字段（不含 email / ip_address） */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('friend_applications')
      .select('id, name, avatar, url, description, tags')
      .eq('status', 'approved')
      .order('created_at', { ascending: true });

    if (error) throw error;

    return NextResponse.json({ success: true, data: data ?? [] });
  } catch (error: any) {
    console.error('Friends GET Error:', error);
    return NextResponse.json({ success: false, error: '读取友链失败' }, { status: 500 });
  }
}
