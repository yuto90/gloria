import { createClient } from "@/lib/supabase/server";
import type { Profile } from "@/types";

/**
 * 自分のプロフィールを取得
 */
export async function getMyProfile(userId: string): Promise<Profile | null> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("id", userId)
    .single();

  if (error) return null;
  return data as Profile;
}

/**
 * カップルのメンバーを取得
 */
export async function getCoupleMembers(
  coupleId: string
): Promise<Profile[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("profiles")
    .select("*")
    .eq("couple_id", coupleId);

  if (error) throw error;
  return (data ?? []) as Profile[];
}
