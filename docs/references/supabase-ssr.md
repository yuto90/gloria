# Supabase SSR リファレンス

## クライアント種別

| 種類       | ファイル                    | 用途                           |
|-----------|----------------------------|--------------------------------|
| Browser   | `src/lib/supabase/client.ts`   | クライアントコンポーネント       |
| Server    | `src/lib/supabase/server.ts`   | RSC, Server Actions            |
| Middleware| `src/lib/supabase/middleware.ts`| Next.js Middleware             |

## 重要な注意点

- サーバーサイドでは `getSession()` ではなく `getUser()` を使用する
- `getSession()` はJWTを検証しないため、サーバーでは信頼しない
- Middleware はセッションリフレッシュのみ担当、認証の唯一の防御線にしない
- RLS ポリシー内の `auth.uid()` は `(SELECT auth.uid())` でラップする
