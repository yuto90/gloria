# ARCHITECTURE.md — Gloria アーキテクチャ

## レイヤー構造

本リポジトリは以下の6層で構成される。依存は**上→下のみ**許可。

```
┌─────────────────────────────────────┐
│  UI (src/app/, src/components/)     │  ← ページ、UIコンポーネント
├─────────────────────────────────────┤
│  Runtime (src/actions/)             │  ← Server Actions, middleware
├─────────────────────────────────────┤
│  Service (src/service/)             │  ← ビジネスロジック
├─────────────────────────────────────┤
│  Repo (src/repo/)                   │  ← データアクセス（Supabase）
├─────────────────────────────────────┤
│  Config (src/config/)               │  ← 定数、環境変数
├─────────────────────────────────────┤
│  Types (src/types/)                 │  ← 型定義（依存なし）
└─────────────────────────────────────┘

横断的関心事:
  src/lib/supabase/  — Supabaseクライアント生成（Repo/Runtime が使用）
  src/lib/utils.ts   — 汎用ユーティリティ
  src/hooks/         — クライアントフック（UIが使用）
```

## 各レイヤーの責務

### Types (`src/types/`)
- データベーステーブルの型定義（Supabase生成型）
- Server Actions の入出力型
- 共通のドメイン型
- **依存**: なし

### Config (`src/config/`)
- 環境変数アクセス
- デフォルトカテゴリ定義
- アプリ定数（分担比率のデフォルト等）
- **依存**: Types のみ

### Repo (`src/repo/`)
- Supabase クエリの実装
- テーブルごとに1ファイル（expenses.ts, categories.ts 等）
- 生のDBレスポンスをドメイン型に変換
- **依存**: Types, Config, lib/supabase

### Service (`src/service/`)
- 精算計算ロジック
- 月次集計ロジック
- DBに直接アクセスしない（Repoを使用）
- **依存**: Types, Config, Repo

### Runtime / Actions (`src/actions/`)
- Next.js Server Actions（`'use server'`）
- 認証チェック → Service呼び出し → レスポンス
- Zodによる入力バリデーション
- **依存**: Types, Config, Repo, Service, lib/supabase

### UI (`src/app/`, `src/components/`)
- React Server Components（デフォルト）
- `'use client'` はインタラクティブコンポーネントのみ
- Server Actions の呼び出し
- **依存**: すべてのレイヤー（ただし直接Repoは呼ばず Actions 経由）

## ドメイン

| ドメイン    | 説明                       | 主要テーブル          |
|-------------|----------------------------|-----------------------|
| auth        | 認証・ユーザー管理         | profiles              |
| couple      | カップル管理・ペアリング   | couples, profiles     |
| expense     | 支出記録                   | expenses, categories  |
| settlement  | 精算計算・記録             | settlements           |
| analytics   | 集計・分析                 | expenses (読み取り)   |

## 認証アーキテクチャ（3層防御）

```
リクエスト
  → Middleware (src/middleware.ts)     セッションリフレッシュ、未認証リダイレクト
  → Server Actions (src/actions/)      getUser() でトークン検証
  → RLS (Supabase)                     couple_id でDB行レベル制御
```

## 存在しないもの

- REST API — Server Actions のみ使用
- グローバル状態管理ライブラリ — RSC + props で十分
- 複雑なキャッシュ戦略 — revalidatePath/revalidateTag で対応
- マルチテナント — 2ユーザー固定
