// @ts-check
import { defineConfig } from 'astro/config';

// TODO: 独自ドメインを決めたら site を差し替える（RSS/sitemap の絶対URL用）。
// それまでは workers.dev のURLでもよい。
export default defineConfig({
  site: 'https://example.com',
});
