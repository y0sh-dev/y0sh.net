# Repository Guidelines (`y0sh.net`)

Personal site built with Astro (`src/content/`, `src/pages/`, `src/layouts/`) and Cloudflare Workers + Static Assets (`src/worker.ts`, `wrangler.jsonc`).

## Build & Verification
- Static build: `npm run build`
- Worker + asset dry-run: `npx wrangler deploy --dry-run`
- Never commit or push directly to `main`; use topic branches and pull requests (`.github/workflows/ci.yml` verifies PRs, `.github/workflows/deploy.yml` deploys `main`).

## Prose & Content Workflow
- Always load and follow the `no-slop-ja` skill together with [docs/writing-workflow.md](./docs/writing-workflow.md), [docs/style.md](./docs/style.md), and [docs/prose-structure.md](./docs/prose-structure.md).
- Draft new articles and major rewrites under `drafts/<category>/` first; do not publish straight to `src/content/`.
- Run a multi-angle sticky-note review (e.g. `ds-worker` in read mode comparing against primary sources and `src/content/notes/about.md`) before promoting to `src/content/`.
- Verify only observed commands, paths, versions, and numbers. State measurement scope and limits plainly.

## English Translations
- Follow [docs/translation.md](./docs/translation.md).
- Place translations in `en/` subdirectories (`src/content/<col>/en/<slug>.md`) linked via `translationKey` so `pairEntries()` in `src/utils/i18n.ts` switches languages in-place on a single URL.

## UI & CSS Changes
- Always load and follow the `design-craft` skill together with [docs/ui-design.md](./docs/ui-design.md) and [docs/design-craft.md](./docs/design-craft.md).
- Respect the established dark/light matte aesthetic (`The Brief Wins`); visually inspect rendered desktop (`1440x900`) and mobile (`390x844`) screenshots before shipping.

## Pre-Publish Checklist
- Check [docs/publish-checklist.md](./docs/publish-checklist.md) on every promoted file (no personal home paths, hostnames, private IPs, MAC addresses, or secrets).
