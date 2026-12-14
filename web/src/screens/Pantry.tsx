import { useState, useMemo, useCallback } from "react";
import { PageHeader, useToast } from "@freeappstore/sdk/ui";
import type { PantryItem, Category, StockLevel } from "../types";
import { ItemCard } from "../components/ItemCard";
import { ItemModal } from "../components/ItemModal";

interface Props {
  items: PantryItem[];
  onSave: (items: PantryItem[]) => { ok: boolean; reason?: string };
}

const CATEGORIES: { value: Category | "all"; label: string }[] = [
  { value: "all",     label: "All" },
  { value: "fridge",  label: "🧊 Fridge" },
  { value: "freezer", label: "❄️ Freezer" },
  { value: "pantry",  label: "🥫 Pantry" },
  { value: "other",   label: "📦 Other" },
];

const STOCK_FILTERS: { value: StockLevel | "all"; label: string }[] = [
  { value: "all",  label: "Any stock" },
  { value: "full", label: "✅ Full" },
  { value: "low",  label: "⚠️ Low" },
  { value: "out",  label: "🚨 Out" },
];

export default function Pantry({ items, onSave }: Props) {
  const toast = useToast();
  const [filter, setFilter]           = useState<Category | "all">("all");
  const [stockFilter, setStockFilter] = useState<StockLevel | "all">("all");
  const [search, setSearch]           = useState("");
  const [editItem, setEditItem]       = useState<PantryItem | null>(null);
  const [showModal, setShowModal]     = useState(false);

  const filtered = useMemo(() => {
    return (items ?? []).filter((item) => {
      const matchCat    = filter === "all" || item.category === filter;
      const matchStock  = stockFilter === "all" || item.stock === stockFilter;
      const matchSearch = item.name.toLowerCase().includes(search.trim().toLowerCase());
      return matchCat && matchStock && matchSearch;
    });
  }, [items, filter, stockFilter, search]);

  const handleAdd = useCallback(() => {
    setEditItem(null);
    setShowModal(true);
  }, []);

  const handleEdit = useCallback((item: PantryItem) => {
    setEditItem(item);
    setShowModal(true);
  }, []);

  const handleDelete = useCallback(
    (id: string) => {
      const updated = (items ?? []).filter((i) => i.id !== id);
      const result = onSave(updated);
      if (result.ok) {
        toast.show("Item deleted", { variant: "success" });
      } else {
        toast.show(result.reason ?? "Could not delete item", { variant: "error" });
      }
    },
    [items, onSave, toast]
  );

  const handleToggleBuy = useCallback(
    (id: string) => {
      const updated = (items ?? []).map((i) =>
        i.id === id ? { ...i, needToBuy: !i.needToBuy, updatedAt: Date.now() } : i
      );
      const result = onSave(updated);
      if (!result.ok) toast.show(result.reason ?? "Could not update item", { variant: "error" });
    },
    [items, onSave, toast]
  );

  const handleSaveItem = useCallback(
    (item: PantryItem) => {
      const current = items ?? [];
      const exists  = current.some((i) => i.id === item.id);
      const updated = exists
        ? current.map((i) => (i.id === item.id ? item : i))
        : [...current, item];
      const result = onSave(updated);
      if (result.ok) {
        setShowModal(false);
        toast.show(exists ? "Item updated" : "Item added", { variant: "success" });
      } else {
        toast.show(result.reason ?? "Could not save item", { variant: "error" });
      }
    },
    [items, onSave, toast]
  );

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-4 pb-8">
      {/* visually hidden — keeps focus management for a11y */}
      <div className="sr-only">
        <PageHeader title="My Pantry & Fridge" />
      </div>

      {/* Toolbar: search + add button */}
      <div className="flex gap-2 items-center">
        <input
          type="search"
          placeholder="Search items…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          className="flex-1 min-w-0 rounded-xl border border-[var(--line)] bg-[var(--paper)] px-3 py-2.5 text-sm text-[var(--ink)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          aria-label="Search pantry items"
        />
        <button
          onClick={handleAdd}
          className="shrink-0 flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-[var(--accent)] text-white text-sm font-semibold hover:opacity-90 transition-opacity min-h-[44px]"
          aria-label="Add new item"
        >
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
          <span className="hidden sm:inline">Add item</span>
          <span className="sm:hidden">Add</span>
        </button>
      </div>

      {/* Filters — horizontally scrollable on mobile */}
      <div className="space-y-2">
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide" role="group" aria-label="Filter by category">
          {CATEGORIES.map((c) => (
            <button
              key={c.value}
              onClick={() => setFilter(c.value)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-sm font-medium transition-colors min-h-[36px] ${
                filter === c.value
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)]"
              }`}
              aria-pressed={filter === c.value}
            >
              {c.label}
            </button>
          ))}
        </div>
        <div className="flex gap-2 overflow-x-auto pb-1 -mx-4 px-4 scrollbar-hide" role="group" aria-label="Filter by stock level">
          {STOCK_FILTERS.map((s) => (
            <button
              key={s.value}
              onClick={() => setStockFilter(s.value)}
              className={`shrink-0 px-3 py-1.5 rounded-xl text-sm font-medium transition-colors min-h-[36px] ${
                stockFilter === s.value
                  ? "bg-[var(--accent)] text-white"
                  : "bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)]"
              }`}
              aria-pressed={stockFilter === s.value}
            >
              {s.label}
            </button>
          ))}
        </div>
      </div>

      {/* Results count */}
      {search || filter !== "all" || stockFilter !== "all" ? (
        <p className="text-sm text-[var(--muted)]" aria-live="polite">
          {filtered.length} result{filtered.length !== 1 ? "s" : ""}
        </p>
      ) : null}

      {/* Item grid — 1 col mobile, 2 col sm, 3 col lg */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--paper)] p-10 text-center space-y-2">
          <p className="text-3xl">🔍</p>
          <p className="font-semibold text-[var(--ink)]">No items found</p>
          <p className="text-sm text-[var(--muted)]">
            {(items ?? []).length === 0 ? "Tap Add to track your first item." : "Try a different filter or search."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {filtered.map((item) => (
            <ItemCard
              key={item.id}
              item={item}
              onEdit={handleEdit}
              onDelete={handleDelete}
              onToggleBuy={handleToggleBuy}
            />
          ))}
        </div>
      )}

      {/* Modal */}
      {showModal && (
        <ItemModal
          item={editItem}
          onSave={handleSaveItem}
          onClose={() => setShowModal(false)}
        />
      )}
    </div>
  );
}
