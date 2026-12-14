---
title: "y4p"
date: 2026-12-13
updated: 2026-12-13
description: "A Rust clipboard manager for Wayland, built as a single resident process with bounded resources."
tags: ["rust", "wayland", "clipboard", "cli", "project"]
lang: "en"
translationKey: "y4p"
status: "paused"
pinned: true
featured: true
repo: "https://github.com/y0sh-dev/y4p"
language: "Rust"
license: "GPL-3.0-or-later"
draft: false
---

## Overview

`y4p` is a clipboard manager for Wayland compositors that implement `ext-data-control-v1`. A background daemon watches and stores what you copy, and a CLI lets you search, preview, pin, and restore entries.

I used to run two `wl-paste --watch` processes (one for text, one for images) piped into `cliphist`. That meant separate watcher processes and no easy way to put explicit caps on history length or image cache size. `y4p` pulls watching, IPC, and persistence into a single binary so those resource limits stay under direct control.

X11, GNOME, and KWin are out of scope; I run it on Hyprland.

## Usage & Key Features

There is no built-in GUI or launcher window. `y4p` focuses on pipeline-friendly CLI output so you can pair it with pickers like `fzf`, including the bundled `contrib/examples/y4p-fzf.sh` script. For Rofi's script mode, I broke out a small companion binary in [y4p-rofi](https://github.com/y0sh-dev/y4p-rofi).

Every entry is addressed by an **immutable ID** rather than its display index. A typical picker flow runs `y4p list --raw --id`, previews with `y4p show --id`, and restores with `y4p copy-to --id`. Even if something new hits the clipboard while you are picking an old item, you will not accidentally restore a different entry.

Retention rules stay simple. Entries you want to keep can be protected with `pin`; everything else rotates at 256 entries by default, while image and GIF payloads share a 512 MiB LRU cache quota. Copies carrying sensitive MIME hints (`password`, `secret`, `keepass`, etc.) are never recorded, and RTF is excluded by default.

For day-to-day checks, `y4p stats` prints entry counts, disk usage, and overload shed counts, while `y4p doctor` verifies the compositor, database, socket, and quotas in one pass.

## Design

The workspace is split into a root binary and six crates (`core`, `storage`, `image`, `wayland`, `cli`, `daemon`), with dependencies pointing strictly inward toward `core`. The `wayland` crate knows nothing about `storage` or `image`. Across the entire workspace, `unwrap`, `expect`, and `panic!` are denied by lint so unexpected input or load results in an error reply or load shedding rather than crashing the daemon.

A single-thread `poll(2)` loop handles both Wayland events and the Unix socket IPC listener without blocking on payload reads. For large transfers, it expands pipe buffers with `F_SETPIPE_SZ` and uses `sendfile(2)` for file-backed pastes to avoid unnecessary copy overhead. Instead of tracking a self-copy counter, re-offers are matched by **SHA3-256** hash so restoring an entry just updates its timestamp.

Storage uses a hybrid split: metadata and text-based payloads live in `$XDG_DATA_HOME/y4p/y4p.sqlite`, while image and GIF payloads are deduplicated by SHA3-256 under `$XDG_CACHE_HOME/y4p/`. Because SQLite runs in **WAL mode**, read commands (`list`, `search`, `show`) query the database directly from the CLI without going through the daemon. Pinned entries are excluded from both rotation counts and LRU eviction so they do not disappear when limits fill up.

There are also safeguards against overload and untrusted input. A single payload is capped at 32 MiB, and under burst load the newest copies are shed first to preserve the arrival order of older ones. Images are stored as raw bytes by default; only when `[image] sanitize = true` is set does `y4p` pass them through ImageMagick inside an isolated environment and scratch directory. Full internals for each layer are documented in [docs/](https://github.com/y0sh-dev/y4p/tree/main/docs) in the repository.

## Commands

| Command | Role |
| --- | --- |
| `daemon` | Start Wayland clipboard watching and the Unix socket IPC listener |
| `list` / `search` | List or search history (reads SQLite directly) |
| `show` | Print the contents of an entry by ID |
| `copy-to` | Restore an entry by ID to the current clipboard |
| `store` | Ingest an entry manually from standard input |
| `paste-from` | Read the current OS clipboard (`-l` lists offered MIME types) |
| `pin` / `unpin` | Protect or unprotect an entry from rotation and cache eviction |
| `delete` / `wipe` | Remove a single entry or clear all history |
| `status` / `pause` / `resume` | Check daemon status or pause and resume watching |
| `stats` / `doctor` | Show counts, disk usage, and shed stats, or diagnose the environment |

## Specs

| Item | Default / Behavior |
| --- | --- |
| Limits | 256 unpinned entries / 512 MiB image cache (LRU) / 32 MiB per payload |
| Storage paths | DB: `$XDG_DATA_HOME/y4p/y4p.sqlite`; image & GIF cache: `$XDG_CACHE_HOME/y4p/` |
| Configuration | `$XDG_CONFIG_HOME/y4p/y4p.toml` and `Y4P_MAX_HISTORY` |
| MIME priority | Images (PNG / WebP / JPEG / GIF / SVG / AVIF / BMP) → `uri-list` → plain text → HTML / Markdown / JSON / XML |
| MIME filtering | `[mime] drop_rtf = true` by default; skips sensitive hints (`password`, `secret`, `keepass`, etc.) |

## Measurement Notes (Relative Comparison)

On 2026-12-13, a relative comparison was run under identical conditions on headless sway 1.11 (wlroots 0.19.3, Ubuntu 24.04 VM / `nproc 4`, 1 thread/core). The test covered `y4p` (`v1.0.0`), `cliphist` (`v0.7.0-16-g9dc71f4`), `clipman` (`v1.7.1-4-g729ca01`), and `wl-clip-persist` (`v0.5.0`). Both `cliphist` and `clipman` used their recommended `wl-paste --watch` setup (RSS values converted from `/proc/<pid>/status` KiB to MiB).

| Tool | Idle RSS | 16 MiB Image Ingest | Peak RSS | Post-Ingest RSS | Disk Growth |
| --- | --- | --- | --- | --- | --- |
| `y4p` (`v1.0.0`) | 4.15 MiB | Stored (0.42 s) | 22.5 MiB | 4.49 MiB | 16.1 MiB (16.0 MiB payload + DB/WAL) |
| `cliphist` (default 5 MB cap) | 1.88 MiB (watcher only) | Rejected by cap | 52.5 MiB | 1.93 MiB | 32 KiB |
| `cliphist` (`-max-store-size 32MiB`) | 1.88 MiB (watcher only) | Stored (0.32 s) | 76.4 MiB | 1.93 MiB | 32.0 MiB (~2x payload) |
| `clipman` (`-t text`) | 1.69 MiB (watcher only) | Skipped (text only) | 1.91 MiB | 1.91 MiB | 0 |
| `wl-clip-persist` | 4.42 MiB | Held in RAM only | 20.4 MiB | 20.4 MiB | 0 |

Normal copy-to-history latency (~30 ms, floored by spawning `wl-copy` and the query CLI; `cliphist` showed a 622 ms first-run outlier likely from DB init) and a 100-copy burst at 50 ms intervals (across the three history-bearing tools, with `clipman` raised to `--max-items=300`) showed no difference. Behavior diverged on the 16 MiB `image/gif` payload. Even when rejecting at its default cap, `cliphist` reads the full payload before checking the limit, peaking at 52.5 MiB.

Measured by RSS, `y4p` also rises temporarily by about +18.3 MiB during ingestion. Once done, it settles back to 4.49 MiB, and the cache file stays at the exact 16.0 MiB payload size (under continuous bursts, uncheckpointed WAL data can temporarily add a few MiB to the DB). These figures are relative measurements on a headless VM rather than bare-metal Hyprland runs.

Sensitive MIME filtering was checked in the same environment (2026-12-14). Offers mixing `text/plain` with `x-kde-passwordManagerHint` (including the uppercase variant) or `application/x-keepassxc-selection` never entered history, and normal copies afterward were stored as usual. Under the same launch shape, `cliphist` and `clipman` stored the text side even with a hint present (behavior with extra configuration or wrappers was not measured).

## Non-Goals

- Image editing or an unbounded archive of every copy ever made
- Cross-device clipboard sync
- Encrypted secret vaulting (sensitive MIME filtering only keeps accidental copies out of history)

## Status & History

- Status: Paused (feature-complete at `v1.0.0`, maintenance mode; tagged 2026-11-22)
- Everything I originally wanted is in `v1.0.0`, so active development is paused. I only plan to touch it if Wayland protocol changes or dependency updates require it.

## Links

- Repository: [github.com/y0sh-dev/y4p](https://github.com/y0sh-dev/y4p)
- Internal architecture docs: [github.com/y0sh-dev/y4p/tree/main/docs](https://github.com/y0sh-dev/y4p/tree/main/docs)
- Companion (Rofi integration): [github.com/y0sh-dev/y4p-rofi](https://github.com/y0sh-dev/y4p-rofi)
