# Gloria - 同棲カップル用家計簿アプリ 設計書

## 1. プロジェクト概要

### 1.1 アプリ名
**Gloria** (グロリア)

### 1.2 コンセプト
同棲カップルが日々の支出を記録・共有し、公平な費用分担を実現するための家計簿アプリ。

### 1.3 ターゲットユーザー
- 自分たちカップル専用（外部ユーザーへの公開は想定しない）

### 1.4 解決する課題
- 「誰がいくら払ったか」が曖昧になる問題
- 月末の精算が面倒な問題
- 共有費用と個人費用の区別がつかない問題
- お互いの支出状況が見えない問題

---

## 2. 技術スタック

| レイヤー         | 技術                                             |
| ---------------- | ------------------------------------------------ |
| フレームワーク   | Next.js 15 (App Router)                          |
| 言語             | TypeScript                                       |
| スタイリング     | Tailwind CSS v4                                  |
| UIコンポーネント | shadcn/ui                                        |
| データベース     | Supabase (PostgreSQL)                            |
| 認証             | Supabase Auth (Google SSO のみ)                  |
| ストレージ       | Supabase Storage (レシート画像)                  |
| リアルタイム     | Supabase Realtime                                |
| デプロイ         | Vercel                                           |
| 状態管理         | React Server Components + Zustand (クライアント) |
| バリデーション   | Zod                                              |
| 日付処理         | date-fns                                         |
| チャート         | Recharts                                         |

---

## 3. 機能一覧

### 3.1 MVP (Phase 1)

#### 認証・ユーザー管理
- [ ] Google SSO によるログイン（認証方法はこれのみ）
- [ ] プロフィール設定（表示名、アバターはGoogleアカウントから自動取得）
- [ ] 許可されたメールアドレスのみログイン可能（自分たち2人限定）

#### ペアリング（カップル紐付け）
- [ ] 初回セットアップ時にカップルを作成（シード or 管理画面）
- [ ] 2人目のユーザーが初回ログイン時に自動的にカップルに参加

#### 支出記録
- [ ] 支出の登録（金額、カテゴリ、日付、メモ、支払者）
- [ ] 支出の編集・削除
- [ ] 支出一覧表示（日付順）
- [ ] カテゴリ別フィルタリング

#### 費用分担
- [ ] 折半（50:50）
- [ ] カスタム比率（例: 60:40）
- [ ] 片方が全額負担
- [ ] 月次精算金額の自動計算

#### ダッシュボード
- [ ] 今月の支出合計
- [ ] カテゴリ別支出割合（円グラフ）
- [ ] 月次推移（棒グラフ）
- [ ] 精算ステータス（誰がいくら多く払っているか）

### 3.2 Phase 2（将来拡張）
- [ ] レシート画像のアップロード・OCR
- [ ] 固定費の自動登録（定期支出）
- [ ] 月次予算設定とアラート
- [ ] 支出のリアルタイム同期通知
- [ ] LINE / Push通知連携
- [ ] CSV エクスポート
- [ ] 年次レポート

---

## 4. データベース設計

### 4.1 ER図（概要）

```
profiles ──┐
           ├── couples ── expenses
profiles ──┘              categories
```

### 4.2 テーブル定義

#### `profiles` - ユーザープロフィール
```sql
CREATE TABLE profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  display_name TEXT NOT NULL,
  avatar_url TEXT,
  couple_id UUID REFERENCES couples(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### `couples` - カップル（ペア）
```sql
CREATE TABLE couples (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  split_ratio SMALLINT NOT NULL DEFAULT 50, -- パートナー1の負担割合(%)
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### `categories` - 支出カテゴリ
```sql
CREATE TABLE categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  icon TEXT NOT NULL, -- emoji or icon name
  color TEXT NOT NULL, -- hex color
  sort_order SMALLINT NOT NULL DEFAULT 0,
  is_default BOOLEAN NOT NULL DEFAULT FALSE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### `expenses` - 支出
```sql
CREATE TABLE expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  paid_by UUID NOT NULL REFERENCES profiles(id),
  category_id UUID NOT NULL REFERENCES categories(id),
  amount INTEGER NOT NULL, -- 円単位（整数）
  description TEXT,
  expense_date DATE NOT NULL DEFAULT CURRENT_DATE,
  split_type TEXT NOT NULL DEFAULT 'ratio', -- 'ratio' | 'equal' | 'full'
  split_override SMALLINT, -- NULL=カップルのデフォルト比率, 値あり=この支出のみの比率
  created_by UUID NOT NULL REFERENCES profiles(id),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

#### `settlements` - 精算記録
```sql
CREATE TABLE settlements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  couple_id UUID NOT NULL REFERENCES couples(id) ON DELETE CASCADE,
  settled_by UUID NOT NULL REFERENCES profiles(id),
  amount INTEGER NOT NULL, -- 精算金額
  settled_month DATE NOT NULL, -- 精算対象月 (YYYY-MM-01)
  note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

### 4.3 Row Level Security (RLS)

全テーブルでRLSを有効化し、カップル単位でデータをアイソレートする。

```sql
-- profiles: 自分のプロフィールのみ更新可、同じカップルのパートナーは閲覧可
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "自分のプロフィールを閲覧"
  ON profiles FOR SELECT
  USING (
    id = (SELECT auth.uid())
    OR couple_id IN (
      SELECT couple_id FROM profiles WHERE id = (SELECT auth.uid())
    )
  );

CREATE POLICY "自分のプロフィールを更新"
  ON profiles FOR UPDATE
  USING (id = (SELECT auth.uid()));

-- expenses: 同じカップルのメンバーのみアクセス可
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "カップルの支出を閲覧"
  ON expenses FOR SELECT
  USING (
    couple_id IN (
      SELECT couple_id FROM profiles WHERE id = (SELECT auth.uid())
    )
  );

CREATE POLICY "カップルの支出を作成"
  ON expenses FOR INSERT
  WITH CHECK (
    couple_id IN (
      SELECT couple_id FROM profiles WHERE id = (SELECT auth.uid())
    )
    AND created_by = (SELECT auth.uid())
  );

CREATE POLICY "カップルの支出を更新"
  ON expenses FOR UPDATE
  USING (
    couple_id IN (
      SELECT couple_id FROM profiles WHERE id = (SELECT auth.uid())
    )
  );

CREATE POLICY "カップルの支出を削除"
  ON expenses FOR DELETE
  USING (
    couple_id IN (
      SELECT couple_id FROM profiles WHERE id = (SELECT auth.uid())
    )
  );
```

※ `categories`, `settlements` にも同様のRLSポリシーを適用

### 4.4 デフォルトカテゴリ

カップル作成時に以下のカテゴリを自動生成：

| カテゴリ名 | アイコン | 色      |
| ---------- | -------- | ------- |
| 食費       | 🍚        | #F59E0B |
| 外食       | 🍽️        | #EF4444 |
| 日用品     | 🧴        | #3B82F6 |
| 家賃       | 🏠        | #8B5CF6 |
| 光熱費     | 💡        | #F97316 |
| 通信費     | 📱        | #06B6D4 |
| 交通費     | 🚃        | #10B981 |
| 娯楽       | 🎮        | #EC4899 |
| 医療       | 🏥        | #14B8A6 |
| その他     | 📦        | #6B7280 |

---

## 5. 画面設計

### 5.1 画面一覧

```
/ (ルート)
├── /login              ログイン画面（Googleログインボタンのみ）
├── /dashboard          ダッシュボード（ホーム）
├── /expenses           支出一覧
│   ├── /new            支出登録
│   └── /[id]/edit      支出編集
├── /analytics          分析・レポート
├── /settlement         精算
│   └── /history        精算履歴
└── /settings           設定
    ├── /couple         カップル設定（分担比率等）
    └── /categories     カテゴリ管理
```

### 5.2 レイアウト構成

#### モバイルファースト
- ボトムナビゲーション（4タブ）: ホーム / 支出 / 分析 / 設定
- 支出登録はFAB（フローティングアクションボタン）から

#### デスクトップ
- サイドバーナビゲーション
- メインコンテンツエリア

### 5.3 主要画面の詳細

#### ダッシュボード (`/dashboard`)
```
┌─────────────────────────────┐
│  3月の家計簿        👤 👤   │
├─────────────────────────────┤
│  ┌───────────┬───────────┐  │
│  │ 今月の合計 │ 精算額    │  │
│  │ ¥152,300  │ → ¥3,200  │  │
│  └───────────┴───────────┘  │
│                             │
│  ┌─────────┬─────────────┐  │
│  │ あなた   │ パートナー   │  │
│  │ ¥78,500  │ ¥73,800    │  │
│  └─────────┴─────────────┘  │
│                             │
│  [カテゴリ別 円グラフ]       │
│                             │
│  最近の支出                  │
│  ├ 🍽️ 外食  ¥3,500  太郎   │
│  ├ 🧴 日用品 ¥980   花子   │
│  └ 🍚 食費  ¥2,300  太郎   │
│                             │
│         [＋] (FAB)          │
├─────────────────────────────┤
│  🏠  📊  📈  ⚙️            │
└─────────────────────────────┘
```

#### 支出登録 (`/expenses/new`)
```
┌─────────────────────────────┐
│  ← 支出を記録               │
├─────────────────────────────┤
│                             │
│  金額                       │
│  ┌─────────────────────┐   │
│  │      ¥ 0             │   │
│  └─────────────────────┘   │
│                             │
│  カテゴリ                    │
│  🍚 🍽️ 🧴 🏠 💡 📱 ...    │
│                             │
│  日付                       │
│  [2026/03/11          ▼]   │
│                             │
│  支払った人                  │
│  [◉ 自分] [○ パートナー]    │
│                             │
│  分担方法                    │
│  [◉ デフォルト(50:50)]      │
│  [○ 片方が全額]             │
│  [○ カスタム比率]           │
│                             │
│  メモ（任意）                │
│  ┌─────────────────────┐   │
│  │                     │   │
│  └─────────────────────┘   │
│                             │
│  [       記録する       ]   │
│                             │
└─────────────────────────────┘
```

---

## 6. ディレクトリ構成

```
gloria/
├── public/
│   └── icons/
├── src/
│   ├── app/
│   │   ├── (auth)/
│   │   │   ├── login/
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx
│   │   ├── (main)/
│   │   │   ├── dashboard/
│   │   │   │   └── page.tsx
│   │   │   ├── expenses/
│   │   │   │   ├── new/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── [id]/
│   │   │   │   │   └── edit/
│   │   │   │   │       └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── analytics/
│   │   │   │   └── page.tsx
│   │   │   ├── settlement/
│   │   │   │   ├── history/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   ├── settings/
│   │   │   │   ├── couple/
│   │   │   │   │   └── page.tsx
│   │   │   │   ├── categories/
│   │   │   │   │   └── page.tsx
│   │   │   │   └── page.tsx
│   │   │   └── layout.tsx          # ボトムナビ/サイドバー
│   │   ├── auth/
│   │   │   └── callback/
│   │   │       └── route.ts        # OAuth callback
│   │   ├── layout.tsx
│   │   ├── page.tsx                # リダイレクト
│   │   └── globals.css
│   ├── components/
│   │   ├── ui/                     # shadcn/ui コンポーネント
│   │   ├── dashboard/
│   │   │   ├── summary-cards.tsx
│   │   │   ├── category-chart.tsx
│   │   │   └── recent-expenses.tsx
│   │   ├── expenses/
│   │   │   ├── expense-form.tsx
│   │   │   ├── expense-list.tsx
│   │   │   └── expense-card.tsx
│   │   ├── analytics/
│   │   │   ├── monthly-chart.tsx
│   │   │   └── category-breakdown.tsx
│   │   ├── settlement/
│   │   │   └── settlement-summary.tsx
│   │   └── layout/
│   │       ├── bottom-nav.tsx
│   │       ├── sidebar.tsx
│   │       └── header.tsx
│   ├── lib/
│   │   ├── supabase/
│   │   │   ├── client.ts           # ブラウザ用クライアント
│   │   │   ├── server.ts           # サーバー用クライアント
│   │   │   └── middleware.ts       # 認証ミドルウェア
│   │   ├── utils.ts                # ユーティリティ
│   │   └── constants.ts            # 定数
│   ├── hooks/
│   │   ├── use-couple.ts
│   │   ├── use-expenses.ts
│   │   └── use-profile.ts
│   ├── types/
│   │   ├── database.ts             # Supabase生成型
│   │   └── index.ts
│   ├── actions/
│   │   ├── expenses.ts             # Server Actions
│   │   ├── couple.ts
│   │   ├── settlement.ts
│   │   └── auth.ts
│   └── middleware.ts               # Next.js Middleware（認証チェック）
├── supabase/
│   ├── migrations/                 # DBマイグレーション
│   │   └── 00001_initial_schema.sql
│   ├── seed.sql                    # シードデータ
│   └── config.toml
├── .env.local.example
├── next.config.ts
├── tailwind.config.ts
├── tsconfig.json
├── package.json
└── README.md
```

---

## 7. 認証フロー

### 7.1 ログインフロー

```
/login（Googleログインボタン）
  ↓
Google OAuth → Supabase Auth
  ↓
/auth/callback（セッション確立）
  ↓
profiles テーブルにレコードがなければ自動作成
（display_name, avatar_url は Google アカウントから取得）
  ↓
couple_id が未設定なら、既存のカップルに自動参加
（カップルは初回セットアップ時にシードデータで作成済み）
  ↓
/dashboard へリダイレクト
```

### 7.2 アクセス制御

```
許可メールアドレスリスト（環境変数 ALLOWED_EMAILS で管理）
  例: "taro@gmail.com,hanako@gmail.com"

認証ミドルウェア:
  リクエスト
    ↓
  セッションリフレッシュ
    ├── 未認証 → /login へリダイレクト
    └── 認証済 → そのまま通過

Server Actions / データアクセス時:
  supabase.auth.getUser() でトークン検証
    ├── メールアドレスが許可リストにない → エラー
    └── 許可済み → 処理続行
```

---

## 8. API設計 (Server Actions)

Next.js Server Actionsを使用し、REST APIは原則作成しない。

### 8.1 支出関連

```typescript
// actions/expenses.ts

// 支出を作成
async function createExpense(data: CreateExpenseInput): Promise<ActionResult<Expense>>

// 支出を更新
async function updateExpense(id: string, data: UpdateExpenseInput): Promise<ActionResult<Expense>>

// 支出を削除
async function deleteExpense(id: string): Promise<ActionResult<void>>

// 月次支出一覧を取得
async function getMonthlyExpenses(yearMonth: string): Promise<ActionResult<Expense[]>>

// ダッシュボード用サマリーを取得
async function getDashboardSummary(yearMonth: string): Promise<ActionResult<DashboardSummary>>
```

### 8.2 カップル関連

```typescript
// actions/couple.ts

// カップルを作成（招待コード生成）
async function createCouple(): Promise<ActionResult<{ couple: Couple; inviteCode: string }>>

// 招待コードでペアリング
async function joinCouple(inviteCode: string): Promise<ActionResult<Couple>>

// 分担比率を更新
async function updateSplitRatio(ratio: number): Promise<ActionResult<Couple>>
```

### 8.3 精算関連

```typescript
// actions/settlement.ts

// 月次精算額を計算
async function calculateSettlement(yearMonth: string): Promise<ActionResult<SettlementCalc>>

// 精算を記録
async function createSettlement(data: CreateSettlementInput): Promise<ActionResult<Settlement>>
```

---

## 9. 精算ロジック

### 9.1 計算方法

```
1. 月内の全支出を集計
2. 各支出について、分担方法に基づき各自の負担額を計算
   - ratio: カップルのデフォルト比率（or 支出個別の比率）で分担
   - equal: 50:50で分担
   - full: 支払った人が全額負担（精算対象外）
3. 各自の「負担すべき額」と「実際に支払った額」の差額を算出
4. 差額がプラスの人（多く払った人）がマイナスの人から差額を受け取る
```

### 9.2 計算例

```
分担比率: 太郎 50% : 花子 50%

食費   ¥10,000  太郎が支払い (ratio)
外食   ¥ 6,000  花子が支払い (ratio)
家賃   ¥80,000  太郎が支払い (ratio)
趣味   ¥ 5,000  花子が支払い (full) ← 精算対象外

精算対象合計: ¥96,000
太郎の負担すべき額: ¥96,000 × 50% = ¥48,000
花子の負担すべき額: ¥96,000 × 50% = ¥48,000

太郎が実際に支払った額: ¥90,000
花子が実際に支払った額: ¥ 6,000

差額: 花子 → 太郎 に ¥42,000 を支払い
```

---

## 10. セキュリティ

### 10.1 認証・認可
- Supabase AuthによるJWTベースの認証（`@supabase/ssr` パッケージ使用）
- RLSによるデータベースレベルのアクセス制御
- Next.js Middlewareによるセッションリフレッシュ（※認証の唯一の防御線にしない）
- Server Actionsでは必ず `supabase.auth.getUser()` でトークンを検証（`getSession()` はサーバーサイドで信頼しない）
- 多層防御: Middleware + Server Actions + RLS の3層でアクセス制御

### 10.2 データ保護
- 金額は整数（円単位）で保存し、浮動小数点誤差を防止
- 入力値はZodでバリデーション（クライアント＆サーバー）
- SQLインジェクション対策（Supabaseクライアントのパラメタライズドクエリ）

### 10.3 アクセス制限
- 環境変数 `ALLOWED_EMAILS` で許可するGoogleアカウントを限定（2人分）
- 許可リスト外のユーザーはログイン後にエラー画面を表示しセッション破棄
- Supabaseの認証設定でもドメイン制限を検討

---

## 11. パフォーマンス最適化

- **React Server Components**: データフェッチはサーバーコンポーネントで実行
- **Streaming**: `loading.tsx` と `Suspense` による段階的レンダリング
- **キャッシュ**: Next.js の `revalidatePath` / `revalidateTag` で適切にキャッシュ無効化
- **画像最適化**: `next/image` でアバター等を最適化
- **データベースインデックス**: `expense_date`, `couple_id`, `category_id` にインデックス
- **RLSパフォーマンス**: RLSポリシー内の `auth.uid()` を `(SELECT auth.uid())` でラップしクエリプランナーを最適化
- **RLS参照カラムのインデックス**: RLSポリシーで参照する全カラムにインデックスを付与

---

## 12. 開発ロードマップ

### Phase 1: MVP（4-6週間）
1. **Week 1**: プロジェクトセットアップ、DB設計、認証
2. **Week 2**: ペアリング機能、プロフィール設定
3. **Week 3**: 支出CRUD、カテゴリ管理
4. **Week 4**: ダッシュボード、精算計算
5. **Week 5-6**: UI/UX磨き込み、テスト、デプロイ

### Phase 2: 機能拡張
- 固定費自動登録
- 予算管理
- 通知機能
- レシートOCR

---

## 13. 環境変数

```env
# .env.local
NEXT_PUBLIC_SUPABASE_URL=your_supabase_url
NEXT_PUBLIC_SUPABASE_ANON_KEY=your_supabase_anon_key
SUPABASE_SERVICE_ROLE_KEY=your_service_role_key  # サーバーサイドのみ
```

---

## 14. デプロイ構成

### Vercel
- GitHub連携による自動デプロイ
- プレビューデプロイ（PRごと）
- 環境変数はVercelダッシュボードで管理

### Supabase
- プロジェクト作成（東京リージョン: ap-northeast-1）
- マイグレーションは `supabase db push` で管理
- 本番/ステージングのプロジェクトを分離
