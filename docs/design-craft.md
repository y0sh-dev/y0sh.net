# Design Craft & Visual Review Protocol

Guiding principles and verification steps for UI/CSS changes on `y0sh.net`, used alongside [ui-design.md](./ui-design.md).

## 1. Core Principle: The Brief Wins

Design slop is not "bad aesthetics"; it is **leaving open axes to unthinking model defaults**.

- **Respect explicit identity first**: Existing choices established in [ui-design.md](./ui-design.md) (matte warm charcoal/paper palette, `00`–`04` section kickers, monospace metadata) are intentional decisions. Never overwrite them with generic anti-slop ban lists.
- **Keep chrome quiet**: Reserve visual weight for 1–2 focal areas in the content. Keep navigation, buttons, and metadata restrained.
- **Structure encodes information**: Borders, numbers, dividers, and badges belong only where they convey real order, hierarchy, or state (e.g. `[JA] [EN]`, `active` / `paused`). Avoid decorative eyebrow labels, nested cards, or fake telemetry.

## 2. Quality Floor & Browser Surfaces

Treat these as baseline requirements rather than optional polish:

- **Browser surfaces**: Theme `::selection`, `caret-color`, `scrollbar-color` / `color-scheme`, `:focus-visible` rings, `text-underline-offset`, and `font-variant-numeric: tabular-nums` on dates and numeric tables so default browser chrome does not clash with the dark/light surfaces.
- **Responsive & overflow safety**: Ensure tables and code blocks handle narrow viewports (`390px`) cleanly via `overflow-x: auto` without breaking desktop layout.
- **Accessibility & motion**: Support `prefers-reduced-motion: reduce`, maintain readable contrast (`>= 4.5:1` for body text), and keep keyboard focus visible.

## 3. Workflow & Visual Verification

1. **Check the brief**: Confirm whether the change aligns with [ui-design.md](./ui-design.md) rather than introducing an unrelated style.
2. **Edit surgically**: Modify only the targeted layout/tokens; avoid rewriting working pages just to "make them different".
3. **Inspect rendered output**: Build and visually check desktop (`1440x900`) and mobile (`390x844`) screenshots (e.g. headless Chromium) before shipping. Untested rendering is unverified.
