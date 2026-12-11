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
    bar: "bg-green-500",
    badge: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    label: "Full",
  },
  low: {
    bar: "bg-amber-500",
    badge: "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    label: "Low",
  },
  out: {
    bar: "bg-red-500",
    badge: "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
    label: "Out",
  },
};

const CATEGORY_EMOJI: Record<string, string> = {
  fridge: "🧊",
  freezer: "❄️",
  pantry: "🥫",
  other: "📦",
};

export function ItemCard({ item, onEdit, onDelete, onToggleBuy }: Props) {
  const [confirmDelete, setConfirmDelete] = useState(false);
  const style = STOCK_STYLES[item.stock] ?? STOCK_STYLES.full;
  const stockPct = item.stock === "full" ? 100 : item.stock === "low" ? 35 : 5;

  return (
    <div
      className={`rounded-2xl border bg-[var(--paper)] overflow-hidden transition-all ${
        item.stock === "out"
          ? "border-red-200 dark:border-red-800"
          : item.stock === "low"
          ? "border-amber-200 dark:border-amber-800"
          : "border-[var(--line)]"
      }`}
    >
      {/* Stock bar */}
      <div className="h-1 w-full bg-[var(--line)]">
        <div
          className={`h-full ${style.bar} transition-all duration-500`}
          style={{ width: `${stockPct}%` }}
        />
      </div>

      <div className="p-4">
        <div className="flex items-start gap-3">
          <span className="text-2xl mt-0.5 flex-shrink-0">{CATEGORY_EMOJI[item.category] ?? "📦"}</span>

          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <h3 className="font-bold text-[var(--ink)] text-base leading-tight">{item.name}</h3>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase ${style.badge}`}>
                {style.label}
              </span>
              {item.needToBuy && (
                <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-blue-100 text-blue-700 dark:bg-blue-900/40 dark:text-blue-300">
                  🛒 Buy
                </span>
              )}
            </div>
            {item.quantity && (
              <p className="text-sm text-[var(--muted)] mt-0.5">{item.quantity}</p>
            )}
            {item.note && (
              <p className="text-xs text-[var(--muted)] mt-1 italic">{item.note}</p>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-1 flex-shrink-0">
            <button
              onClick={() => onToggleBuy(item.id)}
              title={item.needToBuy ? "Remove from shopping list" : "Add to shopping list"}
              className={`p-2 rounded-lg transition-colors ${
                item.needToBuy
                  ? "bg-blue-100 text-blue-600 dark:bg-blue-900/40 dark:text-blue-300"
                  : "text-[var(--muted)] hover:bg-[var(--panel)]"
              }`}
              aria-pressed={item.needToBuy}
              aria-label={item.needToBuy ? "Remove from shopping list" : "Add to shopping list"}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />
              </svg>
            </button>
            <button
              onClick={() => onEdit(item)}
              title="Edit item"
              className="p-2 rounded-lg text-[var(--muted)] hover:bg-[var(--panel)] transition-colors"
              aria-label={`Edit ${item.name}`}
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                <path strokeLinecap="round" strokeLinejoin="round" d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" />
              </svg>
            </button>
            {confirmDelete ? (
              <div className="flex gap-1">
                <button
                  onClick={() => onDelete(item.id)}
                  className="px-2 py-1 rounded-lg bg-red-500 text-white text-xs font-semibold hover:bg-red-600 transition-colors"
                  aria-label="Confirm delete"
                >
                  Delete
                </button>
                <button
                  onClick={() => setConfirmDelete(false)}
                  className="px-2 py-1 rounded-lg bg-[var(--panel)] text-[var(--muted)] text-xs hover:bg-[var(--line)] transition-colors"
                  aria-label="Cancel delete"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                onClick={() => setConfirmDelete(true)}
                title="Delete item"
                className="p-2 rounded-lg text-[var(--muted)] hover:bg-red-50 hover:text-red-500 dark:hover:bg-red-900/20 transition-colors"
                aria-label={`Delete ${item.name}`}
              >
                <svg className="w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
