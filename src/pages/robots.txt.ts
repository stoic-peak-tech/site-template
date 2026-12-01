import type { APIRoute } from 'astro';
import { siteConfig } from '../site.config';

export const GET: APIRoute = ({ site }) => {
  const base = site ?? new URL(siteConfig.url);
  const lines = siteConfig.demo
    ? ['User-agent: *', 'Disallow: /']
    : ['User-agent: *', 'Allow: /', '', `Sitemap: ${new URL('/sitemap.xml', base).href}`];
  return new Response(lines.join('\n') + '\n', { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
};
