import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

const base = {
  title: z.string(),
  date: z.coerce.date(),
  updated: z.coerce.date().optional(),
  description: z.string().default(''),
  tags: z.array(z.string()).default([]),
  lang: z.enum(['ja', 'en']).default('ja'),
  translationKey: z.string().optional(),
  draft: z.boolean().default(false),
};

const projects = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/projects' }),
  schema: z.object({
    ...base,
    status: z.enum(['active', 'paused', 'archived']).default('active'),
    pinned: z.boolean().default(false),
    featured: z.boolean().default(false),
    repo: z.string().default(''),
    language: z.string().default(''),
    license: z.string().default(''),
  }),
});

const worklogs = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './src/content/worklogs' }),
  schema: z.object({
    ...base,
    featured: z.boolean().default(false),
    environment: z.string().default(''),
    repo: z.string().default(''),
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

export const collections = { projects, worklogs, setup, notes };
