# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Gloria — 同棲カップル用の家計簿アプリ（個人利用、2ユーザー限定）

## Commands

```bash
npm run dev          # 開発サーバー起動
npm run build        # プロダクションビルド
npm run lint         # ESLint実行
npm run test         # 全テスト実行（vitest）
npm run test:arch    # レイヤー構造テストのみ実行
npm run test:watch   # テスト監視モード
npx vitest run tests/architecture.test.ts  # 単一テストファイル実行
npx shadcn@latest add <component>          # shadcn/uiコンポーネント追加
```

## Architecture

→ 詳細: `ARCHITECTURE.md` / エージェント向け地図: `AGENTS.md`

### レイヤー構造（依存は上→下のみ。`tests/architecture.test.ts` で機械的に強制）

```
Types (src/types/)        → 型定義。他レイヤーに依存しない
Config (src/config/)      → 定数・環境変数。Types のみ依存可
Repo (src/repo/)          → Supabaseクエリ。テーブルごとに1ファイル
Service (src/service/)    → ビジネスロジック。DBに直接アクセスしない
Actions (src/actions/)    → Server Actions。認証チェック＋Zodバリデーション＋Service呼び出し
UI (src/app/, src/components/) → ページとコンポーネント。mutationはActions経由
```

横断的関心事（レイヤーチェック対象外）: `src/lib/`（Supabaseクライアント、utils）

### ルートグループ

- `src/app/(auth)/` — ログイン等の認証ページ
- `src/app/(main)/` — 認証済みユーザー向けページ
- `src/app/auth/callback/` — OAuth コールバックRoute Handler

### 認証の3層防御

1. **Middleware** (`src/middleware.ts`) — セッションリフレッシュ、未認証リダイレクト
2. **Server Actions** (`src/actions/auth.ts`) — `getUser()` でトークン検証
3. **RLS** (Supabase) — `couple_id` でDB行レベルアクセス制御

## Key Rules

- サーバー側の認証: 常に `supabase.auth.getUser()` を使用（`getSession()` は信頼しない）
- 金額は整数（円単位）で保存。浮動小数点を使わない
- `'use client'` はインタラクティブなコンポーネントにのみ付与
- すべてのmutationは `src/actions/` の Server Actions 経由（REST API なし）
- RLSポリシー内の `auth.uid()` は `(SELECT auth.uid())` でラップする
- アクセスは `ALLOWED_EMAILS` 環境変数で2人のGoogleアカウントに制限

## Documentation

```
docs/design-docs/design.md    # DB設計、画面設計、精算ロジック等の全体設計書
docs/product-specs/           # プロダクト仕様
docs/exec-plans/              # 実行計画（active/completed/backlog）
docs/references/              # ライブラリリファレンス
```

## Tech Stack

- Next.js 15 (App Router) + TypeScript + React 19
- Tailwind CSS v4 + shadcn/ui
- Supabase (PostgreSQL, Auth with Google SSO only, Realtime) via `@supabase/ssr`
- Zod（バリデーション）、Recharts（チャート）、date-fns（日付）
- Vitest（テスト）

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
ALLOWED_EMAILS=user1@gmail.com,user2@gmail.com
```

## Language

All UI text, comments, and documentation should be in Japanese.
