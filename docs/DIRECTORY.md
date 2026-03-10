# ディレクトリ構成

## 全体構造

```
gloria/
├── AGENTS.md                  # AIエージェント向けガイド（地図）
├── ARCHITECTURE.md            # アーキテクチャ設計（レイヤー構造・ドメイン）
├── CLAUDE.md                  # Claude Code 向けガイド
├── .env.local.example         # 環境変数テンプレート
│
├── docs/                      # ドキュメント（知識ベース）
│   ├── DIRECTORY.md           # 本ファイル
│   ├── design-docs/           # 設計ドキュメント
│   │   └── design.md          # DB設計、画面設計、精算ロジック等
│   ├── product-specs/         # プロダクト仕様
│   │   └── mvp.md             # MVP スコープ・画面一覧
│   ├── exec-plans/            # 実行計画
│   │   ├── active/            # 進行中のタスク
│   │   ├── completed/         # 完了したタスク
│   │   └── backlog/           # バックログ
│   └── references/            # ライブラリリファレンス
│       └── supabase-ssr.md    # Supabase SSR の使い方・注意点
│
├── src/                       # ソースコード
│   ├── types/                 # [レイヤー0] 型定義
│   ├── config/                # [レイヤー1] 定数・環境変数
│   ├── repo/                  # [レイヤー2] データアクセス層
│   ├── service/               # [レイヤー3] ビジネスロジック
│   ├── actions/               # [レイヤー4] Server Actions
│   ├── lib/                   # [横断] Supabaseクライアント、ユーティリティ
│   ├── hooks/                 # [横断] クライアントフック
│   ├── components/            # [レイヤー5] UIコンポーネント
│   ├── app/                   # [レイヤー5] Next.js App Router ページ
│   └── middleware.ts          # Next.js Middleware（認証）
│
├── tests/                     # テスト
│   └── architecture.test.ts   # レイヤー依存方向の構造テスト
│
├── package.json
├── tsconfig.json
├── vitest.config.ts
├── eslint.config.mjs
├── postcss.config.mjs
├── next.config.ts
└── components.json            # shadcn/ui 設定
```

---

## src/ 詳細

### types/ — 型定義 [レイヤー0: 依存なし]

```
src/types/
├── database.ts       # DBテーブルの型（Profile, Couple, Category, Expense, Settlement）
└── index.ts          # 再エクスポート＋ActionResult, DashboardSummary, SettlementCalc 等
```

すべてのレイヤーから参照される基盤。他のレイヤーを import してはならない。

### config/ — 定数・環境変数 [レイヤー1: Types のみ依存可]

```
src/config/
├── constants.ts      # APP_NAME, DEFAULT_SPLIT_RATIO, DEFAULT_CATEGORIES
└── env.ts            # 環境変数のタイプセーフなアクセス関数
```

### repo/ — データアクセス層 [レイヤー2: Types, Config のみ依存可]

```
src/repo/
├── expenses.ts       # 支出の CRUD クエリ
├── categories.ts     # カテゴリ一覧取得
├── profiles.ts       # プロフィール・カップルメンバー取得
└── settlements.ts    # 精算記録の作成・履歴取得
```

テーブルごとに1ファイル。Supabase クエリを実装し、ドメイン型を返す。
UI や Actions から直接呼ばず、Service 層または Actions 層を経由する。

### service/ — ビジネスロジック [レイヤー3: Types, Config, Repo のみ依存可]

```
src/service/
└── settlement.ts     # 月次精算額の計算ロジック（calculateSettlement）
```

DB に直接アクセスしない。純粋なロジックとして実装し、テスト容易性を確保する。

### actions/ — Server Actions [レイヤー4: Types, Config, Repo, Service 依存可]

```
src/actions/
├── auth.ts           # signOut, getAuthUser（認証チェックヘルパー）
└── expenses.ts       # createExpense, removeExpense
```

`'use server'` ディレクティブ付き。認証チェック → Zod バリデーション → Service/Repo 呼び出し → revalidatePath の流れ。

### lib/ — 横断的関心事 [レイヤーチェック対象外]

```
src/lib/
├── supabase/
│   ├── client.ts     # ブラウザ用 Supabase クライアント（createBrowserClient）
│   ├── server.ts     # サーバー用 Supabase クライアント（createServerClient + cookies）
│   └── middleware.ts  # Middleware 用 Supabase クライアント（セッションリフレッシュ）
└── utils.ts          # cn() — shadcn/ui 用クラス名マージユーティリティ
```

### hooks/ — クライアントフック [横断: UI が使用]

```
src/hooks/            # （今後追加: use-couple.ts, use-expenses.ts 等）
```

### components/ — UIコンポーネント [レイヤー5]

```
src/components/
└── ui/
    └── button.tsx    # shadcn/ui Button（npx shadcn@latest add で追加）
```

今後のドメイン別コンポーネント配置計画:

```
src/components/
├── ui/               # shadcn/ui 基盤コンポーネント
├── layout/           # bottom-nav, sidebar, header
├── dashboard/        # summary-cards, category-chart, recent-expenses
├── expenses/         # expense-form, expense-list, expense-card
├── analytics/        # monthly-chart, category-breakdown
└── settlement/       # settlement-summary
```

### app/ — Next.js App Router [レイヤー5]

```
src/app/
├── layout.tsx        # ルートレイアウト（html lang="ja", フォント設定）
├── globals.css       # Tailwind CSS + shadcn/ui テーマ変数
├── favicon.ico
├── (auth)/           # 認証ルートグループ（未認証ユーザー向け）
│   └── login/
│       └── page.tsx  # Google SSO ログインページ
├── (main)/           # メインルートグループ（認証済みユーザー向け）
│   └── page.tsx      # ホーム（→ 将来 dashboard/ へ移行）
└── auth/
    └── callback/
        └── route.ts  # OAuth コールバック Route Handler（メール制限チェック付き）
```

今後のページ追加計画:

```
src/app/(main)/
├── dashboard/        # ダッシュボード
├── expenses/         # 支出一覧
│   ├── new/          # 支出登録
│   └── [id]/edit/    # 支出編集
├── analytics/        # 分析・レポート
├── settlement/       # 精算
│   └── history/      # 精算履歴
└── settings/         # 設定
    ├── couple/       # カップル設定
    └── categories/   # カテゴリ管理
```

---

## docs/ 詳細

| ディレクトリ | 用途 | 更新タイミング |
|---|---|---|
| `design-docs/` | DB設計、画面設計、認証フロー等の技術設計 | 設計変更時 |
| `product-specs/` | 機能仕様、MVP スコープ | 機能追加・変更時 |
| `exec-plans/active/` | 現在進行中の実装タスク | タスク着手/完了時 |
| `exec-plans/completed/` | 完了したタスクの記録 | タスク完了時 |
| `exec-plans/backlog/` | 将来実装予定のタスク | 随時 |
| `references/` | ライブラリの使い方メモ（エージェント向け） | 必要に応じて |

---

## レイヤー依存ルール

```
レイヤー0  types/        → 依存なし
レイヤー1  config/       → types のみ
レイヤー2  repo/         → types, config（+ lib/supabase）
レイヤー3  service/      → types, config, repo
レイヤー4  actions/      → types, config, repo, service（+ lib/supabase）
レイヤー5  app/, components/ → すべて（ただし repo は actions 経由で使用）
横断     lib/, hooks/   → レイヤーチェック対象外
```

この依存方向は `tests/architecture.test.ts` で機械的に検証される。
違反があると `npm run test:arch` が失敗する。
