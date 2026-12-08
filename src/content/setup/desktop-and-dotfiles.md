---
title: "Desktop & Dotfiles"
date: 2026-12-06
updated: 2026-12-06
description: "hyprlua による Hyprland の Lua 構成、Quickshell への移行と独自 MPRIS IPC、および端末・エディタ・yadm の構成。"
tags: ["hyprland", "quickshell", "neovim", "kitty", "dotfiles", "setup"]
lang: "ja"
translationKey: "desktop-and-dotfiles"
draft: false
---

[Setup](/setup/) の `Current Stack` に並べた環境のうち、デスクトップの操作導線とそれを支える dotfiles の構成をまとめます。

## Hyprland: `hyprlua` への移行とモジュール分割

ウィンドウマネージャの Hyprland（`0.57.2`）は、`hyprlang`（`*.conf`）ではなく Lua バックエンド（`hyprlua`）で設定しています。Lua に移した一番の理由は、従来の `hyprlang` が廃止される流れを見越して先に移行を済ませておきたかったからです。

`~/.config/hypr/hyprland.lua` からモニタ・入力・外観・ウィンドウ規則など 11 個のモジュールを順に `require` する構造にしました。キーバインドは `hl.bind(..., hl.dsp.*)` の DSL で書ける一方、スクリプトなど外部から呼ぶときは `hyprctl dispatch 'hl.dsp.exit()'` のように Lua の名前空間ごと文字列で渡す約束になっています。`color.lua` に `pywal` の出力色を集約しておけるため、ボーダー配色も他ツールとズレません。

Quickshell 側のパネルとの境界は `windowrule.lua` の `hl.layer_rule` でつないでいます。`quickshell-telemetry` や `quickshell-control` といった `namespace` ごとに `blur` と `ignore_alpha` を分けて当て、パネル外側の透明な余白までぼけないように切り分けています。

## Quickshell: Eww からの移行と組み込み IPC

バーやポップアップ類は、以前の `Eww`（`yuck` + bash スクリプト）から `Quickshell`（QML + サービスシングルトン）へ乗り換えました。`Eww` はウィジェット単位では軽快な反面、パネル間の状態共有やアニメーション、シェルスクリプトを介した IPC が増えるにつれて管理が煩雑になったためです。

`shell.qml` の `ShellRoot` には `TopBar` に加え、`SystemTelemetryPanel`・`ControlCenterPanel`・`CalendarPopup`・`AudioPanel`・`NetworkPanel`・`PowerMenu` の計 7 レイヤーを載せています。どれかひとつの操作パネルや電源メニューを開いたときは他のパネルを閉じる相互排他を入れ、画面がポップアップで埋まらないようにしました。

```text
Hyprland media key -> quickshell ipc call media <action> -> activeMprisPlayer() -> Quickshell.Services.Mpris
```

メディア操作は `shell.qml` 内に `IpcHandler { target: "media" }` を置き、`Quickshell.Services.Mpris` へ直接流しています。`activeMprisPlayer()` で再生中のプレーヤーを優先して拾い、見つからなければ先頭を対象にする単純な仕組みです。Hyprland のキーバインドから `quickshell ipc call media playPause` のように直叩きできるため、外部の `playerctl` には依存していません。

見た目の破綻を防ぐ仕掛けは `Theme.qml` に寄せています。`uiScale` は `2560x1440` を基準に計算しつつ下限 `0.7` でクランプし、解像度が変わっても文字が潰れないようにしました。また、`pywal` から色を取り込むと単色系の壁紙でアクセント色（`color4`）と補助文字（`color8`）が同化することがあるため、コントラスト比が `1.35:1` を下回った場合は補助文字を `subtextDim` 側へ強制退避しています。

## 端末・エディタと `yadm` での管理

Kitty は `~/.cache/wal/colors-kitty.conf` を読み込んで配色を合わせ、背景透過（`0.74`）とフォント（`FiraCode NF` 13pt、`cell_height +2px`）だけを指定しています。透過の数値だけでは文字が背景に溶けるため、Hyprland 側のぼかし設定とセットで視認性を保つ前提です。

過去の出力を見返すときは `scrollback_pager` 経由でそのまま `nvim`（`nvim_open_term`）を開くようにしています。標準のページャよりも普段のキー操作でそのまま検索・コピーできる方が作業の途切れがありません。

Neovim は `LazyVim` を土台にしつつ、細かいストレスを潰す設定だけを足しています。たとえば `dd` や `d`、`x` で行や文字を消した拍子にヤンクしておいた内容が上書きされるのを防ぐため、削除系はブラックホールレジスタ（`"_`）へ逃がしました。また、自動フォーマットは無効（`autoformat = false`）にし、Python の LSP も `pyright` を切って `basedpyright` を使っています。テーマには `tokyonight`（`storm` + 透過）を当てたうえで、`FloatBorder` と `WinSeparator` の輝度だけを `dark3` に落とし、デスクトップ全体のトーンから浮かないようにしました。

Zsh には `NOCLOBBER` や `rm` の `trash-put` 置き換え、`pyenv --no-rehash` など誤操作防止と起動速度寄りの設定だけを置いています。これら一連の設定ファイルは `yadm` で管理しており、環境を入れ直すときも同じ構成をそのまま再現できるようにしています。もっとも、過去に使っていた `Eww` や旧 `.conf` の残骸もまだ手元には残っているため、気づいた箇所から少しずつ整理している途中です。
