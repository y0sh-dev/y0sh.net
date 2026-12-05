# Prose Structure & Anti-Slop Protocol

Structural rules, pre-generation constraints, and the two-pass audit workflow for `y0sh.net` prose.
Use this alongside [style.md](./style.md) (voice, rhythm, register, and Never list).

## 1. Core Principle: Slop Is a Cluster

Individual markers do not prove AI slop on their own. Prose reads as slop when multiple patterns cluster in the same paragraph: significance inflation + rule-of-three padding + `Not-X-but-Y` + vague attribution + a neat summary closer.

Prevent structural slop before drafting, then run a separate surgical audit pass.

## 2. Pre-Generation Structural Rules

- **Concrete Scene Register**: Write for a specific reader and purpose (e.g., "an engineer reading a setup note to trace exact configs and design trade-offs"), not generic "helpful" or "professional" prose.
- **Claim-First, Fact-Last**: Open sections with the design decision or requirement, not throat-clearing (`〜の世界において`, `まず〜を見ていきましょう`). End on the last concrete fact without summary closers (`まとめると`, `いかがでしたか`, `参考になれば幸いです`).
- **One Claim per Sentence**: State `Y` directly instead of `Not-X-but-Y` (`単なる〜ではない。〜だ`, `〜ではなく、〜`). Prefer plain verbs (`使う`, `動く`, `起きる`) over translated filler (`活用する`, `深掘りする`, `〜と言えるでしょう`).
- **Domain Carve-Out**: Keep technical terms that carry real precision (`latency`, `quantum`, `IIR`, `robust` in engineering contexts). Ban only empty promotional adjectives (`シームレス`, `革新的`, `包括的`, `ゲームチェンジャー`).
- **No Vague Attribution or Hedge Stacking**: Replace `〜と言われている` or `多くのユーザーは` with measured numbers, commands, config paths, or direct observation. State uncertainty at most once per claim with its exact condition.
- **Content-Driven Lists**: Do not pad lists or adjectives to three items by default (`A、B、そしてC`). Use the exact count the facts require.
- **No Trailing Fake Analysis**: Do not append unearned significance clauses to facts (`〜し、全体の体験を向上させています`, `〜することで安定性を保証します`) unless you explain the actual mechanism.

## 3. Two-Pass Surgical Audit Protocol

Do not polish while drafting. Run a dedicated audit pass after the draft is written:

1. **Pass 1 — Scan & Quote**: Quote every hit and name its pattern:
   - `Not-X-but-Y` / negative parallelism
   - Rule-of-three padding
   - Significance inflation (`重要な役割`, `大きな影響` without evidence)
   - Vague attribution (`〜と言われている`, unnamed `多くの〜`)
   - Trailing fake analysis (`〜を実現している` tacked onto a plain fact)
   - Hedge stacking (`〜かもしれない。〜の傾向がある`)
   - Throat-clearing opener, meta commentary, or summary closer
   - Three or more consecutive sentences of similar length
   - Decoration overuse (`—`, >2 bolds per section, bold-prefixed bullets)
2. **Pass 2 — Rewrite, Cut 10%, Re-Scan**:
   - Fix only the quoted hits. Do not invent or pad new facts during a rewrite.
   - After the draft already reads clean, look for **10% more** redundant framing or filler to cut.
   - Run a second quick scan (`slop-gate` rule: one pass always leaves residue).

## 4. Anti-Overcorrection Rules (Genre Gate)

- Keep technical and setup notes plain. Never inject fake candour, slang, jokes, or forced sentence fragments to "sound human".
- **Surgical edits only**: Leaving one minor marker is better than flattening an accurate, clear sentence.
- When the same rule is broken repeatedly, rewrite it into a measurable constraint (e.g., "target 35–65 chars", "max 2 bolds per section") rather than an adjective ("write concisely").
