import { getCollection } from 'astro:content';

export async function getPosts() {
  const posts = await getCollection('blog', ({ data }) => !data.draft);
  return posts.sort((a, b) => b.data.date.valueOf() - a.data.date.valueOf());
}

export async function getFaqs() {
  const faqs = await getCollection('faq');
  return faqs.sort((a, b) => a.data.order - b.data.order);
}

export function formatDate(d: Date) {
  return d.toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric', timeZone: 'UTC' });
}

export type Craft = 'clay' | 'cloth' | 'wood';

/** Which craft color a post gets: from its tags when they name one, otherwise spread by title. */
export function craftFor(post: { id: string; data: { tags?: string[] } }): Craft {
  const tags = (post.data.tags ?? []).join(' ').toLowerCase();
  if (/pottery|clay|glaze|ceramic/.test(tags)) return 'clay';
  if (/weav|loom|textile|cloth|yarn/.test(tags)) return 'cloth';
  if (/wood|joinery|carpentry|lumber/.test(tags)) return 'wood';
  const order: Craft[] = ['clay', 'cloth', 'wood'];
  let h = 0;
  for (const c of post.id) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return order[h % 3];
}
