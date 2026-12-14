export type Category = "fridge" | "pantry" | "freezer" | "other";
export type StockLevel = "full" | "low" | "out";

export interface PantryItem {
  id: string;
  name: string;
  category: Category;
  stock: StockLevel;
  quantity: string; // e.g. "2 cans", "half a bag"
  note: string;
  needToBuy: boolean;
  updatedAt: number;
}

export const CATEGORIES: Category[] = ["fridge", "freezer", "pantry", "other"];
export const STOCK_LEVELS: StockLevel[] = ["full", "low", "out"];

/** Flagged by hand, or running out */
export function isOnShoppingList(item: PantryItem): boolean {
  return item.needToBuy || item.stock !== "full";
}

export function newItemId(): string {
  return `item-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
