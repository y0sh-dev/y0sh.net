# 基地サイト（Astro 雛形）

2026-11-26 決定: Astro + Cloudflare Workers (Static Assets)。全部公開が基本。
美学リファレンス: notashelf.dev（ダーク単一テーマ / 80ch / 薄いグリッド / 細いスティッキーナビ）。

## 構成

- `src/content.config.ts` — 4コレクション（tools / logs / setup / notes）。フロントマターは Zod でビルド時検証。
- `src/content/<collection>/` — Markdown 原稿。`sample-*.md` はテンプレート由来の下書き（`draft: true`）。
- `src/layouts/BaseLayout.astro` — 共通レイアウト（ダーク、80ch、グリッド背景、スティッキーナビ）。
- `wrangler.jsonc` — Workers Static Assets 設定（`dist` を配信。Worker コードなし）。

## ローカル開発（Arch が正）

```bash
nvm use          # .nvmrc = Node 26（Arch 側の正に合わせる。Astro 7 は Node 22.12 以上）
npm install
npm run dev      # プレビュー
npm run build    # dist/ 生成
```

Node のバージョンは `.nvmrc` と `package.json` の `engines` で固定し、Arch / Ubuntu で揃える。
VM（Ubuntu）では Node 24.22.1 と 26.13.1 の両方でビルド確認済み（2026-11-26）。
npm 12 系で esbuild / workerd の postinstall が止まる場合は `npm install-scripts approve` で許可する。

## デプロイ（Cloudflare Workers）

初回のみ Cloudflare アカウントへのログインが必要（本人が行う）:

```bash
npx wrangler login
npm run deploy   # astro build && wrangler deploy
```

- デプロイ先はまず `*.workers.dev`。独自ドメインは後から Cloudflare 側で足す。
- `astro.config.mjs` の `site` はドメイン決定後に差し替える。
- サーバー処理が要るページが出たら `@astrojs/cloudflare` アダプタを足す（今は不要）。

## 公開前チェック

全部公開ポリシーのため、書く段階で伏せる。`../REQUIREMENTS.md` §4 のチェックリストを参照。
書きかけは `draft: true` でビルドから外す。

## 次にやること（案）

- [ ] 最初の1件を書く（例: y4Music-rs の墓碑銘、環境記録の初版）
- [ ] RSS / サイトマップ / 検索（Pagefind 等）の要否を決める
- [ ] グラフの描き方（ビルド時静的生成を基本線に）
- [ ] ドメインとリポジトリ名、ライセンス表記
