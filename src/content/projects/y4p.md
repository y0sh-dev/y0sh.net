---
title: "y4p"
date: 2026-12-13
updated: 2026-12-13
description: "Wayland 向けに単一常駐プロセスと有界リソースで組んだ Rust 製クリップボードマネージャ。"
tags: ["rust", "wayland", "clipboard", "cli", "project"]
lang: "ja"
translationKey: "y4p"
status: "paused"
pinned: true
featured: true
repo: "https://github.com/y0sh-dev/y4p"
language: "Rust"
license: "GPL-3.0-or-later"
draft: false
---

## 概要

以前は `wl-paste --watch` をテキスト用と画像用で 2 本並べて `cliphist` へ流す構成を使っていましたが、監視プロセスが増えるうえ、履歴や画像キャッシュの上限を手元で細かく縛りにくい点が気になっていました。そこで、クリップボードの監視・IPC 応答・永続化を 1 つの常駐バイナリへまとめるために作ったのが `y4p` です。

## 設計思想

対象は `ext-data-control-v1` を実装した Wayland コンポジタ（自分は Hyprland 上で運用）に絞りました。X11 互換レイヤーや GNOME（Mutter）・KWin 向けの汎用対応を捨てたことで、Wayland のプロトコル処理にそのまま向き合える構成にしています。

保存先はメタデータ・テキストを `$XDG_DATA_HOME/y4p/y4p.sqlite`、画像や GIF などの実体ペイロードを SHA3-256 で重複排除して `$XDG_CACHE_HOME/y4p/` へ分ける形を採りました。履歴の肥大化を防ぐため、Pin を立てていない履歴は既定 **256 件**、キャッシュディレクトリの総量は **512 MiB** の LRU クォータで打ち止めにしています。Pin 済みのレコードはローテーションからもキャッシュ退避からも外しています。

画像は既定では無加工のバイト列のまま保存し、`[image] sanitize = true` を有効にしたときだけ ImageMagick でメタデータを落とします。また、常駐デーモン層では `unwrap`・`expect`・`panic!` を lint で禁止し、予期しない入力や過負荷が来てもプロセスを落とさずエラー応答や処理の間引きでやり過ごす作りにしました。

## 構成と振る舞い

リポジトリはルートバイナリと `crates/` 配下の 6 クレート（`core` / `storage` / `image` / `wayland` / `cli` / `daemon`）で構成し、依存がすべて内側の `core` へ向かうように整理しています。

ユーザーごとの Unix ドメインソケットでデーモンと IPC を行いますが、SQLite を **WAL モード** で開いているため、`list`・`search`・`show` のような参照系コマンドはデーモンを経由せず CLI から DB を直接読めます。登録・削除・Pin 変更などの更新系だけを IPC 経由でデーモンへ渡します。

コマンドは `daemon`・`list`・`search`・`copy-to`・`show`・`store`・`paste-from`・`pin` / `unpin`・`delete` / `wipe`・`status` / `pause` / `resume`・`stats`・`doctor` を用意し、表示位置ではなく不変の ID でレコードを指せます。設定は `$XDG_CONFIG_HOME/y4p/y4p.toml`（および `Y4P_MAX_HISTORY`）で変えられます。

取得する MIME は、画像系（PNG / WebP / JPEG / GIF / SVG / AVIF / BMP）と `uri-list`、プレーンテキスト、HTML / JSON / XML の順に優先します。RTF は既定で `[mime] drop_rtf = true` として候補から外しています（設定で切り替え可能）。また、パスワード管理ツール由来の秘匿 MIME ヒント（`password` / `secret` / `keepass` 等）を検知した場合は履歴へ保存しません。

### おまけ：`y4p-rofi`

`y4p` 本体には GUI やランチャー連携を入れず、UNIX パイプライン向けの CLI 出力だけに絞りました。その代わり、Rofi の script mode から履歴を一覧・検索して貼り付けたい場面向けに、小さな補助バイナリとして [y4p-rofi](https://github.com/y0sh-dev/y4p-rofi) を別リポジトリで切り出しています。

## インストール

```bash
git clone https://github.com/y0sh-dev/y4p.git
cd y4p
cargo build --release
sudo cp target/release/y4p /usr/local/bin/
```

Arch Linux では同梱の `contrib/packaging/PKGBUILD` でも入ります。常駐は `mkdir -p ~/.config/systemd/user` して `contrib/systemd/y4p.service` を置き、`systemctl --user daemon-reload` のあと `systemctl --user enable --now y4p.service`。確認は `y4p status` と `y4p doctor`。

## 非目標

何でも載せて壊れやすくなるのを避けるため、以下は対象外としました。

- 画像の編集機能や、全履歴を無制限に残すアーカイブ用途
- 端末間で履歴を同期する機能
- 暗号化ボールトとしてのシークレット管理（秘匿 MIME ヒントの除外は、あくまで履歴への誤記録を防ぐフィルタです）

## 状態と履歴

- 状態: 一時停止（`v1.0.0` で機能完成・保守フェーズ）
- 当初作りたかった機能は `v1.0.0` で一通り揃ったため開発は止めており、Wayland プロトコルや依存クレート側の破壊的変更に追従する必要が出たときだけ手を入れる方針です。

## リンク

- リポジトリ: [github.com/y0sh-dev/y4p](https://github.com/y0sh-dev/y4p)
- コンパニオン（Rofi 連携）: [github.com/y0sh-dev/y4p-rofi](https://github.com/y0sh-dev/y4p-rofi)
