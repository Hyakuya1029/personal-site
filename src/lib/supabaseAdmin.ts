import { createClient, type SupabaseClient } from '@supabase/supabase-js';

/*
 * 服务端唯一 Supabase Admin 客户端。
 *
 * 设计要点：
 * 1. 仅在服务端（Route Handlers / Server Components）使用，持 SUPABASE_SERVICE_ROLE_KEY 绕过 RLS；
 *    数据库侧所有表均开启 RLS 且零公开策略，前端永不接触密钥。
 * 2. 自动兼容 SUPABASE_URL 与 NEXT_PUBLIC_SUPABASE_URL，并提取 origin（即使误粘贴了 /rest/v1/ 后缀也能正常工作）。
 * 3. 默认给内部 fetch 注入 cache: 'no-store'，彻底杜绝 Next.js 14 数据缓存导致删改数据后仍读到旧结果的问题。
 */

function resolveSupabaseUrl(): string {
  const raw = (process.env.SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL || '').trim();
  if (!raw) {
    throw new Error('缺少环境变量 SUPABASE_URL（或 NEXT_PUBLIC_SUPABASE_URL）');
  }
  return new URL(raw).origin;
}

function resolveServiceRoleKey(): string {
  const key = (process.env.SUPABASE_SERVICE_ROLE_KEY || '').trim();
  if (!key) {
    throw new Error('缺少环境变量 SUPABASE_SERVICE_ROLE_KEY');
  }
  return key;
}

let adminClient: SupabaseClient | null = null;

export function getSupabaseAdmin(): SupabaseClient {
  if (adminClient) return adminClient;

  adminClient = createClient(resolveSupabaseUrl(), resolveServiceRoleKey(), {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
    global: {
      fetch: (input: RequestInfo | URL, init?: RequestInit) =>
        fetch(input, { cache: 'no-store', ...init }),
    },
  });

  return adminClient;
}
