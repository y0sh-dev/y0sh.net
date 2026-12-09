import type { APIRoute } from 'astro';
import { getCollection } from 'astro:content';
import { pairEntries } from '../utils/i18n';

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export const GET: APIRoute = async ({ site }) => {
  const origin = site ?? new URL('https://y0sh.net');
  const staticPaths = ['/', '/projects/', '/worklogs/', '/notes/', '/setup/', '/contact/'];
  const collections = ['projects', 'worklogs', 'notes', 'setup'] as const;

  const entryItems = (
    await Promise.all(
      collections.map(async (col) => {
        const list = await getCollection(col, ({ data }) => !data.draft);
        return pairEntries(list).map((item) => {
          const lastmodSource = item.en?.data.updated ?? item.primary.data.updated ?? item.primary.data.date;
          return {
            loc: new URL(`/${col}/${item.slug}/`, origin).toString(),
            lastmod: lastmodSource.toISOString().slice(0, 10),
          };
        });
      })
    )
  ).flat();

  const staticItems = staticPaths.map((p) => ({
    loc: new URL(p, origin).toString(),
    lastmod: undefined as string | undefined,
  }));

  const urls = [...staticItems, ...entryItems]
    .map(
      ({ loc, lastmod }) =>
        `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ''}\n  </url>`
    )
    .join('\n');

  const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`;

  return new Response(xml, {
    headers: { 'Content-Type': 'application/xml; charset=utf-8' },
  });
};
