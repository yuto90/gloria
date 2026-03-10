export type { Profile, Couple, Category, Expense, Settlement } from "./database";

/**
 * Server Actions の共通レスポンス型
 */
export type ActionResult<T> =
  | { success: true; data: T }
  | { success: false; error: string };

/**
 * ダッシュボード用サマリー
 */
export type DashboardSummary = {
  totalAmount: number;
  myAmount: number;
  partnerAmount: number;
  settlementAmount: number;
  settlementDirection: "to_partner" | "from_partner" | "even";
  byCategory: CategorySummary[];
};

export type CategorySummary = {
  categoryId: string;
  categoryName: string;
  icon: string;
  color: string;
  amount: number;
};

/**
 * 精算計算結果
 */
export type SettlementCalc = {
  totalExpenses: number;
  myPaid: number;
  partnerPaid: number;
  myShare: number;
  partnerShare: number;
  settlementAmount: number;
  settlementDirection: "to_partner" | "from_partner" | "even";
};
