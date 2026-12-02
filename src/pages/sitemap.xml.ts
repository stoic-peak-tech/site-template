import type { APIRoute } from 'astro';
import { siteConfig } from '../site.config';
import { getPosts } from '../lib/content';

export const GET: APIRoute = async ({ site }) => {
  const base = site ?? new URL(siteConfig.url);
  const paths = ['/'];
  if (siteConfig.features.faq) paths.push('/faq/');
  if (siteConfig.features.blog) {
    paths.push('/blog/');
    for (const p of await getPosts()) paths.push(`/blog/${p.id}/`);
    if (siteConfig.features.submissions) paths.push('/submit/');
  }
  const body = paths
    .sort()
    .map((p) => `<url>\n<loc>${new URL(p, base).href}</loc>\n</url>`)
    .join('\n');
  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${body}\n</urlset>\n`;
  return new Response(xml, { headers: { 'Content-Type': 'application/xml; charset=utf-8' } });
};
