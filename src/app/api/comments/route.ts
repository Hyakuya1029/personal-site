import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { getClientIP, getGeoFromRequest } from '@/lib/geo';
import { sendNotification } from '@/lib/notify';
import { isOwnerEmail, verifyAndResolveStoredEmail } from '@/lib/owner';
import { getPostById } from '@/lib/posts';
import { cleanText, isValidEmail } from '@/lib/validate';
import { rateLimit } from '@/lib/rateLimit';

export const dynamic = 'force-dynamic';

const MAX_NAME = 40;
const MAX_EMAIL = 120;
const MAX_CONTENT = 1000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/* ── GET：读取评论。只下发安全字段，email / ip_address 永不离开服务端 ── */
export async function GET(request: Request) {
  try {
    const supabase = getSupabaseAdmin();
    const postId = new URL(request.url).searchParams.get('post_id');
    if (!postId) {
      return NextResponse.json({ success: false, error: '缺少 post_id 参数' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('comments')
      .select('id, post_id, name, content, created_at, parent_id, country, region, email')
      .eq('post_id', postId)
      .order('created_at', { ascending: false });

    if (error) throw error;

    const ownerCache = new Map<string, boolean>();
    const comments: Record<string, unknown>[] = [];

    for (const row of (data ?? []) as Record<string, any>[]) {
      const { email, ...safe } = row;
      const key = String(email ?? '').trim().toLowerCase();
      if (!ownerCache.has(key)) ownerCache.set(key, isOwnerEmail(key));
      comments.push({ ...safe, is_owner: ownerCache.get(key) === true });
    }

    return NextResponse.json({ success: true, data: comments });
  } catch (error: any) {
    console.error('Comments GET Error:', error);
    return NextResponse.json({ success: false, error: '读取评论失败' }, { status: 500 });
  }
}

/* ── POST：提交评论（存在性校验 + 密码防爆破 + 限流） ── */
export async function POST(request: Request) {
  try {
    const supabase = getSupabaseAdmin();
    const ip = getClientIP(request);

    if (!rateLimit(`comment:${ip}`, 5, 60_000)) {
      return NextResponse.json(
        { success: false, error: '提交太频繁了，请稍后再试' },
        { status: 429 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: '请求格式不正确' }, { status: 400 });
    }

    const postId = cleanText((body as any).post_id, 120);
    const name = cleanText((body as any).name, MAX_NAME);
    const email = cleanText((body as any).email, MAX_EMAIL);
    const content = cleanText((body as any).content, MAX_CONTENT);
    const parentId = cleanText((body as any).parent_id, 64);
    const ownerPassword = cleanText((body as any).owner_password, 200);

    if (!postId || !getPostById(postId)) {
      return NextResponse.json({ success: false, error: '文章不存在或未发布' }, { status: 404 });
    }
    if (!name) {
      return NextResponse.json({ success: false, error: '请填写昵称' }, { status: 400 });
    }
    if (!content) {
      return NextResponse.json({ success: false, error: '请填写评论内容' }, { status: 400 });
    }
    if (email && !isValidEmail(email)) {
      return NextResponse.json({ success: false, error: '邮箱格式不正确' }, { status: 400 });
    }

    // 站长密码校验：填写了错误密码时直接拒绝并计入严厉的密码试错限流（15 分钟最多 5 次）
    const ownerCheck = verifyAndResolveStoredEmail(email, ownerPassword);
    if (!ownerCheck.ok) {
      if (!rateLimit(`owner_fail:${ip}`, 5, 15 * 60_000)) {
        return NextResponse.json(
          { success: false, error: '密码错误次数过多，请 15 分钟后再试' },
          { status: 429 }
        );
      }
      return NextResponse.json({ success: false, error: ownerCheck.error }, { status: 403 });
    }

    // 回复评论校验：确保父评论存在、属于同一篇文章且为一级评论（避免产生不可见的幽灵三级回复）
    if (parentId) {
      if (!UUID_RE.test(parentId)) {
        return NextResponse.json({ success: false, error: '回复目标无效' }, { status: 400 });
      }
      const { data: parent, error: parentErr } = await supabase
        .from('comments')
        .select('id, post_id, parent_id')
        .eq('id', parentId)
        .maybeSingle();

      if (parentErr || !parent || parent.post_id !== postId || parent.parent_id !== null) {
        return NextResponse.json(
          { success: false, error: '被回复的评论不存在或不支持嵌套回复' },
          { status: 400 }
        );
      }
    }

    const geoInfo = getGeoFromRequest(request);

    const { error } = await supabase
      .from('comments')
      .insert({
        post_id: postId,
        name,
        email: ownerCheck.storedEmail,
        content,
        parent_id: parentId || null,
        ip_address: ip,
        country: geoInfo.country,
        region: geoInfo.region,
      });

    if (error) throw error;

    await sendNotification({
      type: 'comment',
      name,
      content,
      email,
      postId,
      country: geoInfo.country,
      region: geoInfo.region,
    });

    return NextResponse.json({ success: true });
  } catch (error: any) {
    console.error('Comments POST Error:', error);
    return NextResponse.json({ success: false, error: '提交失败，请稍后重试' }, { status: 500 });
  }
}
