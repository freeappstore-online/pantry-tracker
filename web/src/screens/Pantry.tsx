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
  { value: "all", label: "All" },
  { value: "fridge", label: "🧊 Fridge" },
  { value: "freezer", label: "❄️ Freezer" },
  { value: "pantry", label: "🥫 Pantry" },
  { value: "other", label: "📦 Other" },
];

export default function Pantry({ items, onSave }: Props) {
  const toast = useToast();
  const [filter, setFilter] = useState<Category | "all">("all");
  const [stockFilter, setStockFilter] = useState<StockLevel | "all">("all");
  const [search, setSearch] = useState("");
  const [editItem, setEditItem] = useState<PantryItem | null>(null);
  const [showModal, setShowModal] = useState(false);

  const filtered = useMemo(() => {
    return (items ?? []).filter((item) => {
      const matchCat = filter === "all" || item.category === filter;
      const matchStock = stockFilter === "all" || item.stock === stockFilter;
      const matchSearch = item.name.toLowerCase().includes(search.toLowerCase());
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
      if (!result.ok) {
        toast.show("Failed to delete item", { variant: "error" });
      } else {
        toast.show("Item removed", { variant: "success" });
      }
    },
    [items, onSave, toast]
  );

  const handleToggleBuy = useCallback(
    (id: string) => {
      const updated = (items ?? []).map((i) =>
        i.id === id ? { ...i, needToBuy: !i.needToBuy, updatedAt: Date.now() } : i
      );
      onSave(updated);
    },
    [items, onSave]
  );

  const handleSaveItem = useCallback(
    (item: PantryItem) => {
      const list = items ?? [];
      const exists = list.find((i) => i.id === item.id);
      const updated = exists
        ? list.map((i) => (i.id === item.id ? item : i))
        : [...list, item];
      const result = onSave(updated);
      if (result.ok) {
        setShowModal(false);
        toast.show(exists ? "Item updated" : "Item added", { variant: "success" });
      } else {
        toast.show("Failed to save item", { variant: "error" });
      }
    },
    [items, onSave, toast]
  );

  return (
    <div className="screen-content">
      <PageHeader title="My Pantry & Fridge" />

      {/* Search */}
      <div className="px-4 pb-3">
        <div className="relative">
          <svg
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--muted)]"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
            aria-hidden="true"
          >
            <circle cx="11" cy="11" r="8" />
            <path d="m21 21-4.35-4.35" />
          </svg>
          <input
            type="search"
            placeholder="Search items…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 rounded-xl border border-[var(--line)] bg-[var(--paper)] text-[var(--ink)] placeholder:text-[var(--muted)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            aria-label="Search pantry items"
          />
        </div>
      </div>

      {/* Category filter */}
      <div className="px-4 pb-2 flex gap-2 overflow-x-auto scrollbar-hide">
        {CATEGORIES.map((cat) => (
          <button
            key={cat.value}
            onClick={() => setFilter(cat.value)}
            className={`flex-shrink-0 px-3 py-1.5 rounded-full text-sm font-medium transition-colors ${
              filter === cat.value
                ? "bg-[var(--accent)] text-white"
                : "bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)]"
            }`}
          >
            {cat.label}
          </button>
        ))}
      </div>

      {/* Stock filter */}
      <div className="px-4 pb-4 flex gap-2 flex-wrap">
        {(["all", "full", "low", "out"] as const).map((s) => (
          <button
            key={s}
            onClick={() => setStockFilter(s)}
            className={`px-3 py-1 rounded-full text-xs font-semibold uppercase tracking-wide transition-colors ${
              stockFilter === s
                ? s === "all"
                  ? "bg-[var(--ink)] text-[var(--paper)]"
                  : s === "full"
                  ? "bg-green-500 text-white"
                  : s === "low"
                  ? "bg-amber-500 text-white"
                  : "bg-red-500 text-white"
                : "bg-[var(--panel)] text-[var(--muted)] hover:bg-[var(--line)]"
            }`}
          >
            {s === "all" ? "All Stock" : s}
          </button>
        ))}
      </div>

      {/* Items list */}
      {filtered.length === 0 ? (
        <div className="flex flex-col items-center justify-center py-20 px-6 text-center">
          <span className="text-5xl mb-4">🛒</span>
          <p className="text-[var(--ink)] font-semibold text-lg mb-1">
            {(items ?? []).length === 0 ? "Your pantry is empty" : "No items match"}
          </p>
          <p className="text-[var(--muted)] text-sm mb-6">
            {(items ?? []).length === 0
              ? "Add your first item to start tracking what you have."
              : "Try adjusting your filters or search."}
          </p>
          {(items ?? []).length === 0 && (
            <button
              onClick={handleAdd}
              className="px-5 py-2.5 bg-[var(--accent)] text-white rounded-xl font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              Add First Item
            </button>
          )}
        </div>
      ) : (
        <div className="px-4 pb-28 flex flex-col gap-3">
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

      {/* FAB */}
      <button
        onClick={handleAdd}
        className="fixed bottom-20 right-5 w-14 h-14 rounded-full bg-[var(--accent)] text-white shadow-lg flex items-center justify-center hover:opacity-90 transition-opacity focus:outline-none focus:ring-2 focus:ring-[var(--accent)] focus:ring-offset-2"
        aria-label="Add new item"
      >
        <svg
          className="w-7 h-7"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
        </svg>
      </button>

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
