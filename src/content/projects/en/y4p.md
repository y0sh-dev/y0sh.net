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

I used to run two `wl-paste --watch` processes, one for text and one for images, feeding into `cliphist`. It worked, but the watcher processes kept multiplying, and bounding the history and image cache the way I wanted was awkward. So I built `y4p` to fold clipboard watching, IPC responses, and persistence into a single resident binary.

## Design

It targets Wayland compositors that implement `ext-data-control-v1` (I run it on Hyprland). Dropping the X11 compatibility layer and generic support for GNOME (Mutter) and KWin lets the code deal with the Wayland protocol directly.

Metadata and text go to `$XDG_DATA_HOME/y4p/y4p.sqlite`; payloads such as images and GIFs are deduplicated by SHA3-256 and stored under `$XDG_CACHE_HOME/y4p/`. To keep the history from growing without bound, unpinned entries are capped at **256** by default, and the cache directory has an LRU quota of **512 MiB** total. Pinned records are exempt from both rotation and cache eviction.

Images are stored as raw bytes by default; metadata is stripped with ImageMagick only when `[image] sanitize = true` is enabled. In the resident daemon layer, `unwrap`, `expect`, and `panic!` are banned by lint, so unexpected input or overload gets an error response or shed load instead of a dead process.

## Structure and behavior

The repository is a root binary plus six crates under `crates/` (`core` / `storage` / `image` / `wayland` / `cli` / `daemon`), with dependencies all pointing inward toward `core`.

The daemon talks over a per-user Unix domain socket, but SQLite is opened in **WAL mode**, so read commands like `list`, `search`, and `show` can read the database directly from the CLI without going through the daemon. Only updates — registering, deleting, changing pins — go through IPC to the daemon.

Commands: `daemon`, `list`, `search`, `copy-to`, `show`, `store`, `paste-from`, `pin` / `unpin`, `delete` / `wipe`, `status` / `pause` / `resume`, `stats`, `doctor`. Records are addressed by immutable ID, not by display position. Settings live in `$XDG_CONFIG_HOME/y4p/y4p.toml` (and `Y4P_MAX_HISTORY`).

MIME types are taken in priority order: images (PNG / WebP / JPEG / GIF / SVG / AVIF / BMP) and `uri-list`, then plain text, then HTML / JSON / XML. RTF is excluded by default (`[mime] drop_rtf = true`, switchable in config). When a sensitive MIME hint from a password manager (`password` / `secret` / `keepass`, etc.) is detected, the entry is not saved to history at all.

### Extra: `y4p-rofi`

`y4p` itself has no GUI or launcher integration — just CLI output meant for Unix pipelines. For browsing and searching history from Rofi's script mode, there is a small companion binary, [y4p-rofi](https://github.com/y0sh-dev/y4p-rofi), in a separate repository.

## Install

```bash
git clone https://github.com/y0sh-dev/y4p.git
cd y4p
cargo build --release
sudo cp target/release/y4p /usr/local/bin/
```

On Arch Linux, the bundled `contrib/packaging/PKGBUILD` also works. To run it resident, `mkdir -p ~/.config/systemd/user`, drop in `contrib/systemd/y4p.service`, then `systemctl --user daemon-reload` and `systemctl --user enable --now y4p.service`. Check with `y4p status` and `y4p doctor`.

## Non-goals

To avoid loading it up with features until it breaks easily, these are out of scope:

- Image editing, or archiving the full history without limits
- Syncing history between machines
- Secret management as an encrypted vault (excluding sensitive MIME hints is only a filter to keep them out of history by accident)

## Status and history

- Status: paused (feature-complete at `v1.0.0`, in maintenance)
- The features I originally wanted are all in as of `v1.0.0`, so development has stopped. I only touch it when a breaking change in the Wayland protocol or a dependency forces a follow-up.

## Links

- Repository: [github.com/y0sh-dev/y4p](https://github.com/y0sh-dev/y4p)
- Companion (Rofi integration): [github.com/y0sh-dev/y4p-rofi](https://github.com/y0sh-dev/y4p-rofi)
