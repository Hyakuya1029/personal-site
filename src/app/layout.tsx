import type { Metadata } from 'next';
import './globals.css';
import { Analytics } from '@vercel/analytics/react';
import { SITE_CONFIG, SITE_URL } from '@/lib/site';
import { getAllPosts } from '@/lib/posts';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import BackgroundGlow from '@/components/layout/BackgroundGlow';
import ThemeProvider from '@/components/layout/ThemeProvider';
import AnnouncementBar from '@/components/layout/AnnouncementBar';
import MusicProvider from '@/components/layout/MusicProvider';
import MusicFloating from '@/components/layout/MusicFloating';
import CommandPaletteProvider from '@/components/layout/CommandPalette';
import ToastProvider from '@/components/ui/ToastProvider';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_CONFIG.name,
    template: `%s - ${SITE_CONFIG.name}`,
  },
  description: SITE_CONFIG.seoDescription,
  authors: [{ name: SITE_CONFIG.author }],
  icons: {
    icon: [{ url: '/favicon.svg', type: 'image/svg+xml' }],
    apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
  },
  alternates: {
    types: {
      'application/rss+xml': [{ url: '/rss.xml', title: `${SITE_CONFIG.name} RSS 订阅` }],
    },
  },
  openGraph: {
    type: 'website',
    locale: 'zh_CN',
    siteName: SITE_CONFIG.name,
    url: SITE_URL,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const searchablePosts = getAllPosts().map(({ id, title, excerpt, publishedAt, tags }) => ({
    id,
    title,
    excerpt,
    publishedAt,
    tags: tags ?? [],
  }));

  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var t=localStorage.getItem('theme');if(!t){t=window.matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light'}document.documentElement.classList.toggle('dark',t==='dark')}catch(e){}})()`,
          }}
        />
      </head>
      <body className="antialiased min-h-screen flex flex-col">
        <ThemeProvider>
          <ToastProvider>
            <MusicProvider>
              <CommandPaletteProvider posts={searchablePosts}>
                <BackgroundGlow />
                <Navbar />
                <AnnouncementBar />
                <div className="flex-1">{children}</div>
                <Footer />
                <MusicFloating />
                <Analytics />
              </CommandPaletteProvider>
            </MusicProvider>
          </ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
