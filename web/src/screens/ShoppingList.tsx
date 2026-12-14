import { useState, useMemo, useCallback } from "react";
import { PageHeader, useToast } from "@freeappstore/sdk/ui";
import { isOnShoppingList, type PantryItem } from "../types";

interface Props {
  items: PantryItem[];
  onSave: (items: PantryItem[]) => { ok: boolean; reason?: string };
}

const STOCK_BADGE: Record<string, string> = {
  low: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
  out: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
};

export default function ShoppingList({ items, onSave }: Props) {
  const toast = useToast();
  const [ticked, setTicked] = useState<Set<string>>(new Set());

  const safeItems = items ?? [];

  const needToBuy = useMemo(
    () =>
      safeItems
        .filter(isOnShoppingList)
        .sort((a, b) => {
          const order: Record<string, number> = { out: 0, low: 1, full: 2 };
          return (order[a.stock] ?? 2) - (order[b.stock] ?? 2);
        }),
    [safeItems]
  );

  // An item can leave the list while ticked: an assistant or another tab restocked or deleted it
  const checked = useMemo(
    () => new Set(needToBuy.filter((i) => ticked.has(i.id)).map((i) => i.id)),
    [needToBuy, ticked]
  );

  const handleCheck = useCallback((id: string) => {
    setTicked((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleMarkBought = useCallback(() => {
    if (checked.size === 0) return;
    const updated = safeItems.map((item) => {
      if (!checked.has(item.id)) return item;
      return {
        ...item,
        stock: "full" as const,
        needToBuy: false,
        updatedAt: Date.now(),
      };
    });
    const result = onSave(updated);
    if (result.ok) {
      setTicked(new Set());
      toast.show(`${checked.size} item${checked.size !== 1 ? "s" : ""} marked as restocked`, { variant: "success" });
    } else {
      toast.show(result.reason ?? "Could not update items", { variant: "error" });
    }
  }, [checked, safeItems, onSave, toast]);

  const handleClearBought = useCallback(() => {
    setTicked(new Set());
  }, []);

  const handleSelectAll = useCallback(() => {
    if (checked.size === needToBuy.length) {
      setTicked(new Set());
    } else {
      setTicked(new Set(needToBuy.map((i) => i.id)));
    }
  }, [checked, needToBuy]);

  const allSelected = needToBuy.length > 0 && checked.size === needToBuy.length;

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-8">
      {/* visually hidden — keeps focus management for a11y */}
      <div className="sr-only">
        <PageHeader title="Shopping List" />
      </div>

      {needToBuy.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--paper)] p-10 text-center space-y-2">
          <p className="text-4xl">✅</p>
          <p className="font-semibold text-[var(--ink)]">All stocked up!</p>
          <p className="text-sm text-[var(--muted)]">
            Items marked low, out of stock, or flagged to buy will appear here.
          </p>
        </div>
      ) : (
        <>
          {/* Toolbar */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              onClick={handleSelectAll}
              className="px-3 py-2 rounded-xl text-sm font-medium bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)] transition-colors min-h-[44px]"
              aria-pressed={allSelected}
            >
              {allSelected ? "Deselect all" : "Select all"}
            </button>
            {checked.size > 0 && (
              <>
                <button
                  onClick={handleMarkBought}
                  className="px-3 py-2 rounded-xl text-sm font-semibold bg-[var(--accent)] text-white hover:opacity-90 transition-opacity min-h-[44px]"
                >
                  ✅ Mark {checked.size} bought
                </button>
                <button
                  onClick={handleClearBought}
                  className="px-3 py-2 rounded-xl text-sm font-medium bg-[var(--panel)] text-[var(--muted)] hover:bg-[var(--line)] transition-colors min-h-[44px]"
                >
                  Clear
                </button>
              </>
            )}
            <span className="ml-auto text-sm text-[var(--muted)]" aria-live="polite">
              {needToBuy.length} item{needToBuy.length !== 1 ? "s" : ""}
            </span>
          </div>

          {/* List */}
          <ul className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] divide-y divide-[var(--line)]" aria-label="Shopping list">
            {needToBuy.map((item) => {
              const isChecked = checked.has(item.id);
              return (
                <li key={item.id}>
                  <label
                    className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer select-none transition-colors min-h-[56px] ${
                      isChecked ? "bg-[var(--panel)]" : "hover:bg-[var(--panel)]"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={isChecked}
                      onChange={() => handleCheck(item.id)}
                      className="w-5 h-5 shrink-0 rounded accent-[var(--accent)]"
                      aria-label={`Mark ${item.name} as bought`}
                    />
                    <div className="flex-1 min-w-0">
                      <p className={`font-medium truncate ${isChecked ? "line-through text-[var(--muted)]" : "text-[var(--ink)]"}`}>
                        {item.name}
                      </p>
                      {item.quantity && (
                        <p className="text-xs text-[var(--muted)] truncate">{item.quantity}</p>
                      )}
                    </div>
                    {item.stock !== "full" && (
                      <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${STOCK_BADGE[item.stock] ?? ""}`}>
                        {item.stock}
                      </span>
                    )}
                  </label>
                </li>
              );
            })}
          </ul>

          {/* Hint */}
          <p className="text-xs text-[var(--muted)] text-center">
            Tick items as you shop, then tap "Mark bought" to restock them.
          </p>
        </>
      )}
    </div>
  );
}
