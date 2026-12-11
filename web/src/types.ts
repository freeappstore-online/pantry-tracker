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
