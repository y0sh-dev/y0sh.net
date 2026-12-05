---
title: "Audio & Hardware"
date: 2026-12-06
updated: 2026-12-06
description: "PipeWire のクロック・リサンプリング設計、EasyEffects 32 バンド EQ の数値意図、Zen 5 / RDNA 4 の低レイヤー選定理由。"
tags: ["audio", "pipewire", "easyeffects", "hardware", "setup"]
lang: "ja"
draft: false
---

[Setup](/setup/) の `Current Stack` に並べた音周りと PC 本体の構成について、設定値と選定理由を記します。

## 出力デバイスと信号経路

オーディオインターフェースには Audio-Technica `AT-UMX3` を使い、出力先を用途で切り替えています。

- イヤホン: Moondrop `LAN 2 REF`
- ヘッドホン: Audio-Technica `ATH-A500Z`
- スピーカー: Creative `Pebble V2`

音声出力は終日使うため、音の分離と聴き疲れの少なさを基準に選びました。`AT-UMX3`（USB Audio `Altset 2`）は `/proc/asound/ATUMX3/stream0` 上で `S24_3LE`（24-bit）、`44100`〜`192000 Hz` に対応します。

## PipeWire のクロック設計とリサンプリング

音声基盤は `PipeWire`（`1.6.12`）に統合しています。`pipewire.conf.d/clock-rate.conf` で指定した基準値は **`44100 Hz` / `quantum 512`**（`min 128`、`max 2048`、`limit 8192`）です。

```text
Apps (pulse/native, F32) -> easyeffects_sink (F32 / 44100 Hz) -> AT-UMX3 (S24_3LE / 44100 Hz)
```

`pipewire.conf` の既定値 `48000 Hz` を `44100 Hz` に上書きしつつ、`default.clock.allowed-rates` には `44100`〜`192000` の 6 系統を残しています。音楽ソースの `44.1 kHz` を基準にしつつ、`48 kHz` を要求するゲームや映像が来ればグラフ側で切り替えを許す設計です。

Vivaldi 上の YouTube 再生も、実測では `pipewire-pulse` 経由で `float32le 2ch 44100Hz`（`node.rate = "1/44100"`）として `easyeffects_sink` に流れています。`clock.power-of-two-quantum = true` により `quantum 512` 時の遅延は約 11.6 ms です。XRUN（音飛び）を出さずに応答性を保てる値としてここへ落ち着きました。

異なるレートが混在しリサンプリングが走る場面に備え、`pipewire-pulse.conf` と `client.conf` には **`resample.quality = 14`**（最大値）を指定しました。ディザは `wannamaker3`、フォーマットは `F32`、`channelmix.normalize = false` です。普段の視聴で `4` と `14` の差を聴き分けるのは難しいものの、現代の CPU 負荷では `14` 以外を選ぶ理由がありません。あわせて `pipewire.conf` で `cpu.zero.denormals = true` を有効にし、IIR フィルタの無音時に非正規化数で CPU 負荷が跳ねるのを防いでいます。

## EasyEffects と 32 バンド EQ の数値設計

再生段の音作りは `EasyEffects`（`My-EasyEQ_2+Black`）で行っています。処理順は `equalizer#0` → `convolver#0`（IR 未指定）→ `crossfeed#0`（バイパス）→ `maximizer#0` です。`bass_enhancer#0` もバイパスしています。

32 バンドの `equalizer#0` は `mode = IIR`、`APO (DR)` 実装、L/R 同一カーブ（`split-channels = false`）です。全体の振れ幅は **±1.2 dB 以内** に収めました。

| 帯域 | 型 / ゲイン / Q 値 | 設計意図 |
|---|---|---|
| `16–40 Hz` | Bell / `+0.5`〜`+1.2 dB` (`Q=0.5–0.8`) | `31.5 Hz`（`+1.2 dB`）を頂点にサブベースの土台を補う |
| `125–250 Hz` | Bell / `-0.3`〜`-1.0 dB` (`Q=0.8–1.2`) | `200 Hz`（`-1.0 dB`）を中心に中低域の籠もりを引く |
| `1–1.6 kHz` | Bell / `+0.3`〜`+0.6 dB` (`Q=1.2`) | `1.25 kHz`（`+0.6 dB`）付近で主旋律の輪郭を出す |
| `5–8 kHz` | Bell / `-0.3`〜`-0.8 dB` (`Q=1.8–1.9`) | 狭い Q 値で歯擦音と刺さる帯域だけを抜く |
| `12.5–20 kHz` | Bell + `20 kHz` Hi-shelf / `+1.0`〜`+1.2 dB` | `16–20 kHz`（`+1.2 dB`）で上の抜けを残す |

邪魔な帯域だけを小さく引くと、大きく持ち上げなくても低域の量感と高域の抜けが自然に際立ちます。前段には `input-gain = -0.25 dB` を入れました。最終段の `maximizer#0`（`threshold = -0.1 dB`、`release = 100.0 ms`）と合わせ、音圧を潰さずデジタルクリップだけを防ぐ構成です。

## ハードウェア：低レイヤー目線での選定

PC 本体は Linux カーネルでの扱いやすさと、メモリ・キャッシュ階層を基準に選びました。

### CPU: Ryzen 7 9700X（Zen 5 / 単一 CCD）

選んだのは **単一 CCD に 8 コア / 16 スレッドが載った Zen 5** です。`lscpu` 上のキャッシュは `L1d 384 KiB`、`L1i 256 KiB`、`L2 8 MiB`（各 8 インスタンス）に対し、共有の `L3 32 MiB` が 1 つにまとまっています。

12 コア以上の上位モデルは 2 基の CCD に分かれ、コア間通信で Infinity Fabric 跨ぎのレイテンシと L3 分断が起きます。単一 CCD なら全スレッドが均一な L3 を共有でき、Rust の並列コンパイルやネットワーク負荷検証でもスレッド配置による性能のブレが小さくなります。Zen 5 世代でフル幅の `AVX-512` が使える点も検証向きです。

### GPU: Radeon RX 9060 XT（RDNA 4 / Navi 44）

Arch Linux（`7.3.6-zen1-2-zen`）と Hyprland の組み合わせでは、**カーネル標準の `amdgpu`（DRM 3.64）と Mesa `26.3.1`（`radeonsi` / `ACO`）で完結する** 点を重視しました。外部ドライバの DKMS ビルドを気にせず、KMS や描画パイプラインの挙動をそのまま追えます。`Navi 44`（`gfx1200`、VRAM 16 GiB）なら、今後のコンピュート検証にも余白を残せます。

### RAM: 64 GB

実容量 64 GB（iGPU 割り当て等を含め OS 認識は `60 Gi`）です。LTO 有効の大規模ビルド、仮想環境、ブラウザを同時に開いてもスワップに逃がさずに済みます。

詳細な計測ログは、今後 `WorkLogs` 側へ切り出します。
