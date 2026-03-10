"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { ActionResult, Expense } from "@/types";
import { getAuthUser } from "./auth";
import { getMyProfile } from "@/repo/profiles";
import * as expenseRepo from "@/repo/expenses";

const createExpenseSchema = z.object({
  category_id: z.string().uuid(),
  amount: z.number().int().positive(),
  description: z.string().optional(),
  expense_date: z.string(),
  paid_by: z.string().uuid(),
  split_type: z.enum(["ratio", "equal", "full"]),
  split_override: z.number().int().min(0).max(100).optional(),
});

export async function createExpense(
  input: z.infer<typeof createExpenseSchema>
): Promise<ActionResult<Expense>> {
  const user = await getAuthUser();
  const profile = await getMyProfile(user.id);

  if (!profile?.couple_id) {
    return { success: false, error: "カップルが設定されていません" };
  }

  const parsed = createExpenseSchema.safeParse(input);
  if (!parsed.success) {
    return { success: false, error: "入力内容が正しくありません" };
  }

  const expense = await expenseRepo.insertExpense({
    ...parsed.data,
    couple_id: profile.couple_id,
    split_override: parsed.data.split_override ?? null,
    description: parsed.data.description ?? null,
    created_by: user.id,
  });

  revalidatePath("/dashboard");
  revalidatePath("/expenses");

  return { success: true, data: expense };
}

export async function removeExpense(
  id: string
): Promise<ActionResult<void>> {
  await getAuthUser();

  await expenseRepo.deleteExpense(id);

  revalidatePath("/dashboard");
  revalidatePath("/expenses");

  return { success: true, data: undefined };
}
