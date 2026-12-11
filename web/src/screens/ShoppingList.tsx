import { useState, useMemo, useCallback } from "react";
import { PageHeader, useToast } from "@freeappstore/sdk/ui";
import type { PantryItem } from "../types";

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
  const [checked, setChecked] = useState<Set<string>>(new Set());

  const safeItems = items ?? [];

  const needToBuy = useMemo(
    () =>
      safeItems
        .filter((i) => i.needToBuy || i.stock === "out" || i.stock === "low")
        .sort((a, b) => {
          const order: Record<string, number> = { out: 0, low: 1, full: 2 };
          return (order[a.stock] ?? 2) - (order[b.stock] ?? 2);
        }),
    [safeItems]
  );

  const handleCheck = useCallback((id: string) => {
    setChecked((prev) => {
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
      setChecked(new Set());
      toast.show(
        `${checked.size} item${checked.size > 1 ? "s" : ""} marked as restocked!`,
        { variant: "success" }
      );
    } else {
      toast.show("Failed to save", { variant: "error" });
    }
  }, [checked, safeItems, onSave, toast]);

  const handleClearBought = useCallback(() => {
    setChecked(new Set());
  }, []);

  const grouped = useMemo(() => {
    const groups: Record<string, PantryItem[]> = {};
    for (const item of needToBuy) {
      if (!groups[item.category]) groups[item.category] = [];
      groups[item.category].push(item);
    }
    return groups;
  }, [needToBuy]);

  const categoryLabels: Record<string, string> = {
    fridge: "🧊 Fridge",
    freezer: "❄️ Freezer",
    pantry: "🥫 Pantry",
    other: "📦 Other",
  };

  return (
    <div className="screen-content">
      <PageHeader title="Shopping List" />

      {needToBuy.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <span className="text-5xl mb-4">✅</span>
          <p className="text-[var(--ink)] font-semibold text-lg mb-1">All stocked up!</p>
          <p className="text-[var(--muted)] text-sm">
            Items marked as low or out of stock will appear here automatically.
          </p>
        </div>
      ) : (
        <>
          {/* Summary bar */}
          <div className="mx-4 mb-4 p-3 rounded-xl bg-[var(--panel)] flex items-center justify-between gap-3 flex-wrap">
            <p className="text-sm text-[var(--muted)]">
              <span className="font-bold text-[var(--ink)]">{needToBuy.length}</span> item
              {needToBuy.length !== 1 ? "s" : ""} to buy
              {checked.size > 0 && (
                <span className="ml-1 text-[var(--accent)] font-semibold">
                  · {checked.size} checked
                </span>
              )}
            </p>
            {checked.size > 0 && (
              <div className="flex gap-2">
                <button
                  onClick={handleClearBought}
                  className="text-xs px-3 py-1.5 rounded-lg border border-[var(--line)] text-[var(--muted)] hover:bg-[var(--line)] transition-colors"
                >
                  Clear
                </button>
                <button
                  onClick={handleMarkBought}
                  className="text-xs px-3 py-1.5 rounded-lg bg-green-500 text-white font-semibold hover:bg-green-600 transition-colors"
                >
                  Mark Restocked
                </button>
              </div>
            )}
          </div>

          {/* Grouped list */}
          <div className="px-4 pb-24 flex flex-col gap-5">
            {Object.entries(grouped).map(([cat, catItems]) => (
              <div key={cat}>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--muted)] mb-2 px-1">
                  {categoryLabels[cat] ?? cat}
                </p>
                <div className="flex flex-col gap-2">
                  {catItems.map((item) => (
                    <label
                      key={item.id}
                      className={`flex items-center gap-3 p-3 rounded-xl border cursor-pointer transition-all ${
                        checked.has(item.id)
                          ? "border-green-400 bg-green-50 dark:bg-green-900/20 opacity-60"
                          : "border-[var(--line)] bg-[var(--paper)] hover:border-[var(--accent)]"
                      }`}
                    >
                      <input
                        type="checkbox"
                        checked={checked.has(item.id)}
                        onChange={() => handleCheck(item.id)}
                        className="w-5 h-5 rounded accent-[var(--accent)] cursor-pointer flex-shrink-0"
                        aria-label={`Mark ${item.name} as bought`}
                      />
                      <div className="flex-1 min-w-0">
                        <p
                          className={`font-semibold text-sm ${
                            checked.has(item.id)
                              ? "line-through text-[var(--muted)]"
                              : "text-[var(--ink)]"
                          }`}
                        >
                          {item.name}
                        </p>
                        {item.quantity && (
                          <p className="text-xs text-[var(--muted)] mt-0.5">{item.quantity}</p>
                        )}
                        {item.note && (
                          <p className="text-xs text-[var(--muted)] mt-0.5 italic">{item.note}</p>
                        )}
                      </div>
                      <span
                        className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase flex-shrink-0 ${
                          STOCK_BADGE[item.stock] ?? "bg-[var(--panel)] text-[var(--muted)]"
                        }`}
                      >
                        {item.stock}
                      </span>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
