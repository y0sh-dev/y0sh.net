import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { formatDate } from '../utils/format';

export const GET: APIRoute = async () => {
  const collections = ['projects', 'worklogs', 'notes', 'setup'] as const;

  const entries = (
    await Promise.all(
      collections.map(async (col) => {
        const list = await getCollection(col, ({ data }) => !data.draft);
        return list.map((entry) => ({
          title: entry.data.title,
          description: entry.data.description,
          collection: col,
          url: `/${col}/${entry.id}/`,
          tags: entry.data.tags,
          date: formatDate(entry.data.date),
          ts: entry.data.date.valueOf(),
        }));
      })
    )
  )
    .flat()
    .sort((a, b) => b.ts - a.ts)
    .map(({ ts: _, ...item }) => item);

  return new Response(JSON.stringify(entries), {
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
  });
};
