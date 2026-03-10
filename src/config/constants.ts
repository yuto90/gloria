import type { Category } from "@/types";

/**
 * アプリケーション定数
 */
export const APP_NAME = "Gloria";

export const DEFAULT_SPLIT_RATIO = 50;

export const SPLIT_TYPES = ["ratio", "equal", "full"] as const;

/**
 * デフォルトカテゴリ定義
 */
export const DEFAULT_CATEGORIES: Omit<
  Category,
  "id" | "couple_id" | "created_at"
>[] = [
  { name: "食費", icon: "🍚", color: "#F59E0B", sort_order: 0, is_default: true },
  { name: "外食", icon: "🍽️", color: "#EF4444", sort_order: 1, is_default: true },
  { name: "日用品", icon: "🧴", color: "#3B82F6", sort_order: 2, is_default: true },
  { name: "家賃", icon: "🏠", color: "#8B5CF6", sort_order: 3, is_default: true },
  { name: "光熱費", icon: "💡", color: "#F97316", sort_order: 4, is_default: true },
  { name: "通信費", icon: "📱", color: "#06B6D4", sort_order: 5, is_default: true },
  { name: "交通費", icon: "🚃", color: "#10B981", sort_order: 6, is_default: true },
  { name: "娯楽", icon: "🎮", color: "#EC4899", sort_order: 7, is_default: true },
  { name: "医療", icon: "🏥", color: "#14B8A6", sort_order: 8, is_default: true },
  { name: "その他", icon: "📦", color: "#6B7280", sort_order: 9, is_default: true },
];
