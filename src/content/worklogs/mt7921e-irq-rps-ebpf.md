---
title: "mt7921e (wlan0) の IRQ / RPS / RFS / Flow-Limit を bpftrace で実測した記録"
date: 2026-12-11
updated: 2026-12-11
description: "Arch Linux (7.2.14-zen) 上の mt7921e で IRQ・RPS・RFS・Flow Limit の RX スタック内レイテンシと落とし穴を bpftrace で検証したログ。"
tags: ["linux", "network", "ebpf", "bpftrace", "mt7921e", "worklog"]
lang: "ja"
environment: "Linux 7.2.14-zen1-1-zen / Ryzen 7 9700X / mt7921e"
featured: true
draft: false
---

Wi-Fi 受信時のカーネル RX スタック内レイテンシを詰めるため、以前から入れていたネットワーク調整（IRQ 固定、RPS、RFS、Flow Limit）が意図どおりに動いているかを `bpftrace` で切り分けました。

結果として、良かれと思って有効にしていた RFS が RPS を静かに上書きしていた点や、`bpftrace` 側の集計粒度によって差が隠れていた点が見つかったため、環境・手順・実測値・計測の限界をそのまま残します。

## 検証環境と前提

- **OS / カーネル**: Arch Linux / `Linux 7.2.14-zen1-1-zen`
- **CPU**: AMD Ryzen 7 9700X（論理 CPU `0-15`）
- **対象 NIC**: `mt7921e`（`wlan0`、単一 RX キュー `rx-0`、PCI-MSI IRQ 1 本、`irqbalance` 非稼働）
- **計測ツール**: `bpftrace v0.27.1`、`iperf3`（公開 iperf3 サーバ対向、`30s`）

単一キューの Wi-Fi NIC であるため、ハードウェア側で複数コアへ RX を振り分ける RSS は使えず、ソフトウェア側（RPS / RFS / Flow Limit）の挙動がそのまま表に出ます。

## 検証方法と計測区間

### 比較した 4 グループ

すべての実験グループで `wlan0` 側の `rps_flow_cnt=0` および `net.core.rps_sock_flow_entries=0` を明示し、RFS を無効化した状態で条件を切り替えました。

| グループ | IRQ 親和性 | RPS マスク | RFS | Flow Limit | `netdev_max_backlog` |
|---|---|---|---|---|---|
| `G1` (Baseline) | `0-15` | `0`（無効） | 無効 | `0`（無効） | `1000` |
| `G2` (IRQ 固定) | `2-3` | `0`（無効） | 無効 | `0`（無効） | `1000` |
| `G3` (IRQ + RPS) | `2-3` | `0030`（CPU 4–5） | 無効 | `0`（無効） | `1000` |
| `G4` (Full) | `2-3` | `0030`（CPU 4–5） | 無効 | `0030`（CPU 4–5） | `256`（掃引時 `64/32/16/8`） |

### 計測区間

自作の `bpftrace` スクリプトで測っているのは NIC への物理到着時刻ではなく、**post-GRO の `netif_receive_skb`（`netif_receive_skb_entry` / `list_entry` 含む）を起点としたカーネル RX スタック内の 2 区間** です。

```text
netif_receive_skb (post-GRO) ──▶ tcp_queue_rcv / udp_queue_rcv_one_skb  (ソケットキュー投入遅延)
                             └─▶ sock:sk_data_ready                     (読み出し可能通知までの遅延)
```

あわせて `wlan0` トラフィック処理中の `NET_RX_SOFTIRQ` 実行回数・CPU 分布、`ksoftirqd` スレッドのコンテキストスイッチ回数、`kfree_skb`（理由 `CPU_BACKLOG`）によるバックログドロップ数を記録しました。遅延ヒストグラムは 1 us 刻みの線形バケット（`lhist(..., 0, 64, 1)`）を使用しています。

## 検証結果

### 1. 4 グループ比較（`iperf3` `30s` / `8` ストリーム）

| 指標 | `G1` (Baseline) | `G2` (IRQ 2-3) | `G3` (IRQ+RPS 4-5) | `G4` (Full, backlog=256) |
|---|---|---|---|---|
| 観測パケット数（post-GRO） | `241,387` | `242,396` | `243,585` | `244,604` |
| `netif_receive_skb` 実行 CPU | CPU 0–15 | CPU 0–15 | CPU 4, 5 のみ | CPU 4, 5 のみ |
| `wlan0` 向け `NET_RX_SOFTIRQ` | `0` | `0` | `103,554` (CPU 4, 5) | `106,224` (CPU 4, 5) |
| ソケット投入遅延 (p50/p95/p99/p99.9) | `<= 4 / 9 / 13 / 21 us` | `<= 4 / 9 / 13 / 21 us` | `<= 1 / 1 / 5 / 8 us` | `<= 1 / 2 / 5 / 8 us` |
| `sk_data_ready` 遅延 (p50/p95/p99/p99.9) | `<= 4 / 9 / 14 / 22 us` | `<= 4 / 9 / 14 / 22 us` | `<= 1 / 2 / 6 / 9 us` | `<= 1 / 2 / 6 / 9 us` |
| `ksoftirqd` 切替回数（合計） | `17,556` | `24,592` | `27,518` | `28,648` |
| `CPU_BACKLOG` ドロップ数 | `0` | `0` | `0` | `0` |

- `G1` と `G2` は遅延分布がほぼ一致しました。`irqbalance` が非稼働のため、`mt7921e` の PCI-MSI IRQ は `smp_affinity_list` を `0-15` にしても `2-3` にしても `effective_affinity_list` が単一コア（CPU 3）に張り付いていたためです。
- RFS を切った Pure RPS（`G3`）では、post-GRO からソケットキュー投入／`sk_data_ready` までの p99.9 が `21–22 us` から `8–9 us`（p95 は `9 us` から `1–2 us`）へ短縮しました。
- 一方で、RPS により CPU 4–5 へ SoftIRQ をオフロードするとそちらでも `ksoftirqd` が起きるため、コンテキストスイッチの総数は減らず、むしろ `17,556`（`G1`）から `27,518`（`G3`）へ増えています。

### 2. Flow Limit と `netdev_max_backlog` の掃引（`G4`, `30s` / `4` ストリーム）

| `netdev_max_backlog` | 観測パケット数 | `CPU_BACKLOG` ドロップ | ソケット投入遅延 (p99 / p99.9) | `sk_data_ready` 遅延 (p99 / p99.9) | `ksoftirqd` 切替回数 |
|---|---|---|---|---|---|
| `64` | `244,392` | `0` | `<= 5 / 9 us` | `<= 6 / 10 us` | `37,902` |
| `32` | `213,990` | `0` | `<= 5 / 9 us` | `<= 6 / 11 us` | `19,676` |
| `16` | `235,598` | `2` | `<= 5 / 9 us` | `<= 6 / 11 us` | `21,762` |
| `8` | `229,047` | `157` | `<= 5 / 10 us` | `<= 6 / 11 us` | `21,686` |

`net.core.flow_limit_cpu_bitmap=0030` を有効にしても、`netdev_max_backlog=256`〜`32` の範囲ではバックログが溢れず、ドロップは `16`（2 件）と `8`（157 件）まで絞って初めて発生しました。通常の Wi-Fi 帯域では Flow Limit がテールレイテンシを改善する場面はありませんでした。

## 検証で見つかった設定・計測側の罠

1. **RFS が RPS（`rps_cpus=0030`）を静かに上書きしていた**
   - 従来の設定では `/sys/class/net/wlan0/queues/rx-0/rps_cpus` に `0030` を書きつつ、`rx-0/rps_flow_cnt=8192` と `net.core.rps_sock_flow_entries=32768` を併用していました。Linux カーネルの `get_rps_cpu()` は RFS が有効だとソケットの直近の `recv()` / `poll()` 実行 CPU を優先するため、CPU 4–5 への固定が効かずアプリ側の CPU 0–15 へ散っていました。
2. **log2 の `hist()` が 2–4 倍の差を潰していた**
   - 初期の `bpftrace` 計測では 2 冪刻みの `hist()` を使っていたため、99% 以上のサンプルが `<= 8 us` や `<= 16 us` のバケツに丸まり、`G1` と `G3` の差が見えませんでした。1 us 刻みの `lhist` へ変えて初めて差が切り分けられました。
3. **プロセスコンテキストの `tcp_queue_rcv` による誤認**
   - `tcp_queue_rcv` は SoftIRQ 内だけでなく、アプリがソケットロックを解放する `release_sock()` 経由のプロセスコンテキストでも呼ばれます。SoftIRQ とプロセスコンテキストを分けずに CPU 別パケット数を数えると、RPS 無効の `G1`/`G2` でも全 CPU に処理が分散しているように見えました。

## 計測環境の限界と前提条件

この結果を読むうえでの制約は次のとおりです。

- **対向と無線区間の揺らぎ**: トラフィック生成は LAN 内の有線直結ではなく公開 `iperf3` サーバを相手にしており、Wi-Fi 区間と外部経路の変動を含みます。実際、バックログ掃引でも試行ごとに総受信パケット数は `213,990`〜`244,392` の幅で揺れています。
- **計測範囲**: 計測対象は post-GRO の `netif_receive_skb` から `sk_data_ready` までのカーネル内区間に限られます。NIC の物理受信から GRO 完了まで、およびアプリケーションの `recv()` 完了までの時間は含みません。
- **ヒストグラム分解能**: 1 us 刻み・上限 64 us の `lhist` を使用しているため、1 us 未満のサブマイクロ秒差や 64 us 超の詳細分布は丸められます。

## 現時点の整理

- RX スタックのテールレイテンシだけを下げる目的なら、`G3` 相当（IRQ `2-3`、`rps_cpus=0030`、**RFS 無効・Flow Limit 無効**、`netdev_max_backlog=1000` 程度）が最も素直でした。
- `ksoftirqd` のコンテキストスイッチ数を抑えたい場合は RPS も無効化し、IRQ 固定のみ（`G2` 相当）に戻す方がトレードオフとして整合します。
