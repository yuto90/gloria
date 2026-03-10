import type { Expense, SettlementCalc } from "@/types";
import { DEFAULT_SPLIT_RATIO } from "@/config/constants";

/**
 * 月次精算額を計算
 *
 * ビジネスロジック:
 * 1. split_type="full" の支出は精算対象外
 * 2. "equal" は 50:50、"ratio" はカップルの比率で分担
 * 3. 各自の「負担すべき額」と「実際に支払った額」の差額を算出
 */
export function calculateSettlement(
  expenses: Expense[],
  myUserId: string,
  coupleSplitRatio: number = DEFAULT_SPLIT_RATIO
): SettlementCalc {
  let myPaid = 0;
  let partnerPaid = 0;
  let myShare = 0;
  let partnerShare = 0;

  for (const expense of expenses) {
    if (expense.split_type === "full") {
      // 全額負担 — 精算対象外
      continue;
    }

    const amount = expense.amount;
    const isMyExpense = expense.paid_by === myUserId;

    if (isMyExpense) {
      myPaid += amount;
    } else {
      partnerPaid += amount;
    }

    // 分担比率の決定
    let myRatio: number;
    if (expense.split_type === "equal") {
      myRatio = 50;
    } else {
      myRatio = expense.split_override ?? coupleSplitRatio;
    }

    myShare += Math.round((amount * myRatio) / 100);
    partnerShare += Math.round((amount * (100 - myRatio)) / 100);
  }

  const totalExpenses = myPaid + partnerPaid;
  const diff = myPaid - myShare;

  let settlementDirection: SettlementCalc["settlementDirection"];
  if (diff > 0) {
    settlementDirection = "from_partner";
  } else if (diff < 0) {
    settlementDirection = "to_partner";
  } else {
    settlementDirection = "even";
  }

  return {
    totalExpenses,
    myPaid,
    partnerPaid,
    myShare,
    partnerShare,
    settlementAmount: Math.abs(diff),
    settlementDirection,
  };
}
