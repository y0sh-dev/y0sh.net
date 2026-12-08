---
title: "Desktop & Dotfiles"
date: 2026-12-06
updated: 2026-12-06
description: "The Hyprland setup in Lua with hyprlua, the move to Quickshell with its own MPRIS IPC, and the terminal, editor, and yadm setup."
tags: ["hyprland", "quickshell", "neovim", "kitty", "dotfiles", "setup"]
lang: "en"
translationKey: "desktop-and-dotfiles"
draft: false
---

Of the environment listed under `Current Stack` on [Setup](/setup/), this is about how the desktop is driven and the dotfiles that support it.

## Hyprland: moving to `hyprlua` and splitting into modules

The window manager Hyprland (`0.57.2`) is set up with the Lua backend (`hyprlua`), not `hyprlang` (`*.conf`). The biggest reason I moved to Lua is that I wanted to get the move done ahead of time, seeing that the old `hyprlang` was on its way out.

I made it a structure where `~/.config/hypr/hyprland.lua` loads 11 modules in order with `require` — monitors, input, appearance, window rules, and so on. Keybinds can be written in the `hl.bind(..., hl.dsp.*)` DSL, but when calling from outside, from a script and so on, the rule is to pass the Lua namespace as a string, like `hyprctl dispatch 'hl.dsp.exit()'`. The `pywal` output colors are gathered in `color.lua`, so the border colors never drift from the other tools.

The boundary with the Quickshell panels is joined up in `windowrule.lua` with `hl.layer_rule`. For each `namespace` like `quickshell-telemetry` or `quickshell-control`, I set `blur` and `ignore_alpha` separately, so the transparent margin outside a panel doesn't get blurred too.

## Quickshell: moving from Eww, and the built-in IPC

The bars and popups moved from `Eww` (`yuck` + bash scripts) to `Quickshell` (QML + service singletons). `Eww` was lightweight widget by widget, but as shared state between panels, animations, and IPC through shell scripts piled up, it got messy to manage.

`shell.qml`'s `ShellRoot` carries 7 layers on top of `TopBar`: `SystemTelemetryPanel`, `ControlCenterPanel`, `CalendarPopup`, `AudioPanel`, `NetworkPanel`, and `PowerMenu`. When you open one control panel or the power menu, the others close — mutually exclusive — so the screen doesn't fill up with popups.

```text
Hyprland media key -> quickshell ipc call media <action> -> activeMprisPlayer() -> Quickshell.Services.Mpris
```

Media controls go through an `IpcHandler { target: "media" }` inside `shell.qml`, straight to `Quickshell.Services.Mpris`. `activeMprisPlayer()` picks the player that's playing first, and takes the first one if there isn't one — a simple setup. You can call it directly from a Hyprland keybind, like `quickshell ipc call media playPause`, so there's no dependence on an outside `playerctl`.

The trick that keeps the look from breaking is gathered in `Theme.qml`. `uiScale` is calculated against `2560x1440` as the base, but clamped at a floor of `0.7`, so the text doesn't get crushed when the resolution changes. Also, pulling colors in from `pywal` can make the accent color (`color4`) and the secondary text (`color8`) blend together on a monochrome wallpaper, so when the contrast ratio falls below `1.35:1`, the secondary text is pushed over to `subtextDim`.

## Terminal, editor, and managing it all with `yadm`

Kitty reads `~/.cache/wal/colors-kitty.conf` to match its colors, and I only set the background transparency (`0.74`) and the font (`FiraCode NF` 13pt, `cell_height +2px`). Transparency alone lets the text melt into the background, so it only stays readable together with the blur settings on the Hyprland side.

When I look back at past output, I open `nvim` (`nvim_open_term`) straight through `scrollback_pager`. Searching and copying with the keystrokes I always use beats a standard pager — my work doesn't get interrupted.

Neovim is built on `LazyVim`, with only settings that kill small annoyances added on top. For example, deleting a line or a character with `dd`, `d`, or `x` used to overwrite what I had yanked, so I send deletes to the black-hole register (`"_`). I also turned autoformat off (`autoformat = false`), and for the Python LSP I dropped `pyright` and use `basedpyright`. The theme is `tokyonight` (`storm` + transparency), with only the brightness of `FloatBorder` and `WinSeparator` lowered to `dark3`, so it doesn't stick out from the tone of the whole desktop.

Zsh only has settings for stopping mistakes and for startup speed: `NOCLOBBER`, replacing `rm` with `trash-put`, `pyenv --no-rehash`, and so on. All these config files are managed with `yadm`, so the same setup comes back as-is when I reinstall the environment. That said, the leftovers of the old `Eww` and `.conf` files are still sitting around here too, so I'm still cleaning them up bit by bit, starting with whatever I notice.
