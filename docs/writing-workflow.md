# Writing & Review Workflow

Workflow for drafting, multi-angle reviewing, and publishing articles on `y0sh.net`.

## 1. Stage 1 — Draft in `drafts/`

- Keep all new articles and major rewrites under `drafts/<category>/` (`notes/`, `projects/`, `setup/`, `worklogs/`) before promoting to `src/content/`.
- Focus first on **facts, verified system state, and what you actually want to say**. Do not force style rules or anti-slop constraints during initial drafting.
- Iterate between author and assistant (Gemini) until the scope, depth, and technical claims are solid.

## 2. Stage 2 — Multi-Angle Sticky-Note Review (No Full Rewrites)

Once the draft structure is settled, run `no-slop-ja` alongside [style.md](./style.md) and [prose-structure.md](./prose-structure.md), then gather targeted review notes without letting reviewers rewrite the whole article:

- **Angle A — Facts & Primary Data (`ds-worker` / local inspection)**: Verify commands, config values, hardware specs, and runtime behaviour against actual files/outputs so no unverified claims slip in.
- **Angle B — Reader & Structure (DeepSeek / external LLM)**: Check from the perspective of a reader with basic Linux experience. Flag missing jumps, overly dense config dumps, or sections where the thesis drifts.
- **Angle C — Technical Honesty & Noise (`no-slop-ja`)**: Flag post-hoc rationales, unearned claims, or empty filler phrases without flattening the author's voice.

### Sticky-Note Format

Reviewers must output **only** short sticky notes (1–2 lines per item, no full-text rewrites) to keep token usage low and preserve the author's prose:

```text
- [L<line> / <section>] [<angle>] <what feels off> -> <direction to fix>
```

Keep review notes in chat or temporarily under `drafts/reviews/<slug>.md`.

## 3. Stage 3 — Final Review & Single-Step Publish

1. Author and assistant review the sticky notes together and apply surgical edits to the draft.
2. Promote the finalised file from `drafts/<category>/<slug>.md` to `src/content/<category>/<slug>.md`.
3. Run through [publish-checklist.md](./publish-checklist.md) (no secrets, hostnames, home paths, or internal topology).
4. Verify with `npm run build && npx wrangler deploy --dry-run`.
5. Commit and push after human approval (optionally run a post-push check with Muse AI).
