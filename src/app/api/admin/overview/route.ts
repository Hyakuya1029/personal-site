import { NextResponse } from 'next/server';
import { getAdminEnvStatus, requireAdminApi } from '@/lib/adminAuth';
import { getSupabaseAdmin } from '@/lib/supabaseAdmin';
import { getAllPosts } from '@/lib/posts';

export const dynamic = 'force-dynamic';

export async function GET(request: Request) {
  const denied = requireAdminApi(request);
  if (denied) return denied;

  try {
    const supabase = getSupabaseAdmin();
    const envStatus = getAdminEnvStatus();

    const [pendingFriendsRes, approvedFriendsRes, statusRes, msgRes, commentRes] =
      await Promise.all([
        supabase.from('friend_applications').select('id', { count: 'exact', head: true }).eq('status', 'pending'),
        supabase.from('friend_applications').select('id', { count: 'exact', head: true }).eq('status', 'approved'),
        supabase.from('status_posts').select('id', { count: 'exact', head: true }),
        supabase.from('messages').select('id', { count: 'exact', head: true }),
        supabase.from('comments').select('id', { count: 'exact', head: true }),
      ]);

    return NextResponse.json({
      success: true,
      data: {
        pendingFriends: pendingFriendsRes.count ?? 0,
        approvedFriends: approvedFriendsRes.count ?? 0,
        statusCount: statusRes.count ?? 0,
        messageCount: msgRes.count ?? 0,
        commentCount: commentRes.count ?? 0,
        postCount: getAllPosts().length,
        githubConfigured: envStatus.hasGithub,
      },
    });
  } catch (error: any) {
    console.error('Admin Overview Error:', error);
    return NextResponse.json({ success: false, error: '读取总览数据失败' }, { status: 500 });
  }
}
