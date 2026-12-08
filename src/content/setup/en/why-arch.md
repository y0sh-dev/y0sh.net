---
title: "Why Arch Linux"
date: 2026-12-03
updated: 2026-12-06
description: "Why I chose Arch Linux as the foundation for my yadm + Hyprland + Quickshell + Neovim stack, and what I learned installing it on real hardware."
tags: ["arch", "linux", "setup"]
lang: "en"
translationKey: "why-arch"
draft: false
---

I chose as my foundation an OS where both the reasons things break and the steps to fix them are in my own hands. As I wrote at the start of [About Me](/notes/about/), my desktop right now is plain Arch Linux with `yadm`, `Hyprland`, `Quickshell`, and `Neovim` stacked directly on top of it.

Here I'll lay out what I ask of my stack, and why I chose Arch, from what I've actually tried on real hardware.

## What I ask of a base OS

When I put this environment together, I mainly asked the base OS for the following.

First, the freshness and build agility to keep up with the latest Wayland environment. When I work every day with fast-moving tools like Hyprland (`hyprlua`), Quickshell, and Neovim, a distro package that's just a little old slows down my pace. Arch's rolling release and the lightness of `pacman` suit me, and so does `makepkg` — a way to put a just-released source, or a tool I want to tweak a little, under `pacman`'s management with a single `PKGBUILD`.

Second, transparency — the inside of the system must not become a black box. I want to be able to touch `systemd` units, the settings under `/etc/`, and the standard directory layout as they are, and trace how things behave. When something goes wrong, I can follow the Arch Wiki's first-hand information straight to the cause.

And third, nothing imposed on me in the initial state. I build up only the parts I need, by my own choice, from a minimal base, so there's no hassle of peeling off unwanted services later, and the whole system stays a size I can keep in my head.

## Why I didn't take the other options

Each OS has clear strengths, but measured against the points above, there were places where they didn't fit how I think about design.

- Windows (my environment before the move):
  Files scatter into `Program Files`, `AppData`, and the registry, and tend to linger after uninstalling — that structure, and the hassle of managing paths, was a long-running stress. Take just one JDK: on Windows it tends to get wordy, like `C:\Program Files\Java\jdk1.8.0_xxx\bin`, while on Arch I can switch it with `archlinux-java set` and the real path is unified at `/usr/bin/java`. Not having the upper hand in updates didn't fit my aim of keeping the environment under my own management either.
- Ubuntu:
  The `snap` backend is locked to a single store, and `apt install` quietly pulling in `snap` runs against my aim of controlling the environment myself. I also felt there was little in the way of light custom builds at hand, the way `makepkg` and `pacman` let me do them.
- Debian:
  Its reliability for long, stable operation is overwhelming, but its update cycle doesn't fit my use — chasing the newest Wayland compositor and nearby tools.
- Fedora:
  It picks up leading tech like Wayland and PipeWire fast and finishes it well, but I found Arch's plainness — building up from the minimum — more to my hand than the half-yearly release boundaries and the way things come pre-arranged.
- NixOS:
  I'm drawn to declarative management and reproducibility. But rather than going through its own abstraction layer (the Nix language and the store structure), I want to touch the standard Linux layout as it is and understand it, and that points a little differently from where I am right now.

## The baptism of installing it on real hardware, and the feeling I can't let go of

The first Linux I put directly on real hardware was Arch. It started with the words themselves. Even opening the Arch Wiki's guide, I had to look up partitions, GPT and MBR, and the differences between `ext4`, `btrfs`, `swap`, and `efi`, one by one. I barely had a sense of mounting, and on my first install I rebooted having forgotten `umount` and met the first `grub>` screen of my life.

After that too, I've stepped on just about every failure there is: learning a script I had wrestled with a shell to build for screenshots could be done in one line, breaking the PAM config and fixing it back with `arch-chroot`, and so on.

The worst of it was the instability around the Wi-Fi chip (`mt7921e`) and power saving / ASPM — about four months of suffering. The usual fixes in the Arch Wiki alone never fully settled it, and for a while I considered swapping in an Intel chip or moving to another distro. Even so, the feeling of finally stabilizing it myself by narrowing things down, and the moment the Hyprland I'd looked up to started running on my own machine — those are still what keep me on this environment.

## Running it, and keeping my distance

When it breaks, it's my own config or my own doing, and fixing it is mine too. I sync with `pacman -Syu` once a day to follow upstream updates, but lately the updates themselves break less and less. When an update in `extra` or `multilib` goes wrong, I check Arch News or Reddit and then downgrade or narrow down the cause, and if something around `core` is hard to recover, I roll back with a snapshot (an update breaking badly enough to need `arch-chroot` has never happened). I also read the `PKGBUILD`s in the AUR with my own eyes before bringing them in, on the understanding that they're unreviewed recipes from users.

It takes work, but there's a satisfaction in being able to trace what's happening in my own environment with my own hands. As the foundation for `Hyprland` and `Quickshell`, I haven't found a base environment that fits better so far.
