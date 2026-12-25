import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';

export const dynamic = 'force-dynamic';

const LOCATIONS = ['banner', 'card'] as const;
type Location = (typeof LOCATIONS)[number];

export async function GET(request: Request) {
  try {
    const supabase = getSupabaseAdmin();
    const raw = new URL(request.url).searchParams.get('location');

    let query = supabase
      .from('announcements')
      .select('id, content, location')
      .eq('active', true)
      .order('created_at', { ascending: false });

    if (raw) {
      if (!LOCATIONS.includes(raw as Location)) {
        return NextResponse.json(
          { success: false, error: 'location 必须是 banner 或 card' },
          { status: 400 }
        );
      }
      query = query.in('location', [raw, 'both']);
    }

    const { data, error } = await query;

    if (error) throw error;

    return NextResponse.json({ success: true, data: data ?? [] });
  } catch (error: any) {
    console.error('Announcements GET Error:', error);
    return NextResponse.json({ success: false, error: '读取公告失败' }, { status: 500 });
  }
}
