---
title: "What I tried against mt7921e instability, and how ASPM + GRO-off settled it"
date: 2026-12-14
updated: 2026-12-14
description: "About four months of trial and error with an mt7921e (MT7922) on Arch Linux, ending at PCIe ASPM off plus GRO off — facts, hypothesis, and unknowns kept separate."
tags: ["linux", "arch", "network", "mt7921e", "wifi", "worklog"]
lang: "en"
translationKey: "mt7921e-stabilization-gro-iwd"
environment: "Arch Linux (7.3.8-zen) / mt7921e (MT7922) / systemd-networkd + iwd"
draft: false
---

For about four months after installing Arch Linux in November 2025, until around March 2026, I had trouble with `mt7921e` (`wlan0`) instability. The symptoms at the time were these three:

- Unstable reconnects
- No connection after waking from sleep or after leaving the machine idle for hours
- Dropping, or failing to reconnect, during heavy traffic such as games

It has since settled with a combination of **PCIe ASPM disabled** and **GRO (Generic Receive Offload) disabled**. GRO off looks unrelated at first glance, though. So I checked the kernel-side behavior on the actual machine and am leaving the facts and the hypothesis separated.

## Environment checked (as of 2026-12-14)

Rolling updates keep moving the versions, but the machine's configuration when this was written up is:

- Device / driver: `14c3:0616` (ASIC `79220010` / MT7922 802.11ax), in-tree `mt7921e`
- Kernel / firmware: `Linux 7.3.8-zen1-1-zen` / `linux-firmware 20261124-1` (WM FW `20261027` build)
- Networking: `systemd 262.2-1` (`systemd-networkd` + `systemd-udevd`) / `iwd 3.12-2`

## What I did, and what happens inside the kernel

### 1. Disabling PCIe ASPM (from early on)

Given the known `mt7921e` issues, I disabled ASPM at every layer — `modprobe`, kernel boot arguments, and BIOS — right after installing. `disable_clc=1` is in there too.

- `/etc/modprobe.d/mt7921e.conf`: `options mt7921e disable_aspm=1`
- `/etc/modprobe.d/mt7921.conf`: `options mt7921_common disable_clc=1`
- Kernel boot argument (`/proc/cmdline`): `pcie_aspm=off`
- BIOS setting: PCIe ASPM disabled

The boot log shows both `PCIe ASPM is disabled` and `mt7921e ...: disabling ASPM L1`. In sysfs the power state reads `power_state: D0`, `control: on`, `runtime_status: active`, with `runtime_suspended_time` still at `0`. At the time I checked, power-state transitions on both the PCIe link layer and the Runtime PM side were being held off.

In fact, the drops during heavy traffic such as games settled at this point. The failure to reconnect after long idle periods or after waking from sleep remained, though.

### 2. Disabling GRO and surrounding settings (March 2026 – present)

After that, I added `GenericReceiveOffload=no` (tried via `ethtool` at first; now written in `/etc/systemd/network/10-wifi.link`, applied by `systemd-udevd`). Since settling on this combination, the connection failures after long idle periods and after waking from sleep have not occurred either.

```ini
# /etc/systemd/network/10-wifi.link (excerpt)
[Link]
Name=wlan0
TransmitQueueLength=700
TCQDisc=cake
AllMulticast=no
GenericReceiveOffload=no
LargeReceiveOffload=no
```

`ethtool -k wlan0` shows `generic-receive-offload: off`. `ethtool -c wlan0` returns `Operation not supported`, so interrupt coalescing cannot be set through ethtool. `LargeReceiveOffload=no` was `[fixed]` and already `off`. `RxBufferSize=max` and `TxBufferSize=max` are also written, but `ethtool -g wlan0` reports `n/a`, so their effect is unverified.

An interesting point: even though `/etc/iwd/main.conf` had `PowerSave=off` under `[General]`, running `iw dev wlan0 get power_save` on the machine returned `on`. Checking `man 5 iwd.config` showed why: `[General]` has no `PowerSave` key at all, so the line was silently ignored. To disable power save in `iwd`, the key is `PowerSaveDisable` under `[DriverQuirks]` (a comma-separated list of drivers or globs):

```ini
# /etc/iwd/main.conf (valid syntax for disabling power save in iwd)
[DriverQuirks]
PowerSaveDisable=mt7921e
```

As a result, the setup was actually stable with 802.11-side Power Save left `on`. The old NetworkManager `wifi.powersave = 2` and `sysctl` `net.*` tweaks are also in place, so which of these is the main factor has still not been isolated.

## Hypothesis: why this combination stabilized it

My read is that the `mt7921e` (driver/firmware) is unstable in power-state transitions and wake-ups during idle gaps between processing.

First, `disable_aspm=1` and friends keep the PCIe bus side in `D0` at all times, sealing off wake-up delays and timeouts from L1 transitions. On top of that, `gro off` stops packet merging inside NAPI polling (`napi_gro_receive()`), so received `sk_buff`s flow up the stack in small pieces as they are.

It is not a setting that directly changes the chip's interrupt interval. Even so, by changing how the upper TCP/IP stack receives in small pieces and responds (ACKs and the like), it may end up creating a state that never gives the chip a half-hearted idle judgment. That is the hypothesis.

## What can and cannot be said at this point

### Confirmed on this machine

- Since settling on this combination in March 2026, the same symptoms have not recurred through December.
- The PCIe side is fixed at `D0` / `active` (`disabling ASPM L1`), and the receive side has `generic-receive-offload: off` applied.
- It stayed stable even with 802.11-side `power_save` still `on` (because the invalid `PowerSave=off` key was ignored), so disabling power save on the `iwd` side is unlikely to have been the decisive factor.

### Not isolated

- Changing packet-processing granularity concerns behavior inside running NAPI polling and Runtime PM. A direct causal link to OS-wide suspend/resume (D3cold wake-up, FW reload) cannot be asserted.
- March 2026, when ethtool went in, also overlaps updates to `linux-zen` (`6.18.13` → `6.19.6`–`6.19.10`) and `linux-firmware` (`20260221-1` → `20260309-1`). Updates have continued since, to `7.3.8-zen` / `20261124-1`, and including the `iwd` migration and `sysctl` tweaks, another fix may have been the effective one.
- That said, reports mentioning similar power-management and wake-up trouble exist even on `20260309-1` and later, and on kernel 7.x environments. So it is hard to conclude that updates alone fixed it naturally, either.
- The `mt7921e` power-state machine lives inside MediaTek's proprietary firmware, so how the inside reacts to changes in packet flow cannot be proven.

Turning GRO off removes receive aggregation, so the effect on CPU load and throughput itself is unmeasured. Within the range of handling Wi-Fi-class bandwidth on a recent GHz-class desktop CPU, though, there has been no noticeable hindrance. A laptop where battery life matters would be a different story, but on a desktop I am keeping this setup, prioritizing stability.
