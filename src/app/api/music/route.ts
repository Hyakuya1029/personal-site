import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

/* 启用的歌曲列表（audio_url 指向 Supabase Storage 公共桶） */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('music')
      .select('title, artist, audio_url')
      .eq('active', true)
      .order('created_at', { ascending: true });

    if (error) throw error;

    return NextResponse.json({ success: true, data: data ?? [] });
  } catch (error: any) {
    console.error('Music GET Error:', error);
    return NextResponse.json({ success: false, error: '读取歌单失败' }, { status: 500 });
  }
}
