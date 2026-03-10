import { createClient } from "@/lib/supabase/server";
import type { Settlement } from "@/types";

/**
 * 精算を記録
 */
export async function insertSettlement(
  settlement: Omit<Settlement, "id" | "created_at">
): Promise<Settlement> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("settlements")
    .insert(settlement)
    .select()
    .single();

  if (error) throw error;
  return data as Settlement;
}

/**
 * 精算履歴を取得
 */
export async function getSettlements(coupleId: string): Promise<Settlement[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("settlements")
    .select("*")
    .eq("couple_id", coupleId)
    .order("settled_month", { ascending: false });

  if (error) throw error;
  return (data ?? []) as Settlement[];
}
