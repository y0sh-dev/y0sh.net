# y0sh.net

Personal base station for projects, technical worklogs, environment setup notes, and essays.

Built with **Astro** and hosted on **Cloudflare Workers (Static Assets)**.

## Structure

- `src/content.config.ts` — Content Collections schema (`projects`, `worklogs`, `notes`, `setup`).
- `src/content/<collection>/` — Markdown entries managed via Git.
- `src/layouts/BaseLayout.astro` — Matte dark/light monochrome theme and shared layout.
- `src/pages/` — Top page (`index.astro`), section indices, article views, and `404.astro`.
- `templates/` — Frontmatter and section templates for new entries.
- `docs/` — Publishing checklist and architecture notes.
- `wrangler.jsonc` — Cloudflare Workers Static Assets configuration (`./dist`).

## Local Development

Requires Node.js `>=22.12.0` (`.nvmrc` pins `26`).

```bash
nvm use
npm install
npm run dev      # Start local dev server
npm run build    # Build static output into ./dist
```

If npm 12+ blocks `esbuild` or `workerd` postinstall scripts, approve them with `npm install-scripts approve`.

## Deployment (Cloudflare Workers)

Designed for direct deployment from GitHub via Cloudflare Workers Builds:

- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`

For manual deployment from local:

```bash
npx wrangler login
npm run deploy
```

## Publishing Policy

Everything published in this repository is public. See [docs/publish-checklist.md](docs/publish-checklist.md) before removing `draft: true` from any entry.
