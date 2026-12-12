import { useState } from "react";
import type { PantryItem } from "../types";

interface Props {
  item: PantryItem;
  onEdit: (item: PantryItem) => void;
  onDelete: (id: string) => void;
  onToggleBuy: (id: string) => void;
}

const STOCK_STYLES: Record<string, { bar: string; badge: string; label: string }> = {
  full: {
    bar:   "bg-green-500",
    badge: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    label: "Full",
  },
  low: {
    bar:   "bg-amber-500",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    label: "Low",
  },
  out: {
    bar:   "bg-red-500",
    badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    label: "Out",
  },
};

const CATEGORY_EMOJI: Record<string, string> = {
  fridge:  "🧊",
  freezer: "❄️",
  pantry:  "🥫",
  other:   "📦",
};

export function ItemCard({ item, onEdit, onDelete, onToggleBuy }: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const style    = STOCK_STYLES[item.stock] ?? STOCK_STYLES.full;
  const stockPct = item.stock === "full" ? 100 : item.stock === "low" ? 35 : 5;

  return (
    <div
      className={`rounded-2xl border bg-[var(--paper)] overflow-hidden flex flex-col transition-all ${
        item.stock === "out"
          ? "border-red-200 dark:border-red-800"
          : item.stock === "low"
          ? "border-amber-200 dark:border-amber-800"
          : "border-[var(--line)]"
      }`}
    >
      {/* Stock bar */}
      <div className="h-1 bg-[var(--panel)]">
        <div
          className={`h-full ${style.bar} transition-all duration-500`}
          style={{ width: `${stockPct}%` }}
          role="presentation"
        />
      </div>

      <div className="p-4 flex flex-col gap-3 flex-1">
        {/* Header row */}
        <div className="flex items-start gap-2 min-w-0">
          <span className="text-xl shrink-0 mt-0.5" aria-hidden="true">
            {CATEGORY_EMOJI[item.category] ?? "📦"}
          </span>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-[var(--ink)] leading-snug break-words">{item.name}</p>
            {item.quantity && (
              <p className="text-xs text-[var(--muted)] mt-0.5 truncate">{item.quantity}</p>
            )}
          </div>
          <span className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${style.badge}`}>
            {style.label}
          </span>
        </div>

        {/* Note */}
        {item.note && (
          <p className="text-sm text-[var(--muted)] leading-snug break-words">{item.note}</p>
        )}

        {/* Shopping flag */}
        {item.needToBuy && (
          <span className="self-start text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
            🛒 On list
          </span>
        )}

        {/* Actions */}
        <div className="mt-auto pt-1 flex flex-wrap gap-2">
          <button
            onClick={() => onEdit(item)}
            className="flex-1 min-w-[60px] px-3 py-2 rounded-xl text-sm font-medium bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)] transition-colors min-h-[40px]"
            aria-label={`Edit ${item.name}`}
          >
            Edit
          </button>
          <button
            onClick={() => onToggleBuy(item.id)}
            className={`flex-1 min-w-[60px] px-3 py-2 rounded-xl text-sm font-medium transition-colors min-h-[40px] ${
              item.needToBuy
                ? "bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300 hover:bg-blue-200 dark:hover:bg-blue-900/60"
                : "bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)]"
            }`}
            aria-label={item.needToBuy ? `Remove ${item.name} from shopping list` : `Add ${item.name} to shopping list`}
            aria-pressed={item.needToBuy}
          >
            {item.needToBuy ? "🛒 Listed" : "+ List"}
          </button>

          {/* Delete with confirm */}
          {confirmDelete ? (
            <div className="w-full flex gap-2">
              <button
                onClick={() => onDelete(item.id)}
                className="flex-1 px-3 py-2 rounded-xl text-sm font-semibold bg-red-500 text-white hover:bg-red-600 transition-colors min-h-[40px]"
                aria-label={`Confirm delete ${item.name}`}
              >
                Delete
              </button>
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 px-3 py-2 rounded-xl text-sm font-medium bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)] transition-colors min-h-[40px]"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              onClick={() => setConfirmDelete(true)}
              className="px-3 py-2 rounded-xl text-sm font-medium text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors min-h-[40px]"
              aria-label={`Delete ${item.name}`}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6" />
              </svg>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
