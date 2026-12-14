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

`y4p` は、`ext-data-control-v1` に対応した Wayland コンポジタ向けのクリップボードマネージャです。バックグラウンドの常駐デーモンがコピー内容を監視・保存し、CLI から履歴の検索やプレビュー、復元、Pin 留めを行えます。

以前は `wl-paste --watch` をテキスト用と画像用で 2 本並べて `cliphist` へ流していました。ただ、監視プロセスが分かれるうえ、履歴件数や画像キャッシュの総量を手元で細かく縛りにくいのが気になっていました。監視・IPC・永続化を 1 つのバイナリへまとめ、リソースの上限を明示的に握れるようにしたのが `y4p` です。

X11 や GNOME・KWin 向けは対象外とし、現在は Hyprland 上での運用を前提に組んでいます。

## 使い勝手と主な機能

本体に GUI やランチャー UI は持たせず、UNIX パイプラインで扱いやすい CLI 出力に徹しています。普段は `fzf` などの対話ピッカーと組み合わせて使う想定で、同梱の `contrib/examples/y4p-fzf.sh` をそのまま使うこともできます。Rofi の script mode から一覧・検索・貼り付けを行いたい場面向けには、補助バイナリの [y4p-rofi](https://github.com/y0sh-dev/y4p-rofi) を別リポジトリで切り出しました。

操作面では、表示上の並び順ではなく **不変の ID** でレコードを指せるようにしています。たとえば `y4p list --raw --id` で一覧し、`y4p show --id` でプレビューし、`y4p copy-to --id` でクリップボードへ戻す流れです。ピッカーで選んでいる最中に新しいコピーが発生しても、意図しない別の項目を復元してしまう心配がありません。

保存と整理のルールもシンプルに保っています。よく使うテキストや画像は `pin` で保護でき、保護していない履歴は既定 256 件、画像・GIF キャッシュは 512 MiB の LRU クォータで古いものから自動で落ちます。また、`password` や `secret`、`keepass` といった秘匿 MIME ヒントを含むコピーは履歴へ残さず、RTF も既定で候補から外しています。

運用中の状態確認には `y4p stats` と `y4p doctor` を用意しました。現在の件数やディスク占有量、過負荷時の間引き回数を数字で追えるほか、コンポジタや DB・ソケット・クォータの健全性をまとめて診断できます。

## 設計の軸

コードはルートバイナリと 6 つのクレート（`core` / `storage` / `image` / `wayland` / `cli` / `daemon`）に分け、依存がすべて内側の `core` へ向かうように整理しました。`wayland` 層は `storage` も `image` も知りません。ワークスペース全体で `unwrap`・`expect`・`panic!` を lint で禁止し、予期しない入力や過負荷が来てもプロセスを落とさずエラー応答や処理の間引きでやり過ごす作りにしています。

Wayland の監視と IPC の待ち受けは単一スレッドの `poll(2)` ループで回していますが、ペイロードの読み込みでループを止めないようにしています。大きなデータを扱う場面ではパイプバッファの拡張（`F_SETPIPE_SZ`）やファイル実体の `sendfile(2)` を使い、コピー時の無駄な負荷を抑えました。また、自分がクリップボードへ戻した内容を再取得してしまう問題は、カウンタを持たず **SHA3-256** のハッシュ一致で判定し、タイムスタンプの更新だけで吸収しています。

保存先は、メタデータとテキスト類を `$XDG_DATA_HOME/y4p/y4p.sqlite` に置き、画像や GIF の実体だけを SHA3-256 で重複排除して `$XDG_CACHE_HOME/y4p/` へ分けるハイブリッド構成です。SQLite を **WAL モード** で開いているため、`list`・`search`・`show` のような参照系コマンドはデーモンと通信せず CLI から DB を直接読めます。Pin 済みのレコードはローテーション件数の計算からも LRU 退避からも外しているため、上限に達しても消えません。

過負荷や外部入力に対する安全側の仕組みも組み込んでいます。単一ペイロードの上限は 32 MiB とし、同時に大量のコピーが飛んできた場合は古い取得順を崩さないよう新しい側の取り込みを間引きます。画像は既定では無加工のバイト列のまま保存し、`[image] sanitize = true` を有効にしたときだけ環境変数や一時領域を隔離したうえで ImageMagick へ渡すようにしました。各層の詳しい内部設計は、リポジトリ内の [docs/](https://github.com/y0sh-dev/y4p/tree/main/docs) にまとめています。

## 主なコマンド

| コマンド | 役割 |
| --- | --- |
| `daemon` | Wayland 監視と Unix ソケット IPC を起動する |
| `list` / `search` | 履歴の一覧表示と検索を行う（DB 直接参照） |
| `show` | 指定 ID のレコードの中身を確認する |
| `copy-to` | 指定 ID の履歴を現在のクリップボードへ復元する |
| `store` | 標準入力から手動で履歴を取り込む |
| `paste-from` | 現在のクリップボードを読み出す（`-l` で MIME 一覧） |
| `pin` / `unpin` | 自動ローテーションとキャッシュ退避から保護・解除する |
| `delete` / `wipe` | 指定 1 件の削除、または履歴全体の消去を行う |
| `status` / `pause` / `resume` | デーモンの状態確認と監視の一時停止・再開を行う |
| `stats` / `doctor` | 件数・使用量・間引き回数の表示、および環境の診断を行う |

## 仕様

| 項目 | 既定値・仕様 |
| --- | --- |
| 上限 | 非 Pin 履歴 256 件 / 画像キャッシュ 512 MiB（LRU）/ 単一ペイロード 32 MiB |
| 保存先 | DB: `$XDG_DATA_HOME/y4p/y4p.sqlite`、画像・GIF キャッシュ: `$XDG_CACHE_HOME/y4p/` |
| 設定 | `$XDG_CONFIG_HOME/y4p/y4p.toml` および環境変数 `Y4P_MAX_HISTORY` |
| 取得 MIME 優先順 | 画像（PNG / WebP / JPEG / GIF / SVG / AVIF / BMP）→ `uri-list` → テキスト → HTML / Markdown / JSON / XML |
| MIME フィルタ | `[mime] drop_rtf = true`（既定で除外）、`password` / `secret` / `keepass` 等の秘匿ヒントを除外 |

## 計測メモ（他ツールとの比較）

2026-12-13 にヘッドレスの sway 1.11（wlroots 0.19.3、Ubuntu 24.04 VM / `nproc 4`、1 スレッド/コア）上で他ツールと同条件の計測を行いました。対象は `cliphist`（`v0.7.0-16-g9dc71f4`）・`clipman`（`v1.7.1-4-g729ca01`）・`wl-clip-persist`（`v0.5.0`）です。`cliphist` と `clipman` は公式推奨どおり `wl-paste --watch` 経由で動かしています（RSS は `/proc/<pid>/status` の KiB 値を MiB 換算）。

| ツール | アイドル RSS | 16 MiB 画像取り込み | ピーク RSS | 終了後 RSS | ディスク増分 |
| --- | --- | --- | --- | --- | --- |
| `y4p`（`v1.0.0`） | 4.15 MiB | 保存成功（0.42 s） | 22.5 MiB | 4.49 MiB | 16.1 MiB（実体 16.0 MiB + DB/WAL） |
| `cliphist`（既定 5 MB 上限） | 1.88 MiB（watcher のみ） | 上限で拒否 | 52.5 MiB | 1.93 MiB | 32 KiB |
| `cliphist`（`-max-store-size 32MiB`） | 1.88 MiB（watcher のみ） | 保存成功（0.32 s） | 76.4 MiB | 1.93 MiB | 32.0 MiB（約 2 倍） |
| `clipman`（`-t text`） | 1.69 MiB（watcher のみ） | 対象外（テキスト専用） | 1.91 MiB | 1.91 MiB | 0 |
| `wl-clip-persist` | 4.42 MiB | メモリ保持のみ | 20.4 MiB | 20.4 MiB | 0 |

通常コピーの反映遅延（約 30 ms、`wl-copy` とクエリ CLI の起動時間が床、なお `cliphist` は初回のみ DB 初期化とみられる 622 ms あり）や 50 ms 間隔 100 件の連続コピー（履歴を持つ 3 ツール、`clipman` は `--max-items=300` に引き上げ）では差が出ませんでした。一方、16 MiB の `image/gif` では挙動が分かれました。`cliphist` は既定上限で弾く場合も全量を読んでから判定するためピークが 52.5 MiB まで上がります。

RSS で見ると、`y4p` も取り込み中は一時的に +18.3 MiB ほど増えます。ただ、完了後は 4.49 MiB へ戻り、キャッシュファイルも実体 16.0 MiB のまま収まります（連続積載時はチェックポイント前の WAL 分で DB が一時的に数 MiB 増えることがあります）。今回の数値はヘッドレス VM 上の相対値であり、実機の Hyprland 環境で測ったものではありません。

秘匿 MIME ヒントの除外も同じ環境で確認しました（2026-12-14）。`text/plain` に `x-kde-passwordManagerHint`（大文字版含む）や `application/x-keepassxc-selection` が混ざったオファーは履歴に入らず、その後のコピーはそのまま保存されました。同じ起動構成で動かした `cliphist` と `clipman` は、hint が付いていてもテキスト側を保存していました（追加設定やラッパーを足した場合の挙動は未計測です）。

## 非目標

- 画像の編集機能や、全履歴を無制限に残すアーカイブ用途
- 端末間で履歴を同期する機能
- 暗号化ボールトとしてのシークレット管理（秘匿 MIME ヒントの除外は誤記録を防ぐフィルタです）

## 状態と履歴

- 状態: 一時停止（`v1.0.0` で機能完成・保守フェーズ、2026-11-22 タグ）
- 当初作りたかった機能は `v1.0.0` で一通り揃ったため開発は止めています。今後は Wayland プロトコルや依存クレート側の破壊的変更に追従する必要が出たときだけ手を入れる方針です。

## リンク

- リポジトリ: [github.com/y0sh-dev/y4p](https://github.com/y0sh-dev/y4p)
- 内部設計ドキュメント: [github.com/y0sh-dev/y4p/tree/main/docs](https://github.com/y0sh-dev/y4p/tree/main/docs)
- コンパニオン（Rofi 連携）: [github.com/y0sh-dev/y4p-rofi](https://github.com/y0sh-dev/y4p-rofi)
