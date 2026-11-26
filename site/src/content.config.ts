import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// 基地サイトの4つの柱。フロントマターは templates/ の項目に合わせる。
const base = {
  title: z.string(),
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  description: z.string().default(''),
  tags: z.array(z.string()).default([]),
  draft: z.boolean().default(false),
};

const tools = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/tools' }),
  schema: z.object({
    ...base,
    status: z.enum(['active', 'paused', 'archived']).default('active'),
    repo: z.string().default(''),
    language: z.string().default(''),
    license: z.string().default(''),
  }),
});

const logs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/logs' }),
  schema: z.object({
    ...base,
    environment: z.string().default(''),
  }),
});

const setup = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/setup' }),
  schema: z.object({ ...base }),
});

const notes = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/notes' }),
  schema: z.object({ ...base }),
});

export const collections = { tools, logs, setup, notes };
