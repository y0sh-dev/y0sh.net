# base-station — 基地サイトの壁打ちドラフト置き場

2026-11-26 にマル（VM側）が用意したドラフトです。
正はあなたの Arch ローカル。採用するものだけ Git 経由で取り込んでください。

## 中身

- `REQUIREMENTS.md` — 決まっていること、IA、全部公開チェックリスト、
  notashelf.dev の分解、ツール選定の比較記録、未決事項。
- `templates/` — 4種のコンテンツ・テンプレート（ツール／検証ログ／環境記録／エッセイ）。
- `site/` — Astro 雛形（2026-11-26 決定: Astro + Cloudflare Workers Static Assets）。
  手順は `site/README.md`、Arch への受け渡しは `HANDOFF.md` を参照。

## 前提（2026-11-26 決定済み）

- 公開範囲は全部公開。自分用ビルドは作らない。伏せる情報は書く段階で除く
  （`REQUIREMENTS.md` §4）。
- ツールは **Astro**（理由: 数カ月後の自分が何をするか分からないので拡張性を取る）、
  ホスティングは **Cloudflare Workers (Static Assets)**（新規プロジェクトは
  Pages ではなく Workers が公式推奨。静的配信から始め、必要になったら
  `@astrojs/cloudflare` を足す）。
- Node は `.nvmrc`（26）で Arch 側に固定。Ubuntu の Node 24.22.1 と 26.13.1 の
  両方でビルド確認済み。
- y4p / y4Music-rs は一時停止中（完全終了ではない）。ここでは clone／ビルドしません。
- PC 接続（Tailscale / MCP）は「また後で」。ここでは何も接続しません。

## 次の決めごと

GitHub リポジトリの作成（受け渡し用）か見た目の調整か → ドメイン・ライセンス →
最初の1件（例: y4Music-rs の墓碑銘、環境記録の初版）→ RSS／検索／グラフの要否。
詳細は `REQUIREMENTS.md` §7 と `HANDOFF.md` を参照してください。
本格作業はサイドチャット「基地サイト（ベースステーション）」で進めます。
