# UI Design Notes

Design principles and layout decisions established for `y0sh.net`.

## 1. Core Principles

- **Subtraction & Whitespace**: Separate major sections with generous vertical spacing (`7.5rem`) rather than divider lines or enclosing borders.
- **Hierarchy Without Colour**: Differentiate elements through font size, weight, and contrast (`--fg`, `--body-fg`, `--muted`) instead of colourful accent tokens. Avoid low-contrast text that blends into the background.
- **Matte Warm Monochrome**:
  - Dark mode: matte charcoal (`#131211`), subtle tonal gradient surfaces (`#21201d` -> `#1a1917`), off-white text (`#e2dfd9`).
  - Light mode: warm fine paper (`#eeebe4`), elevated off-white cards (`#f6f4ef` -> `#efece5`), dark ink (`#22211e`).
  - Keep `.site-header` on solid `var(--bg)` without background transition lag so dark/light toggles switch simultaneously.

## 2. Layout & Width Consistency

- **Outer Container**: `clamp(320px, 68vw, 1360px)` on desktop (~2/3 of viewport width), `100%` below `900px`.
- **3/4 Content Column (`max-width: 78%`)**: Share `78%` width across `.prose`, `.page-head p`, `.list-stack`, `.tag-filter`, and `.setup-wrap` (`100%` below `900px`) so list and detail pages align consistently.
- **Sticky Header Anchor Offset**: Set `scroll-margin-top: 5.5rem` on `.prose h2, .prose h3` and anchor targets so ToC and fold jumps land cleanly below the sticky header.
- **Height-Locked Bilingual Containers (`.lang-stack`)**: Stack `.lang-ja` and `.lang-en` in the same CSS Grid cell (`grid-area: 1 / 1`) with `visibility: hidden` on the inactive language to eliminate vertical layout shift on `JP / EN` toggle.

## 3. Cards vs Specification Sheets

- **Interactive Cards (`.box`)**: Use matte borderless boxes with subtle hover elevation (`translateY(-2px)` + top inset highlight) for Jump Boxes, Top-page previews (`Projects` Bento, `WorkLogs` 2x2, `Notes` stack), and clickable article lists.
- **Flat Specification Sheet (`/setup/` Current Stack)**: Avoid 2x2 boxed grids for dense reference tables where unequal item counts create dead space and break vertical flow. Use a borderless two-column spec sheet (category column on the left, compact `dt/dd` rows with optional 1-line `note` on the right, plus `snapshot: YYYY-MM`) so the page flows naturally into `Notes & Logs`.
