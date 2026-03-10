# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Gloria - 同棲カップル用の家計簿アプリ（個人利用、2ユーザー限定）

## Tech Stack

- **Framework**: Next.js 15 (App Router) + TypeScript
- **Styling**: Tailwind CSS v4 + shadcn/ui
- **Database/Auth**: Supabase (PostgreSQL, Auth with Google SSO only, Realtime)
- **Deployment**: Vercel
- **Validation**: Zod
- **Charts**: Recharts

## Architecture

- App Router with route groups: `(auth)` for login, `(main)` for authenticated pages
- React Server Components by default; `'use client'` only for interactive components
- Server Actions for all mutations (no REST API)
- Supabase clients: browser (`lib/supabase/client.ts`), server (`lib/supabase/server.ts`), middleware (`lib/supabase/middleware.ts`) using `@supabase/ssr`
- Row Level Security on all tables, scoped by `couple_id`
- Access restricted to 2 allowed Google accounts via `ALLOWED_EMAILS` env var

## Key Design Decisions

- Amounts stored as integers (JPY, no decimals) to avoid floating-point errors
- Auth: always use `supabase.auth.getUser()` on server (never trust `getSession()`)
- Three-layer auth: Middleware (session refresh) + Server Actions (token verification) + RLS (DB-level)
- Couple is pre-seeded; second user auto-joins on first login
- RLS policies use `(SELECT auth.uid())` wrapper for query planner optimization

## Database Tables

`profiles`, `couples`, `categories`, `expenses`, `settlements` — see `docs/design.md` for full schema and RLS policies.

## Environment Variables

```
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_ANON_KEY
SUPABASE_SERVICE_ROLE_KEY
ALLOWED_EMAILS=user1@gmail.com,user2@gmail.com
```

## Language

All UI text, comments, and documentation should be in Japanese.
