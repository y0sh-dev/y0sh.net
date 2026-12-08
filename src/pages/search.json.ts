import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { formatDate } from '../utils/format';
import { pairEntries } from '../utils/i18n';

export const GET: APIRoute = async () => {
  const collections = ['projects', 'worklogs', 'notes', 'setup'] as const;

  const entries = (
    await Promise.all(
      collections.map(async (col) => {
        const list = await getCollection(col, ({ data }) => !data.draft);
        return pairEntries(list).map((item) => ({
          title: item.primary.data.title,
          enTitle: item.en?.data.title,
          description: item.primary.data.description,
          enDescription: item.en?.data.description,
          langs: item.langs,
          collection: col,
          url: `/${col}/${item.slug}/`,
          tags: item.primary.data.tags,
          date: formatDate(item.primary.data.date),
          ts: item.primary.data.date.valueOf(),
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
