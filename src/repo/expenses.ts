import { createClient } from "@/lib/supabase/server";
import type { Expense } from "@/types";

/**
 * 月次支出一覧を取得
 */
export async function getMonthlyExpenses(
  coupleId: string,
  yearMonth: string
): Promise<Expense[]> {
  const supabase = await createClient();
  const startDate = `${yearMonth}-01`;
  const endDate = `${yearMonth}-31`;

  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("couple_id", coupleId)
    .gte("expense_date", startDate)
    .lte("expense_date", endDate)
    .order("expense_date", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Expense[];
}

/**
 * 支出を1件取得
 */
export async function getExpenseById(id: string): Promise<Expense | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expenses")
    .select("*")
    .eq("id", id)
    .single();

  if (error) return null;
  return data as Expense;
}

/**
 * 支出を作成
 */
export async function insertExpense(
  expense: Omit<Expense, "id" | "created_at" | "updated_at">
): Promise<Expense> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expenses")
    .insert(expense)
    .select()
    .single();

  if (error) throw error;
  return data as Expense;
}

/**
 * 支出を更新
 */
export async function updateExpense(
  id: string,
  updates: Partial<Omit<Expense, "id" | "created_at" | "updated_at">>
): Promise<Expense> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("expenses")
    .update({ ...updates, updated_at: new Date().toISOString() })
    .eq("id", id)
    .select()
    .single();

  if (error) throw error;
  return data as Expense;
}

/**
 * 支出を削除
 */
export async function deleteExpense(id: string): Promise<void> {
  const supabase = await createClient();
  const { error } = await supabase.from("expenses").delete().eq("id", id);

  if (error) throw error;
}
