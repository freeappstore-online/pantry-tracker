import type { PantryItem } from "./types";

export const STORAGE_KEY = "pantry-tracker:items";

function isValidItem(item: any): item is PantryItem {
  return (
    typeof item === "object" &&
    item !== null &&
    typeof item.id === "string" &&
    typeof item.name === "string" &&
    typeof item.category === "string" &&
    typeof item.stock === "string" &&
    typeof item.quantity === "string" &&
    typeof item.note === "string" &&
    typeof item.needToBuy === "boolean" &&
    typeof item.updatedAt === "number"
  );
}

export function loadItems(): PantryItem[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    // Keep the readable items when one is not: an empty list here would be saved over all of them
    return Array.isArray(parsed) ? parsed.filter(isValidItem) : [];
  } catch {
    return [];
  }
}

export function saveItems(items: PantryItem[]): { ok: boolean; reason?: string } {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
    return { ok: true };
  } catch (e) {
    return { ok: false, reason: e instanceof Error ? e.message : "Storage error" };
  }
}
