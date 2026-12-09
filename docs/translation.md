# English Translation Rules

For translating yosana's Japanese articles into English. The Japanese text is the source of truth; the English version must read like the same person wrote it, not like a translation.

## 0. Scope

- Entrance first: About Me and Setup (why-arch, audio-and-hardware, desktop-and-dotfiles).
- Deeper articles: only when the scarcity rule says English is warranted. The rule: Japanese only for niche content and anything a Linux user could find by searching; English also for content so scarce that even in English the information barely exists. About Me and Setup are outside the rule — they are the site's entrance, so they get English regardless.
- English versions live as separate files in `en/` subdirectories, linked by `translationKey`. Rendering is in-place on a single URL (pairEntries): the EN file's body shares the JA article's URL behind a JA/EN toggle — there are no separate `/en/` pages.

## 1. Voice comes first, fluency second

- Preserve the author's voice: plain, first-person, honest. Frank admissions stay frank ("it looked cool", "I broke PAM", "four months of Wi-Fi trouble").
- Do not upgrade the register. No academic stiffness, no marketing polish, no "human-like" flourishes.
- Contractions are fine where natural. Short sentences are fine.

## 2. Meaning over words

- Translate what the sentence means, not its surface. Japanese sentence order, particles, and connective habits do not survive literally.
- Keep the structure: same headings, same section order, same paragraph breaks unless a break genuinely helps English readability.
- Do not add explanations the Japanese text does not have. Do not drop the failures — the failures are the point.

## 3. Technical terms stay as they are

- Commands, paths, config keys, package names, versions, model numbers, and code are verbatim: `pacman -Syu`, `arch-chroot`, `mt7921e`, `PKGBUILD`, `hyprlua`, `resample.quality = 14`.
- Tool and distro names are not translated. Japanese-specific terms with no English equivalent get a short gloss on first use, not a paraphrase.

## 3b. Ordinary words stay ordinary

- For non-technical words, there is no reason to make them difficult. Use plain, common English vocabulary and phrasing.
- Unfamiliar vocabulary or convoluted phrasing stresses the reader, in English just as in Japanese. Keep the same "interval" as the Japanese text: direct, everyday words.

## 4. Numbers and facts are sacred

- Every number, version, date, and measured value must match the Japanese text exactly. No rounding, no "about" added.
- If a Japanese sentence is ambiguous about a fact, ask — do not guess into English.

## 5. No slop, same as Japanese

- Apply the site's Writing Principles ([prose-structure.md](./prose-structure.md)): technical honesty, no invented post-hoc rationale, no significance inflation, no rule-of-three padding, no summary closers, no reader greetings.
- Never twist a clear, accurate sentence to dodge a banned phrase. Rules are diagnostic lenses, not laws.

## 6. Review loop

- The translator drafts the English version; yosana reviews.
- Feedback is sticky-note style (line/section + what feels off + direction), same as the Japanese workflow. No full rewrites from the reviewer.
- A translation is done when yosana says so, not when the draft looks fluent.

## 7. What not to do

- Do not localize the author's personality out of it (no "I" → impersonal passive).
- Do not explain Japanese culture to the reader.
- Do not soften honest statements ("正直に言えば" stays "honestly").
- Do not translate placeholder/sample text as if it were real content.
