import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { isAdminRequest } from '@/lib/adminAuth';
import { getClientIP, getGeoFromRequest } from '@/lib/geo';
import { sendNotification } from '@/lib/notify';
import { cleanText, isValidEmail } from '@/lib/validate';
import { rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const MAX_NAME = 40;
const MAX_EMAIL = 120;
const MAX_CONTENT = 500;

/* ── GET：读取留言墙。直接读取原生 is_owner 字段，不查询 email / ip_address ── */
export async function GET() {
  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('messages')
      .select('id, name, content, country, region, created_at, is_owner')
      .order('created_at', { ascending: false });

    if (error) throw error;

    return NextResponse.json({ success: true, data: data ?? [] });
  } catch (error: any) {
    console.error('Messages GET Error:', error);
    return NextResponse.json({ success: false, error: '读取留言失败' }, { status: 500 });
  }
}

/* ── POST：贴便签（服务端校验 + 会话静默识别站长 + 限流） ── */
export async function POST(request: Request) {
  try {
    const supabase = getSupabaseAdmin();
    const ip = getClientIP(request);

    if (!rateLimit(`message:${ip}`, 5, 60_000)) {
      return NextResponse.json(
        { success: false, error: '提交太频繁了，请稍后再试' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: '请求格式不正确' }, { status: 400 });
    }

    const name = cleanText((body as any).name, MAX_NAME);
    const email = cleanText((body as any).email, MAX_EMAIL);
    const content = cleanText((body as any).content, MAX_CONTENT);

    if (!name) {
      return NextResponse.json({ success: false, error: '请填写昵称' }, { status: 400 });
    }
    if (!content) {
      return NextResponse.json({ success: false, error: '请填写留言内容' }, { status: 400 });
    }
    if (email && !isValidEmail(email)) {
      return NextResponse.json({ success: false, error: '邮箱格式不正确' }, { status: 400 });
    }

    const isOwner = isAdminRequest(request);
    const geoInfo = getGeoFromRequest(request);

    const { error } = await supabase
      .from('messages')
      .insert({
        name,
        email,
        content,
        is_owner: isOwner,
        ip_address: ip,
        country: geoInfo.country,
        region: geoInfo.region,
      });

    if (error) throw error;

    if (!isOwner) {
      await sendNotification({
        type: 'message',
        name,
        content,
        email,
        country: geoInfo.country,
        region: geoInfo.region,
      });
    }

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Messages POST Error:', error);
    return NextResponse.json({ success: false, error: '提交失败，请稍后重试' }, { status: 500 });
  }
}
