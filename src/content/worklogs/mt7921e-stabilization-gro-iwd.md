---
title: "mt7921e の不安定さに対して試したことと、ASPM + GRO 無効化に落ち着いた記録"
date: 2026-12-14
updated: 2026-12-14
description: "Arch Linux 上の mt7921e (MT7922) で約 4 ヶ月試行錯誤し、PCIe ASPM 無効化と GRO オフの組み合わせで安定するまでの事実・仮説・不明点の整理。"
tags: ["linux", "arch", "network", "mt7921e", "wifi", "worklog"]
lang: "ja"
translationKey: "mt7921e-stabilization-gro-iwd"
environment: "Arch Linux (7.3.8-zen) / mt7921e (MT7922) / systemd-networkd + iwd"
draft: false
---

2025 年 11 月に Arch Linux を導入してから約 4 ヶ月間、2026 年 3 月頃まで `mt7921e`（`wlan0`）の不安定さに悩まされました。当時起きていた症状は次の 3 つです。

- 再接続の不安定さ
- スリープ復帰時や数時間の放置後に繋がらなくなる
- ゲームなどの高負荷通信中に落ちる、または繋がらなくなる

現在は **PCIe ASPM の無効化** と **GRO（Generic Receive Offload）の無効化** の組み合わせで落ち着いています。ただ、GRO オフは一見無関係にも見えます。そこで、カーネル側の挙動を実機で確認したうえで、手元の事実と仮説を分けて残します。

## 確認環境（2026-12-14 時点）

ローリングアップデートで版数は進み続けていますが、記事整理時点の実機構成は以下のとおりです。

- デバイス / ドライバ: `14c3:0616`（ASIC `79220010` / MT7922 802.11ax）、in-tree の `mt7921e`
- カーネル / ファームウェア: `Linux 7.3.8-zen1-1-zen` / `linux-firmware 20261124-1`（WM FW `20261027` ビルド）
- ネットワーク: `systemd 262.2-1`（`systemd-networkd` + `systemd-udevd`） / `iwd 3.12-2`

## 採った対処と、カーネル内で起きていること

### 1. PCIe ASPM の無効化（導入初期〜）

`mt7921e` の既知の問題を踏まえ、導入直後から `modprobe`・カーネル起動引数・BIOS の各層で ASPM を無効化しました。あわせて `disable_clc=1` も入れています。

- `/etc/modprobe.d/mt7921e.conf`: `options mt7921e disable_aspm=1`
- `/etc/modprobe.d/mt7921.conf`: `options mt7921_common disable_clc=1`
- カーネル起動引数（`/proc/cmdline`）: `pcie_aspm=off`
- BIOS 設定: PCIe ASPM を無効化

起動ログを見ると `PCIe ASPM is disabled` と `mt7921e ...: disabling ASPM L1` の両方が出ています。sysfs 上の電源状態も `power_state: D0`、`control: on`、`runtime_status: active` で、`runtime_suspended_time` は `0` のままです。確認した時点では、PCIe リンク層と Runtime PM 側の省電力移行が抑えられていました。

実際、この時点でゲームなどの高負荷時に通信が落ちる問題は落ち着きました。一方、長時間の放置後やスリープ復帰後に繋がらなくなる症状は残りました。

### 2. GRO の無効化と周辺設定（2026 年 3 月〜現在）

その後、`GenericReceiveOffload=no` を入れました（当初は `ethtool` で試し、現在は `systemd-udevd` が適用する `/etc/systemd/network/10-wifi.link` へ記載）。この組み合わせにして以降、長時間放置後やスリープ復帰後の接続不能も起きなくなっています。

```ini
# /etc/systemd/network/10-wifi.link（抜粋）
[Link]
Name=wlan0
TransmitQueueLength=700
TCQDisc=cake
AllMulticast=no
GenericReceiveOffload=no
LargeReceiveOffload=no
```

`ethtool -k wlan0` では `generic-receive-offload: off` になっています。`ethtool -c wlan0` は `Operation not supported` となり、ethtool 経由での割り込みコアレッシング設定には対応していません。`LargeReceiveOffload=no` は `[fixed]` で元から `off` でした。また、`RxBufferSize=max` と `TxBufferSize=max` も書いてありますが、`ethtool -g wlan0` は `n/a` のため効果は未確認です。

興味深い点として、`/etc/iwd/main.conf` の `[General]` に `PowerSave=off` と書いていたにもかかわらず、実機で `iw dev wlan0 get power_save` を叩くと `on` のままでした。`man 5 iwd.config` を確認したところ、そもそも `[General]` に `PowerSave` というキー自体が存在せず、設定が無視されていたのが原因です。`iwd` で省電力を切るには、`[DriverQuirks]` に `PowerSaveDisable=mt7921e`（ドライバ名のカンマ区切りまたは glob）と書く必要があります。

```ini
# /etc/iwd/main.conf（iwd で省電力を切る場合の正しい書式）
[DriverQuirks]
PowerSaveDisable=mt7921e
```

結果として、802.11 側の Power Save は実は `on` のまま今の環境が安定していたことになります。旧 NetworkManager の `wifi.powersave = 2` や `sysctl` による `net.*` 調整も入っていますが、どれが主因かは切り分けきれていません。

## 仮説：なぜこの組み合わせで安定したのか

自分の見立てでは、`mt7921e`（ドライバー／ファームウェア）は処理の合間のアイドル区間で、電力ステートの切り替えと復帰が不安定です。

まず `disable_aspm=1` 等で PCIe バス側を常時 `D0` に保ち、L1 移行による復帰遅延やタイムアウトを封じます。そのうえで `gro off` により NAPI ポーリング（`napi_gro_receive()`）内でのパケット結合を止め、受信した `sk_buff` を細かい単位でそのまま上位スタックへ流します。

直接チップの割り込み間隔を変える設定ではありません。それでも、上位の TCP/IP スタックが細切れに受け取って応答（ACK など）を返す流れが変わることで、結果的に「チップに中途半端なアイドル判定を与えない」状態を作れているのではないか、というのが仮説です。

## 現時点で言えること・言えないこと

### 手元で確認できていること

- 2026 年 3 月にこの組み合わせへ揃えて以降、12 月現在まで同じ症状は再発していません。
- PCIe 側は `D0` / `active`（`disabling ASPM L1`）で固定され、受信側は `generic-receive-offload: off` が適用されています。
- 802.11 側の `power_save` が `on` の状態（`PowerSave=off` が無効キーで未適用）でも安定していたため、`iwd` 側で省電力を切ったことが決め手になった可能性は低そうです。

### 切り分けきれていないこと

- パケット処理の粒度を変える手法は、稼働中の NAPI ポーリングや Runtime PM 側の挙動に関わる話です。OS 全体のサスペンド／レジューム（D3cold 復帰や FW 再ロード）と直接つながる因果までは言い切れません。
- `ethtool` を入れた 2026 年 3 月は、`linux-zen`（`6.18.13` → `6.19.6`〜`6.19.10`）や `linux-firmware`（`20260221-1` → `20260309-1`）の更新時期とも重なっています。その後も `7.3.8-zen` / `20261124-1` まで更新が続いており、`iwd` 移行や `sysctl` 調整を含め、別の修正が効いた可能性は残ります。
- ただ、`20260309-1` 以降やカーネル 7.x 系環境でも同様の省電力・復帰周りの不調に言及する報告は見かけます。そのため、アップデートだけで自然に直ったとも言い切りにくい状態です。
- `mt7921e` の省電力ステートマシンは MediaTek 製のプロプライエタリなファームウェア内部にあり、パケット流量の変化に対して内部がどう反応しているかは証明できません。

GRO を切ると受信パケットの集約が効かなくなるため、CPU 負荷やスループットへの影響自体は実測していません。ただ、近年の GHz クラスのデスクトップ CPU で Wi-Fi 程度の帯域を扱う範囲では、体感上の支障は出ていません。バッテリー持ちが絡むノート PC なら事情は変わりますが、デスクトップ環境では安定性を優先してこのまま運用しています。
