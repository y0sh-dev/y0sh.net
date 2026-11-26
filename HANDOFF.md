# HANDOFF — VM お試し → Arch（正）への受け渡し

作成: 2026-11-26（Asia/Tokyo）／ マル（VM側）
前提: ローカル（Arch）が正。VM は壁打ちとお試しビルドの作業台。
良さそうなら Arch 環境（Node 26）へ移してそちらで続ける、という進め方
（2026-11-26 のサイドチャットでの合意）。

## 現在の状態（確認済み）

- 決定: Astro（拡張性重視）+ Cloudflare Workers (Static Assets)、全部公開が基本。
  美学リファレンスは notashelf.dev（ダーク単一テーマ / 80ch / 薄いグリッド /
  細いスティッキーナビ）。
- コミット: `dc40250`（要件ドラフト＋テンプレート）→ `c7b010f`（Astro 雛形）→
  `3e508f1`（Node 固定を Arch の 26 に寄せた）。
- 雛形: `site/`（Astro 7.4.13、4コレクション tools/logs/setup/notes、
  `wrangler.jsonc` 済み、サンプルは全て `draft: true`）。
- 検証（2026-11-26 再確認）: Node v26.13.1 で `npm run build` 成功（5ページ）、
  `wrangler deploy --dry-run` 通過（dist の9ファイル、バインディングなし）。
  Node 24.22.1 でもビルド確認済み。`draft: true` は一覧・個別ページの両方で
  ビルドから外れることをコードで確認済み。
- Git: 追跡ファイルに秘密情報なし（キー／トークン類の簡易スキャン済み）。
  `node_modules/`・`dist/`・`.astro/`・`.wrangler/` は `site/.gitignore` で除外済み。
  **リモート**: GitHub `y0sh-dev/base-station`（Private、2026-11-26 に本人が作成）。
  VM からはスナップショットpushで渡すため、VM側のコミット履歴（dc40250 / c7b010f / 3e508f1 等）は
  GitHub側には引き継がれない。Arch で clone したら、そちらが正になる。

## まだ確認できていないこと

- クリーンクローンからの `npm ci`（ネットワーク取得を含む）は今回の確認では
  完了していません（VM 側の制約による）。`npm ci --dry-run` は通過しています。
- Arch 側の npm 12.2.3 は VM（npm 11.20.0）では未検証。esbuild / workerd の
  postinstall が許可制で止まる場合は `npm install-scripts approve` で許可してください
  （`site/README.md` にも記載）。
- Cloudflare へのログインと実デプロイは未実施。`npx wrangler login` は本人が
  自分のマシンで行う前提です。
- `site/astro.config.mjs` の `site` は仮の `https://example.com`。
  ドメイン決定後に差し替えてください（RSS／サイトマップを足す場合は必須）。
- notashelf.dev のライブ表示での見た目確認は未了（公式ソース読みに基づく分解のみ。
  `REQUIREMENTS.md` §5）。

## Arch での手順（リポジトリができたら）

```bash
git clone <リポジトリURL>
cd <リポジトリ>/site
nvm use            # .nvmrc = 26
npm install        # 止まったら npm install-scripts approve
npm run dev        # プレビュー
npm run build      # dist/ 生成
npx wrangler login # 初回のみ、本人が行う
npm run deploy     # astro build && wrangler deploy（まずは *.workers.dev）
```

公開前チェックは `REQUIREMENTS.md` §4（シリアル・MAC・ホスト名・個人パス・
学内情報・生ログを載せない／書きかけは `draft: true`）。

## 残りの決めごと（あなたの判断待ち）

1. 受け渡しを先にやるか、見た目をもう少し寄せてからにするか
   （サイドチャットで提示済み・未回答）。
2. GitHub リポジトリ名と公開範囲（全部公開の方針なら public が自然だが要確認）。
3. ドメイン（まずは `*.workers.dev` で開始可）。
4. ライセンス表記（コンテンツ／コード。参考: notashelf.dev は CC BY-NC 4.0 /
   MPL-2.0）。
5. 最初の1件（例: y4Music-rs の墓碑銘、環境記録の初版）。
6. RSS／サイトマップ／検索（Pagefind 等）の要否、グラフの描き方
   （ビルド時静的生成を基本線に）。

## やらないこと（合意済み）

- Tailscale / MCP での PC 接続の催促はしない（「また後で」）。
- VM 中心のワークフローに寄せない。正は Arch ローカル。
- y4p / y4Music-rs の開発再開を促さない（一時停止中。再開は気分／必要時）。
