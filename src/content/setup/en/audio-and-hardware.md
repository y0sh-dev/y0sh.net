---
title: "Audio & Hardware"
date: 2026-12-06
updated: 2026-12-06
description: "The PipeWire clock and resampling design, the numbers behind a 32-band EasyEffects EQ, and why I chose Zen 5 / RDNA 4 at the low level."
tags: ["audio", "pipewire", "easyeffects", "hardware", "setup"]
lang: "en"
translationKey: "audio-and-hardware"
draft: false
---

This is about the audio setup and the PC itself, listed under `Current Stack` on [Setup](/setup/) — the values I set and why I chose them.

## Output devices and signal path

The audio interface is an Audio-Technica `AT-UMX3`. I bought it before I started tuning this setup in detail, and I'm still using it as-is. On the ALSA side (USB Audio `Altset 2`) it shows up as `S24_3LE` (24-bit), `44100`–`192000 Hz`.

I switch the output by what I'm doing.

- Earphones: Moondrop `LAN 2 REF` (when I listen to games or music with focus)
- Speakers: Creative `Pebble V2` (when music plays in the background while I work)
- Headphones: Audio-Technica `ATH-A500Z` (hardly used lately, kept in reserve)

Whichever output I use, all the playback tuning sits in PipeWire and EasyEffects up front, so listening fatigue stays low by the same standard.

## PipeWire clock design and resampling

The audio base is unified on `PipeWire` (`1.6.12`). The base values I set in `pipewire.conf.d/clock-rate.conf` are **`44100 Hz` / `quantum 512`** (`min 128`, `max 2048`, `limit 8192`).

```text
Apps (pulse/native, F32) -> easyeffects_sink (F32 / 44100 Hz) -> AT-UMX3 (S24_3LE / 44100 Hz)
```

I overrode the `pipewire.conf` default of `48000 Hz` to `44100 Hz`, while keeping the six rates from `44100` to `192000` in `default.clock.allowed-rates`. The design is to take music sources at `44.1 kHz` as the base, and let the graph switch when a game or video that wants `48 kHz` comes in.

YouTube playback in Vivaldi also flows into `easyeffects_sink` as `float32le 2ch 44100Hz` (`node.rate = "1/44100"`) through `pipewire-pulse`, as actually measured. With `clock.power-of-two-quantum = true`, the delay at `quantum 512` is about 11.6 ms. This is where it settled, as a value that keeps responsiveness without producing XRUNs (audio dropouts).

For times when different rates mix and resampling kicks in, I set **`resample.quality = 14`** (the maximum) and the dither `wannamaker3` in `pipewire-pulse.conf` and `client.conf`. In everyday listening it's hard to hear the difference between `4` and `14`, but with what modern CPUs can handle, there's no reason to pick anything but `14`.

The format inside the graph is unified on `pulse.default.format = F32`, with `channelmix.normalize = false`. That's so the 32-bit float precision holds while the sound passes through `EasyEffects`, and the system doesn't put in its own gain reduction. I also turned on `cpu.zero.denormals = true` in `pipewire.conf`, to stop CPU load from spiking on denormal numbers when an IIR filter goes quiet.

## EasyEffects and the numbers behind the 32-band EQ

The sound shaping at the playback stage is done in `EasyEffects` (`My-EasyEQ_2+Black`). The processing order is `equalizer#0` → `convolver#0` (no IR set) → `crossfeed#0` (bypassed) → `maximizer#0`. `bass_enhancer#0` is bypassed too.

The 32-band `equalizer#0` is `mode = IIR`, the `APO (DR)` implementation, with the same curve for L/R (`split-channels = false`). I kept the whole swing **within ±1.2 dB**. The idea is the same on every device: keep the original balance, and only thin out listening fatigue and the sense of noise.

| Band | Type / gain / Q | Design intent |
|---|---|---|
| `16–40 Hz` | Bell / `+0.5`–`+1.2 dB` (`Q=0.5–0.8`) | `63–100 Hz` stays at `0.0 dB`, so the kick and bass don't get muddy — only the thickness of the very low end remains |
| `125–250 Hz` | Bell / `-0.3`–`-1.0 dB` (`Q=0.8–1.2`) | Pull back slightly the band where bass and voices overlap and get muddy, centered on `200 Hz` (`-1.0 dB`) |
| `1–1.6 kHz` / `3.15 kHz` | Bell / `+0.3`–`+0.6 dB` (`Q=1.0–1.2`) | Put back some midrange so it doesn't get thin from pulling `200 Hz` (tiring `2 kHz` / `4 kHz` stay at `0.0 dB`) |
| `5–8 kHz` | Bell / `-0.3`–`-0.8 dB` (`Q=1.8–1.9`) | Narrow the Q sharply only here, so the sibilants and the sharp edge of metal are picked off without darkening everything |
| `12.5–20 kHz` | Bell + `20 kHz` Hi-shelf / `+1.0`–`+1.2 dB` | After cutting `5–8 kHz` narrowly, lift only `12.5 kHz` and up to keep the air in the high end |

If you only pull back the bands that get in the way by a little, the low-end weight and the high-end air stand out on their own, without lifting anything much. I also put `input-gain = -0.25 dB` up front. Together with the final `maximizer#0` (`threshold = -0.1 dB`, `release = 100.0 ms`), the setup keeps the loudness intact and stops only digital clipping.

## Hardware: choosing at the low level

I chose the PC itself for how easy it is to work with under the Linux kernel, and for the memory and cache layout.

### CPU: Ryzen 7 9700X (Zen 5 / single CCD)

I picked a **Zen 5 with 8 cores / 16 threads on a single CCD**. On `lscpu` the caches are `L1d 384 KiB`, `L1i 256 KiB`, `L2 8 MiB` (8 instances each), with a single shared `L3 32 MiB` holding them together.

Higher models with 12 cores or more split across two CCDs, and core-to-core talk crosses the Infinity Fabric, adding latency and splitting the L3. With a single CCD, every thread shares one uniform L3, so there's less spread in performance from thread placement, in Rust parallel builds and network load tests alike. Full-width `AVX-512` in the Zen 5 generation suits testing too.

### GPU: Radeon RX 9060 XT (RDNA 4 / Navi 44)

With Arch Linux (`7.3.6-zen1-2-zen`) and Hyprland, what mattered to me was that **it works end to end with the in-kernel `amdgpu` (DRM 3.64) and Mesa `26.3.1` (`radeonsi` / `ACO`)**. No worrying about DKMS builds for an outside driver, and I can trace KMS and the drawing pipeline as they are. With `Navi 44` (`gfx1200`, 16 GiB VRAM), there's room left for compute tests later too.

### RAM: 64 GB

64 GB in real capacity (the OS sees `60 Gi`, including the iGPU share and so on). Big builds with LTO on, test VMs, and a browser open at the same time all fit without spilling into swap.

Detailed measurement logs will move to `WorkLogs` later.
