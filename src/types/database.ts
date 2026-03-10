/**
 * データベーステーブルの型定義
 * Supabase の型生成で上書き可能（npx supabase gen types typescript）
 */

export type Profile = {
  id: string;
  display_name: string;
  avatar_url: string | null;
  couple_id: string | null;
  created_at: string;
  updated_at: string;
};

export type Couple = {
  id: string;
  split_ratio: number;
  created_at: string;
  updated_at: string;
};

export type Category = {
  id: string;
  couple_id: string;
  name: string;
  icon: string;
  color: string;
  sort_order: number;
  is_default: boolean;
  created_at: string;
};

export type Expense = {
  id: string;
  couple_id: string;
  paid_by: string;
  category_id: string;
  amount: number;
  description: string | null;
  expense_date: string;
  split_type: "ratio" | "equal" | "full";
  split_override: number | null;
  created_by: string;
  created_at: string;
  updated_at: string;
};

export type Settlement = {
  id: string;
  couple_id: string;
  settled_by: string;
  amount: number;
  settled_month: string;
  note: string | null;
  created_at: string;
};
