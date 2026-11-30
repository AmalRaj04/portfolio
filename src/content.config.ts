import { defineCollection, z } from 'astro:content';
import { glob } from 'astro/loaders';

// One markdown file per project page: src/content/projects/<slug>.md
const projects = defineCollection({
  loader: glob({ pattern: '*.md', base: './src/content/projects' }),
  schema: ({ image }) =>
    z.object({
      title: z.string(),
      no: z.number().int().positive(),
      year: z.number().int(),
      role: z.string(),
      stack: z.array(z.string()),
      links: z.array(z.object({ label: z.string(), href: z.string() })).default([]),
      cover: image(),
      coverAlt: z.string(),
      summary: z.string(),
    }),
});

export const collections = { projects };
