import { NextResponse } from 'next/server';
import { revalidatePath } from 'next/cache';
import { requireAdminApi } from '@/lib/adminAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { sendFriendApprovedEmail } from '@/lib/notify';
import { SITE_CONFIG } from '@/lib/site';
import { cleanTagList, cleanText, isValidEmail, isValidHttpUrl } from '@/lib/validate';

export const dynamic = 'force-dynamic';

type DataModule =
  | 'status'
  | 'announcements'
  | 'friends'
  | 'messages'
  | 'comments'
  | 'resources'
  | 'music';

/*
 * 可插拔后台数据总线接口：
 *   - GET  /api/admin/data?module=<DataModule>
 *   - POST /api/admin/data { module, action, payload }
 *
 * 新增数据库管理模块时，只需在下方 GET_HANDLERS 与 POST_HANDLERS 注册对应处理器即可。
 */

const GET_HANDLERS: Record<DataModule, () => Promise<unknown>> = {
  async status() {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('status_posts')
      .select('id, content, created_at')
      .order('created_at', { ascending: false })
      .limit(100);
    if (error) throw error;
    return data ?? [];
  },

  async announcements() {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('announcements')
      .select('id, content, location, active, created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async friends() {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('friend_applications')
      .select('id, name, url, avatar, description, email, tags, status, country, region, created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async messages() {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('messages')
      .select('id, name, email, content, country, region, is_owner, created_at')
      .order('created_at', { ascending: false })
      .limit(120);
    if (error) throw error;
    return data ?? [];
  },

  async comments() {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('comments')
      .select('id, post_id, parent_id, name, email, content, country, region, is_owner, created_at')
      .order('created_at', { ascending: false })
      .limit(150);
    if (error) throw error;
    return data ?? [];
  },

  async resources() {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('resources')
      .select('id, title, description, tags, storage_path, file_type, post_id, created_at')
      .order('created_at', { ascending: false });
    if (error) throw error;
    return data ?? [];
  },

  async music() {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('music')
      .select('id, title, artist, audio_url, active, created_at')
      .order('created_at', { ascending: true });
    if (error) throw error;
    return data ?? [];
  },
};

export async function GET(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  const mod = new URL(request.url).searchParams.get('module') as DataModule | null;
  if (!mod || !(mod in GET_HANDLERS)) {
    return NextResponse.json({ success: false, error: '未知的数据模块' }, { status: 400 });
  }

  try {
    const data = await GET_HANDLERS[mod]();
    return NextResponse.json({ success: true, data });
  } catch (error: any) {
    console.error(`Admin Data GET [${mod}] Error:`, error);
    return NextResponse.json({ success: false, error: '读取数据失败' }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  const body = await request.json().catch(() => null);
  const mod = body?.module as DataModule | undefined;
  const action = String(body?.action ?? '');
  const payload = (body?.payload && typeof body.payload === 'object' ? body.payload : {}) as Record<string, any>;

  if (!mod || !(mod in GET_HANDLERS)) {
    return NextResponse.json({ success: false, error: '未知的数据模块' }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();

    /* ── 1. 动态管理 (status_posts) ── */
    if (mod === 'status') {
      if (action === 'create') {
        const content = cleanText(payload.content, 1000);
        if (!content) return NextResponse.json({ success: false, error: '动态内容不能为空' }, { status: 400 });
        const { error } = await supabase.from('status_posts').insert({ content });
        if (error) throw error;
      } else if (action === 'update') {
        const id = Number(payload.id);
        const content = cleanText(payload.content, 1000);
        if (!Number.isFinite(id) || !content) {
          return NextResponse.json({ success: false, error: '参数无效' }, { status: 400 });
        }
        const { error } = await supabase.from('status_posts').update({ content }).eq('id', id);
        if (error) throw error;
      } else if (action === 'delete') {
        const id = Number(payload.id);
        const { error } = await supabase.from('status_posts').delete().eq('id', id);
        if (error) throw error;
      } else {
        return NextResponse.json({ success: false, error: '不支持的操作' }, { status: 400 });
      }
      revalidatePath('/');
      return NextResponse.json({ success: true });
    }

    /* ── 2. 公告管理 (announcements) ── */
    if (mod === 'announcements') {
      if (action === 'create') {
        const content = cleanText(payload.content, 500);
        const location = ['banner', 'card', 'both'].includes(payload.location) ? payload.location : 'both';
        const active = payload.active !== false;
        if (!content) return NextResponse.json({ success: false, error: '公告内容不能为空' }, { status: 400 });
        const { error } = await supabase.from('announcements').insert({ content, location, active });
        if (error) throw error;
      } else if (action === 'update') {
        const id = Number(payload.id);
        const updates: Record<string, unknown> = {};
        if (typeof payload.content === 'string') {
          const c = cleanText(payload.content, 500);
          if (!c) return NextResponse.json({ success: false, error: '公告内容不能为空' }, { status: 400 });
          updates.content = c;
        }
        if (['banner', 'card', 'both'].includes(payload.location)) updates.location = payload.location;
        if (typeof payload.active === 'boolean') updates.active = payload.active;
        const { error } = await supabase.from('announcements').update(updates).eq('id', id);
        if (error) throw error;
      } else if (action === 'delete') {
        const id = Number(payload.id);
        const { error } = await supabase.from('announcements').delete().eq('id', id);
        if (error) throw error;
      } else {
        return NextResponse.json({ success: false, error: '不支持的操作' }, { status: 400 });
      }
      revalidatePath('/');
      return NextResponse.json({ success: true });
    }

    /* ── 3. 友链审核与管理 (friend_applications) ── */
    if (mod === 'friends') {
      if (action === 'create') {
        const name = cleanText(payload.name, 40);
        const url = cleanText(payload.url, 300);
        const avatar = cleanText(payload.avatar, 300);
        const description = cleanText(payload.description, 300);
        const email = cleanText(payload.email, 120) || SITE_CONFIG.emails[0];
        const tags = cleanTagList(payload.tags, 8, 20);
        if (!name || !isValidHttpUrl(url)) {
          return NextResponse.json({ success: false, error: '请完整填写名称与合法 http(s) 链接' }, { status: 400 });
        }
        const { error } = await supabase.from('friend_applications').insert({
          name,
          url,
          avatar,
          description,
          email,
          tags,
          status: 'approved',
        });
        if (error) throw error;
      } else if (action === 'update') {
        const id = Number(payload.id);
        const updates: Record<string, unknown> = {};
        if (typeof payload.name === 'string') updates.name = cleanText(payload.name, 40);
        if (typeof payload.url === 'string') {
          const u = cleanText(payload.url, 300);
          if (!isValidHttpUrl(u)) return NextResponse.json({ success: false, error: '链接格式无效' }, { status: 400 });
          updates.url = u;
        }
        if (typeof payload.avatar === 'string') updates.avatar = cleanText(payload.avatar, 300);
        if (typeof payload.description === 'string') updates.description = cleanText(payload.description, 300);
        if (Array.isArray(payload.tags)) updates.tags = cleanTagList(payload.tags, 8, 20);
        if (['pending', 'approved', 'rejected'].includes(payload.status)) updates.status = payload.status;

        const { data: updatedRow, error } = await supabase
          .from('friend_applications')
          .update(updates)
          .eq('id', id)
          .select('name, email, status')
          .maybeSingle();
        if (error) throw error;

        let notified = false;
        if (
          payload.notifyEmail === true &&
          updatedRow?.status === 'approved' &&
          updatedRow.email &&
          isValidEmail(updatedRow.email)
        ) {
          notified = await sendFriendApprovedEmail({
            toEmail: updatedRow.email,
            friendName: updatedRow.name,
            siteName: SITE_CONFIG.name,
            siteUrl: SITE_CONFIG.url,
          });
        }
        revalidatePath('/friends');
        return NextResponse.json({ success: true, notified });
      } else if (action === 'delete') {
        const id = Number(payload.id);
        const { error } = await supabase.from('friend_applications').delete().eq('id', id);
        if (error) throw error;
      } else {
        return NextResponse.json({ success: false, error: '不支持的操作' }, { status: 400 });
      }
      revalidatePath('/friends');
      return NextResponse.json({ success: true });
    }

    /* ── 4. 留言墙管理 (messages) ── */
    if (mod === 'messages') {
      if (action === 'create') {
        const content = cleanText(payload.content, 500);
        if (!content) return NextResponse.json({ success: false, error: '内容不能为空' }, { status: 400 });
        const { error } = await supabase.from('messages').insert({
          name: SITE_CONFIG.author,
          email: '',
          content,
          is_owner: true,
          country: '站长',
          region: '',
        });
        if (error) throw error;
      } else if (action === 'delete') {
        const id = Number(payload.id);
        const { error } = await supabase.from('messages').delete().eq('id', id);
        if (error) throw error;
      } else {
        return NextResponse.json({ success: false, error: '不支持的操作' }, { status: 400 });
      }
      revalidatePath('/messages');
      return NextResponse.json({ success: true });
    }

    /* ── 5. 博客评论管理 (comments) ── */
    if (mod === 'comments') {
      if (action === 'reply') {
        const postId = cleanText(payload.post_id, 120);
        const parentId = cleanText(payload.parent_id, 64) || null;
        const content = cleanText(payload.content, 1000);
        if (!postId || !content) {
          return NextResponse.json({ success: false, error: '缺少文章 ID 或回复内容' }, { status: 400 });
        }
        const { error } = await supabase.from('comments').insert({
          post_id: postId,
          parent_id: parentId,
          name: SITE_CONFIG.author,
          email: '',
          content,
          is_owner: true,
          country: '站长',
          region: '',
        });
        if (error) throw error;
        revalidatePath(`/blog/${postId}`);
        return NextResponse.json({ success: true });
      } else if (action === 'delete') {
        const id = cleanText(payload.id, 64);
        const { error } = await supabase.from('comments').delete().eq('id', id);
        if (error) throw error;
        return NextResponse.json({ success: true });
      }
      return NextResponse.json({ success: false, error: '不支持的操作' }, { status: 400 });
    }

    /* ── 6. 资源下载库管理 (resources) ── */
    if (mod === 'resources') {
      if (action === 'create') {
        const title = cleanText(payload.title, 120);
        const description = cleanText(payload.description, 500);
        const storagePath = cleanText(payload.storage_path, 300).replace(/^\/+/, '');
        const fileType = cleanText(payload.file_type, 40) || 'other';
        const postId = cleanText(payload.post_id, 120) || null;
        const tags = cleanTagList(payload.tags, 10, 24);
        if (!title || !storagePath || storagePath.includes('..')) {
          return NextResponse.json({ success: false, error: '请填写资源标题并上传或指定合法存储路径' }, { status: 400 });
        }
        const { error } = await supabase.from('resources').insert({
          title,
          description,
          storage_path: storagePath,
          file_type: fileType,
          post_id: postId,
          tags,
        });
        if (error) throw error;
      } else if (action === 'update') {
        const id = Number(payload.id);
        const updates: Record<string, unknown> = {};
        if (typeof payload.title === 'string') updates.title = cleanText(payload.title, 120);
        if (typeof payload.description === 'string') updates.description = cleanText(payload.description, 500);
        if (typeof payload.storage_path === 'string') {
          const sp = cleanText(payload.storage_path, 300).replace(/^\/+/, '');
          if (!sp || sp.includes('..')) return NextResponse.json({ success: false, error: '存储路径不合法' }, { status: 400 });
          updates.storage_path = sp;
        }
        if (typeof payload.file_type === 'string') updates.file_type = cleanText(payload.file_type, 40) || 'other';
        if ('post_id' in payload) updates.post_id = cleanText(payload.post_id, 120) || null;
        if (Array.isArray(payload.tags)) updates.tags = cleanTagList(payload.tags, 10, 24);
        const { error } = await supabase.from('resources').update(updates).eq('id', id);
        if (error) throw error;
      } else if (action === 'delete') {
        const id = Number(payload.id);
        if (payload.deleteFile === true && typeof payload.storage_path === 'string' && payload.storage_path) {
          await supabase.storage.from('resources').remove([payload.storage_path]);
        }
        const { error } = await supabase.from('resources').delete().eq('id', id);
        if (error) throw error;
      } else {
        return NextResponse.json({ success: false, error: '不支持的操作' }, { status: 400 });
      }
      revalidatePath('/resources');
      return NextResponse.json({ success: true });
    }

    /* ── 7. 背景歌单管理 (music) ── */
    if (mod === 'music') {
      if (action === 'create') {
        const title = cleanText(payload.title, 120);
        const artist = cleanText(payload.artist, 120);
        const audioUrl = cleanText(payload.audio_url, 500);
        const active = payload.active !== false;
        if (!title || !isValidHttpUrl(audioUrl)) {
          return NextResponse.json({ success: false, error: '请填写歌名并提供有效的音频 URL' }, { status: 400 });
        }
        const { error } = await supabase.from('music').insert({
          title,
          artist,
          audio_url: audioUrl,
          active,
        });
        if (error) throw error;
      } else if (action === 'update') {
        const id = Number(payload.id);
        const updates: Record<string, unknown> = {};
        if (typeof payload.title === 'string') updates.title = cleanText(payload.title, 120);
        if (typeof payload.artist === 'string') updates.artist = cleanText(payload.artist, 120);
        if (typeof payload.audio_url === 'string' && isValidHttpUrl(payload.audio_url)) updates.audio_url = payload.audio_url;
        if (typeof payload.active === 'boolean') updates.active = payload.active;
        const { error } = await supabase.from('music').update(updates).eq('id', id);
        if (error) throw error;
      } else if (action === 'delete') {
        const id = Number(payload.id);
        const { error } = await supabase.from('music').delete().eq('id', id);
        if (error) throw error;
      } else {
        return NextResponse.json({ success: false, error: '不支持的操作' }, { status: 400 });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: '未知请求' }, { status: 400 });
  } catch (error: any) {
    console.error(`Admin Data POST [${mod}/${action}] Error:`, error);
    return NextResponse.json({ success: false, error: error?.message || '操作失败' }, { status: 500 });
  }
}
