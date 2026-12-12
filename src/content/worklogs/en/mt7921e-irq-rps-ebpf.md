---
title: "Measuring IRQ / RPS / RFS / Flow-Limit on the mt7921e (wlan0) with bpftrace"
date: 2026-12-11
updated: 2026-12-12
description: "A bpftrace log of RX-stack latency and pitfalls for IRQ, RPS, RFS, and Flow Limit on an mt7921e under Arch Linux (7.2.14-zen)."
tags: ["linux", "network", "ebpf", "bpftrace", "mt7921e", "worklog"]
lang: "en"
translationKey: "mt7921e-irq-rps-ebpf"
environment: "7.2.14-zen / mt7921e"
repo: "https://github.com/y0sh-dev/linux-rx-rps-bench"
featured: true
draft: false
---

On a modern Linux kernel, do seemingly legacy manual IRQ pinning and RPS (software steering of received packets) still have an edge? To check, I measured RX-stack latency on the `mt7921e` (`wlan0`) with `bpftrace`.

In this environment (no `irqbalance`, a single PCI-MSI IRQ), IRQ affinity alone left `G1` and `G2` stuck on the same core, so the effect of IRQ pinning by itself could not be isolated. On the other hand, in `G3`, where RFS (dynamic steering based on flow history) was turned off and manual RPS was allowed to work, tail latency (p99.9) fell from `20–22 us` to **`7–8 us`**, about 3x shorter. The number of `ksoftirqd` context switches roughly doubles, though.

As a side find, my previous setup had RFS quietly overriding RPS, and `bpftrace` aggregation granularity had been hiding the difference. The benchmark scripts, raw logs, and the cleaned-up reference config are published at [y0sh-dev/linux-rx-rps-bench](https://github.com/y0sh-dev/linux-rx-rps-bench).

## Environment and assumptions

- OS / kernel: Arch Linux / `Linux 7.2.14-zen1-1-zen`
- CPU: AMD Ryzen 7 9700X (logical CPUs `0-15`, single CCD)
- NIC: `mt7921e` (`wlan0`, single RX queue `rx-0`, one PCI-MSI IRQ, no `irqbalance`)
- Tools: `bpftrace v0.27.1`, `iperf3` (against a public iperf3 server, `30s`)

Unlike RSS, which spreads receive work across cores in hardware, a single-queue Wi-Fi NIC exposes the behavior of the software side — RPS / RFS / Flow Limit (local-first handling when the softirq queue overflows) — as-is.

## Method and measured spans

### The four groups compared

In every group, `rps_flow_cnt=0` on `wlan0` and `net.core.rps_sock_flow_entries=0` were set explicitly, so conditions were switched with RFS disabled. The RPS mask `0030` is hex for bits 4 and 5 (CPUs 4–5), chosen to land on physical cores of the single-CCD Ryzen 7 9700X while avoiding the SMT siblings (CPUs 12–13).

| Group | IRQ affinity | RPS mask | RFS | Flow Limit | `netdev_max_backlog` |
|---|---|---|---|---|---|
| `G1` (Baseline) | `0-15` | `0` (off) | off | `0` (off) | `1000` |
| `G2` (IRQ pinned) | `2-3` | `0` (off) | off | `0` (off) | `1000` |
| `G3` (IRQ + RPS) | `2-3` | `0030` (CPUs 4–5) | off | `0` (off) | `1000` |
| `G4` (Full) | `2-3` | `0030` (CPUs 4–5) | off | `0030` (CPUs 4–5) | `256` (`64/32/16/8` in the sweep) |

### Automation and spans

To reduce order and timing bias from manual runs, group switching, `bpftrace` probe wait, the `iperf3` run, teardown, and restore were automated in `run_bench.sh`. Two rounds were measured back to back: forward (`r1`: G1 → G2 → G3 → G4) and reverse (`r2`: G4 → G3 → G2 → G1).

`rx_irq_flow_latency.bt` does not measure physical arrival at the NIC. It measures two spans inside the kernel RX stack, starting at **`netif_receive_skb`** (including `netif_receive_skb_entry` / `list_entry`), right after the driver's GRO (merging of multiple packets).

```text
netif_receive_skb (post-GRO) ──▶ tcp_queue_rcv / udp_queue_rcv_one_skb  (socket queueing delay)
                             └─▶ sock:sk_data_ready                     (delay until readable notification)
```

`ksoftirqd` context switch counts and backlog drops from `kfree_skb` (reason `CPU_BACKLOG`) were recorded as well. Latency histograms use 1 us linear buckets (`lhist(..., 0, 64, 1)`).

## Results

### 1. Four groups, forward and reverse (`iperf3` `30s` / `8` streams)

#### Round 1 (`r1`: G1 → G2 → G3 → G4)

| Group | Packets observed | `CPU_BACKLOG` drops | Socket queueing delay (p50/p95/p99/p99.9) | `sk_data_ready` delay (p50/p95/p99/p99.9) | `ksoftirqd` switches |
|---|---|---|---|---|---|
| `G1` | `246,669` | `0` | `<= 4 / 9 / 13 / 21 us` | `<= 4 / 9 / 14 / 22 us` | `13,580` |
| `G2` | `247,886` | `0` | `<= 4 / 9 / 13 / 21 us` | `<= 4 / 9 / 14 / 22 us` | `13,048` |
| `G3` | `247,124` | `0` | `<= 1 / 1 / 3 / 7 us` | `<= 1 / 2 / 4 / 8 us` | `27,252` |
| `G4` | `247,027` | `0` | `<= 1 / 1 / 3 / 6 us` | `<= 1 / 2 / 4 / 8 us` | `36,790` |

#### Round 2 (`r2`: G4 → G3 → G2 → G1)

| Group | Packets observed | `CPU_BACKLOG` drops | Socket queueing delay (p50/p95/p99/p99.9) | `sk_data_ready` delay (p50/p95/p99/p99.9) | `ksoftirqd` switches |
|---|---|---|---|---|---|
| `G1` | `247,059` | `0` | `<= 4 / 9 / 13 / 20 us` | `<= 4 / 9 / 14 / 21 us` | `12,416` |
| `G2` | `246,984` | `0` | `<= 4 / 8 / 13 / 20 us` | `<= 4 / 9 / 14 / 21 us` | `13,330` |
| `G3` | `246,866` | `0` | `<= 1 / 1 / 3 / 7 us` | `<= 1 / 2 / 4 / 8 us` | `26,052` |
| `G4` | `247,001` | `0` | `<= 1 / 1 / 4 / 7 us` | `<= 1 / 2 / 5 / 8 us` | `31,964` |

`G1` and `G2` came out nearly identical in both `r1` and `r2`. With `irqbalance` not running, the PCI-MSI IRQ's `effective_affinity_list` stayed stuck on a single core (CPU 3) whether `smp_affinity_list` was `0-15` or `2-3`. Under these conditions, the effect of IRQ pinning alone is not measured independently.

Pure RPS with RFS off (`G3`), on the other hand, brought p95 and p99.9 down a lot, with tail latency about 3x shorter for both socket queueing and `sk_data_ready`. But offloading SoftIRQ to CPUs 4–5 wakes `ksoftirqd` there too, so total context switches roughly double versus `G1`/`G2`.

### 2. Flow Limit and `netdev_max_backlog` sweep (`G4`, `30s` / `4` streams)

`G4` (8 streams, `backlog=256`) came out nearly the same as `G3`, so `netdev_max_backlog` was swept lower to find where Flow Limit actually fires.

| `netdev_max_backlog` | Packets observed | `CPU_BACKLOG` drops | Socket queueing delay (p99 / p99.9) | `sk_data_ready` delay (p99 / p99.9) | `ksoftirqd` switches |
|---|---|---|---|---|---|
| `64` | `244,392` | `0` | `<= 5 / 9 us` | `<= 6 / 10 us` | `37,902` |
| `32` | `213,990` | `0` | `<= 5 / 9 us` | `<= 6 / 11 us` | `19,676` |
| `16` | `235,598` | `2` | `<= 5 / 9 us` | `<= 6 / 11 us` | `21,762` |
| `8` | `229,047` | `157` | `<= 5 / 10 us` | `<= 6 / 11 us` | `21,686` |

Even with `net.core.flow_limit_cpu_bitmap=0030` enabled, no drops occurred at `backlog=64` or `32` (or at `256` with 8 streams); the queue only overflowed once squeezed to `16` (2 drops) and `8` (157 drops). Under this Wi-Fi bandwidth and load, no tail-latency improvement from Flow Limit was observed.

## Traps found in config and measurement

1. RFS was quietly overriding RPS (`rps_cpus=0030`)
   My previous setup wrote `0030` to `/sys/class/net/wlan0/queues/rx-0/rps_cpus` while also using `rx-0/rps_flow_cnt=8192` and `net.core.rps_sock_flow_entries=32768`. The kernel's `get_rps_cpu()` prefers the CPU where the socket most recently ran `recv()` / `poll()` when RFS is enabled, so the pin to CPUs 4–5 never took effect and work scattered across the application's CPUs 0–15.
2. log2 `hist()` was flattening a ~3x difference
   Early `bpftrace` measurement used power-of-two `hist()` buckets, so over 99% of samples rounded into `<= 8 us` or `<= 16 us` buckets and the `G1`/`G3` difference was invisible. Switching to 1 us `lhist` buckets is what made the difference separable.
3. Misreading from `tcp_queue_rcv` in process context
   `tcp_queue_rcv` is called not only in SoftIRQ but also in process context via `release_sock()`, when the application releases the socket lock. Counting packets per CPU without separating SoftIRQ from process context made it look as if work was spread across all CPUs even in `G1`/`G2`, where RPS was off.

## Limits and assumptions of this measurement

- Peer and wireless-path variation: traffic was generated against a public `iperf3` server, not a wired peer on the LAN, so Wi-Fi and external-path variation are included. `r1` / `r2` are balanced by order reversal, but in the backlog sweep (4 streams) total received packets varied per run from `213,990` to `244,392`.
- Measured range: only the in-kernel span from post-GRO `netif_receive_skb` to `sk_data_ready`. Physical receive at the NIC through GRO completion, and the application's `recv()` completion, are not included.
- Histogram resolution: 1 us buckets with a 64 us cap (`lhist`), so sub-microsecond differences and the detailed distribution beyond 64 us are rounded off.

## Where this lands for now

To the question "does manual IRQ/RPS pinning still work on modern Linux": on a single-queue NIC with `irqbalance` not running, IRQ pinning alone makes no difference, while **Pure RPS (`G3`) — RFS off, steering to physical cores — still has room to cut RX-stack latency by about 3x**. That is this run's answer.

So if RX-stack tail latency is the priority, take `G3` (IRQ `2-3`, `rps_cpus=0030`, RFS off, Flow Limit off, `netdev_max_backlog=1000`; the published repo's `configs/` is organized around this setup). If keeping `ksoftirqd` context switches near half matters more, disable RPS as well and fall back to the `G1` / `G2` shape.
