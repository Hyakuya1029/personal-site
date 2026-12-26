import { SITE_CONFIG, SITE_URL } from '@/lib/site';
import { getAllPosts } from '@/lib/posts';

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

function wrapCdata(text: string): string {
  return `<![CDATA[${text.replace(/]]>/g, ']]]]><![CDATA[>')}]]>`;
}

function toRfc822Date(raw: string): string {
  if (!raw) return new Date().toUTCString();
  const parsed = new Date(/^\d{4}-\d{2}-\d{2}$/.test(raw) ? `${raw}T00:00:00+08:00` : raw);
  return Number.isNaN(parsed.getTime()) ? new Date().toUTCString() : parsed.toUTCString();
}

export async function GET() {
  const posts = getAllPosts();
  const feedUrl = `${SITE_URL}/rss.xml`;
  const lastBuildDate =
    posts.length > 0
      ? toRfc822Date(posts[0].updatedAt || posts[0].publishedAt)
      : new Date().toUTCString();

  const itemsXml = posts
    .map((post) => {
      const postUrl = `${SITE_URL}/blog/${encodeURIComponent(post.id)}`;
      const pubDate = toRfc822Date(post.publishedAt);
      const summary = post.excerpt || post.title;
      const categories = (post.tags ?? [])
        .filter(Boolean)
        .map((tag) => `      <category>${escapeXml(tag)}</category>`)
        .join('\n');

      return [
        '    <item>',
        `      <title>${escapeXml(post.title)}</title>`,
        `      <link>${escapeXml(postUrl)}</link>`,
        `      <guid isPermaLink="true">${escapeXml(postUrl)}</guid>`,
        `      <pubDate>${pubDate}</pubDate>`,
        `      <author>${escapeXml(SITE_CONFIG.emails[0])} (${escapeXml(SITE_CONFIG.author)})</author>`,
        `      <description>${wrapCdata(summary)}</description>`,
        categories,
        '    </item>',
      ]
        .filter(Boolean)
        .join('\n');
    })
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(SITE_CONFIG.name)}</title>
    <link>${escapeXml(SITE_URL)}</link>
    <description>${escapeXml(SITE_CONFIG.seoDescription)}</description>
    <language>zh-CN</language>
    <lastBuildDate>${lastBuildDate}</lastBuildDate>
    <atom:link href="${escapeXml(feedUrl)}" rel="self" type="application/rss+xml" />
    <image>
      <url>${escapeXml(SITE_CONFIG.avatarUrl)}</url>
      <title>${escapeXml(SITE_CONFIG.name)}</title>
      <link>${escapeXml(SITE_URL)}</link>
    </image>
${itemsXml}
  </channel>
</rss>
`;

  return new Response(xml, {
    headers: {
      'Content-Type': 'application/rss+xml; charset=utf-8',
      'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400',
    },
  });
}
