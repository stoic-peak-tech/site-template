import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/blog' }),
  schema: z.object({
    title: z.string(),
    description: z.string(),
    date: z.coerce.date(),
    updated: z.coerce.date().optional(),
    author: z.string().default('Fieldstone Studio'),
    // Posts written by someone outside the business are labeled as guest posts.
    guest: z.boolean().default(false),
    // Drafts (for example, guest posts awaiting approval) are never published.
    draft: z.boolean().default(false),
    tags: z.array(z.string()).default([]),
  }),
});

const faq = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/faq' }),
  schema: z.object({
    question: z.string(),
    order: z.number(),
    category: z.string().optional(),
  }),
});

export const collections = { blog, faq };
