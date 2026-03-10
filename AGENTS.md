# AGENTS.md — Gloria エージェント向けガイド

このファイルはAIエージェントが本リポジトリを理解するための地図です。
詳細は各リンク先を参照してください。

## プロジェクト概要

同棲カップル用の家計簿アプリ（2ユーザー限定、個人利用）。

## アーキテクチャ

→ 詳細: [ARCHITECTURE.md](./ARCHITECTURE.md)

レイヤー構造（依存は上→下のみ許可）:

```
Types → Config → Repo → Service → Runtime(Actions) → UI(App/Components)
```

## ディレクトリマップ

```
src/
├── types/          # 型定義（DB型、共通型）— 他レイヤーに依存しない
├── config/         # 定数、環境変数、カテゴリ定義
├── repo/           # データアクセス層（Supabaseクエリ）
├── service/        # ビジネスロジック（精算計算等）
├── actions/        # Server Actions（Runtime層）
├── hooks/          # クライアントフック
├── lib/            # Supabaseクライアント、ユーティリティ
├── components/     # UIコンポーネント（shadcn/ui含む）
└── app/            # Next.js App Router ページ
    ├── (auth)/     # 認証ルートグループ
    ├── (main)/     # メインルートグループ
    └── auth/       # OAuthコールバック
```

## ドキュメント

```
docs/
├── design-docs/    # 設計ドキュメント
├── product-specs/  # プロダクト仕様
├── exec-plans/     # 実行計画
│   ├── active/     # 進行中
│   ├── completed/  # 完了
│   └── backlog/    # バックログ
└── references/     # ライブラリリファレンス
```

- ディレクトリ構成: [docs/DIRECTORY.md](./docs/DIRECTORY.md)
- 設計書: [docs/design-docs/design.md](./docs/design-docs/design.md)

## 技術スタック

- Next.js 15 (App Router) + TypeScript
- Tailwind CSS v4 + shadcn/ui
- Supabase (PostgreSQL, Auth, Realtime)
- Zod, Recharts, date-fns

## 核心ルール

1. **レイヤー違反禁止**: 下位レイヤーから上位レイヤーをimportしない
2. **Server Actions**: すべてのmutationは `src/actions/` 経由
3. **認証**: サーバー側では必ず `supabase.auth.getUser()` を使用
4. **RLS**: 全テーブルで有効、`couple_id` 単位でアイソレート
5. **金額**: 整数（円単位）で保存、浮動小数点を使わない
6. **UI言語**: すべて日本語
7. **`'use client'`**: インタラクティブなコンポーネントにのみ付与

## テスト

→ 構造テスト: `tests/architecture.test.ts` — レイヤー依存方向を検証
