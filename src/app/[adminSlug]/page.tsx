import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  getAdminEnvStatus,
  isAdminAuthenticatedServer,
  isMatchingAdminSlug,
} from '@/lib/adminAuth';
import AdminLogin from '@/components/admin/AdminLogin';
import AdminConsole from '@/components/admin/AdminConsole';

export const dynamic = 'force-dynamic';

interface AdminRouteProps {
  params: Promise<{ adminSlug: string }>;
}

export async function generateMetadata({ params }: AdminRouteProps): Promise<Metadata> {
  const { adminSlug } = await params;
  if (!isMatchingAdminSlug(adminSlug)) {
    return {};
  }
  return {
    title: '控制台',
    robots: {
      index: false,
      follow: false,
      nocache: true,
      googleBot: { index: false, follow: false },
    },
  };
}

export default async function SecretAdminPage({ params }: AdminRouteProps) {
  const { adminSlug } = await params;

  // 未命中环境变量中的隐藏暗号时，直接抛出原生 404，与任意不存在路径完全一致
  if (!isMatchingAdminSlug(adminSlug)) {
    notFound();
  }

  const envStatus = getAdminEnvStatus();
  const authenticated = isAdminAuthenticatedServer();

  if (!authenticated) {
    return <AdminLogin envReady={envStatus.ready} />;
  }

  return <AdminConsole githubConfigured={envStatus.hasGithub} />;
}
