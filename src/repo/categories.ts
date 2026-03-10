import { createClient } from "@/lib/supabase/server";
import type { Category } from "@/types";

/**
 * カップルのカテゴリ一覧を取得
 */
export async function getCategories(coupleId: string): Promise<Category[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("categories")
    .select("*")
    .eq("couple_id", coupleId)
    .order("sort_order");

  if (error) throw error;
  return (data ?? []) as Category[];
}
