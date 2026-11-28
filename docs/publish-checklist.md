# Architecture & Publish Checklist

## Information Architecture

| Section | Route | Purpose |
|---|---|---|
| **Projects** | `/projects/` | Personal tools and scripts — design philosophy, specs, non-goals, and status (`active` / `paused` / `archived`). |
| **WorkLogs** | `/worklogs/` | Technical verification logs, English-to-Japanese doc translations, reproduction steps, and benchmarks. |
| **Notes** | `/notes/` | Essays, thoughts, and profile (`About Me`). |
| **Setup** | `/setup/` | Dotfiles, Arch Linux / Neovim setup, hardware, and audio chain (linked from the Top jump box). |

## Pre-Publish Checklist (Public-Only Policy)

This site does not use authentication or private builds. Exclude sensitive details at authoring time:

- [ ] No hardware serial numbers, MAC addresses, hostnames, or personal home paths (`/home/<name>/...`).
- [ ] No school/organisation-specific internal details or local network topology (IPs, ports, tailnet names).
- [ ] No raw system logs containing hostnames or kernel/environment secrets — publish summarised and anonymised data only.
- [ ] No API keys, tokens, or credentials.
- [ ] Keep unfinished drafts marked with `draft: true` so they are excluded from static builds.
