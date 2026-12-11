import { useState, useEffect, useRef } from "react";
import type { PantryItem, Category, StockLevel } from "../types";

interface Props {
  item: PantryItem | null;
  onSave: (item: PantryItem) => void;
  onClose: () => void;
}

function newItem(): PantryItem {
  return {
    id: `item-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    name: "",
    category: "pantry",
    stock: "full",
    quantity: "",
    note: "",
    needToBuy: false,
    updatedAt: Date.now(),
  };
}

const CATEGORIES: { value: Category; label: string }[] = [
  { value: "fridge", label: "🧊 Fridge" },
  { value: "freezer", label: "❄️ Freezer" },
  { value: "pantry", label: "🥫 Pantry" },
  { value: "other", label: "📦 Other" },
];

const STOCK_LEVELS: { value: StockLevel; label: string; desc: string }[] = [
  { value: "full", label: "✅ Full", desc: "Plenty in stock" },
  { value: "low", label: "⚠️ Low", desc: "Running low, buy soon" },
  { value: "out", label: "🚨 Out", desc: "Completely out of stock" },
];

export function ItemModal({ item, onSave, onClose }: Props) {
  const [form, setForm] = useState<PantryItem>(() => (item ? { ...item } : newItem()));
  const [errors, setErrors] = useState<{ name?: string }>({});
  const nameRef = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setForm(item ? { ...item } : newItem());
    setErrors({});
  }, [item]);

  useEffect(() => {
    // Focus name input on open
    const t = setTimeout(() => nameRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  // Trap focus inside modal
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const focusable = el.querySelectorAll<HTMLElement>(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const trap = (e: KeyboardEvent) => {
      if (e.key === "Tab") {
        if (e.shiftKey) {
          if (document.activeElement === first) {
            e.preventDefault();
            last?.focus();
          }
        } else {
          if (document.activeElement === last) {
            e.preventDefault();
            first?.focus();
          }
        }
      }
      if (e.key === "Escape") onClose();
    };
    el.addEventListener("keydown", trap);
    return () => el.removeEventListener("keydown", trap);
  }, [onClose]);

  const validate = () => {
    const errs: { name?: string } = {};
    if (!form.name.trim()) errs.name = "Name is required";
    setErrors(errs);
    return Object.keys(errs).length === 0;
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validate()) return;
    onSave({ ...form, name: form.name.trim(), updatedAt: Date.now() });
  };

  const set = <K extends keyof PantryItem>(key: K, value: PantryItem[K]) =>
    setForm((prev) => ({ ...prev, [key]: value }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center"
      role="dialog"
      aria-modal="true"
      aria-label={item ? "Edit item" : "Add item"}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div
        ref={dialogRef}
        className="relative w-full sm:max-w-md bg-[var(--paper)] rounded-t-3xl sm:rounded-2xl shadow-2xl p-6 pb-8 sm:pb-6 max-h-[90dvh] overflow-y-auto"
      >
        <div className="flex items-center justify-between mb-5">
          <h2 className="text-lg font-bold text-[var(--ink)]">
            {item ? "Edit Item" : "Add Item"}
          </h2>
          <button
            onClick={onClose}
            className="p-2 rounded-xl text-[var(--muted)] hover:bg-[var(--panel)] transition-colors"
            aria-label="Close"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
          {/* Name */}
          <div>
            <label htmlFor="item-name" className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
              Item Name <span aria-hidden="true" className="text-red-500">*</span>
            </label>
            <input
              ref={nameRef}
              id="item-name"
              type="text"
              value={form.name}
              onChange={(e) => {
                set("name", e.target.value);
                if (errors.name) setErrors({});
              }}
              placeholder="e.g. Milk, Eggs, Pasta…"
              className={`w-full px-4 py-2.5 rounded-xl border text-[var(--ink)] bg-[var(--paper)] placeholder:text-[var(--muted)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)] transition-colors ${
                errors.name ? "border-red-400 focus:ring-red-400" : "border-[var(--line)]"
              }`}
              aria-describedby={errors.name ? "name-error" : undefined}
              aria-required="true"
            />
            {errors.name && (
              <p id="name-error" className="text-xs text-red-500 mt-1" role="alert">
                {errors.name}
              </p>
            )}
          </div>

          {/* Category */}
          <div>
            <p className="text-sm font-semibold text-[var(--ink)] mb-1.5">Category</p>
            <div className="grid grid-cols-2 gap-2">
              {CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() => set("category", cat.value)}
                  className={`py-2.5 px-3 rounded-xl border text-sm font-medium transition-all ${
                    form.category === cat.value
                      ? "border-[var(--accent)] bg-[var(--accent)]/10 text-[var(--accent)]"
                      : "border-[var(--line)] text-[var(--ink)] hover:border-[var(--accent)]/50"
                  }`}
                  aria-pressed={form.category === cat.value}
                >
                  {cat.label}
                </button>
              ))}
            </div>
          </div>

          {/* Stock level */}
          <div>
            <p className="text-sm font-semibold text-[var(--ink)] mb-1.5">Stock Level</p>
            <div className="flex flex-col gap-2">
              {STOCK_LEVELS.map((s) => (
                <button
                  key={s.value}
                  type="button"
                  onClick={() => {
                    set("stock", s.value);
                    if (s.value === "low" || s.value === "out") set("needToBuy", true);
                    else if (s.value === "full") set("needToBuy", false);
                  }}
                  className={`flex items-center gap-3 px-4 py-3 rounded-xl border text-sm transition-all text-left ${
                    form.stock === s.value
                      ? "border-[var(--accent)] bg-[var(--accent)]/10"
                      : "border-[var(--line)] hover:border-[var(--accent)]/50"
                  }`}
                  aria-pressed={form.stock === s.value}
                >
                  <span className="text-base">{s.label.split(" ")[0]}</span>
                  <div>
                    <p className={`font-semibold ${form.stock === s.value ? "text-[var(--accent)]" : "text-[var(--ink)]"}`}>
                      {s.label.split(" ").slice(1).join(" ")}
                    </p>
                    <p className="text-xs text-[var(--muted)]">{s.desc}</p>
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Quantity */}
          <div>
            <label htmlFor="item-qty" className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
              Quantity <span className="text-[var(--muted)] font-normal">(optional)</span>
            </label>
            <input
              id="item-qty"
              type="text"
              value={form.quantity}
              onChange={(e) => set("quantity", e.target.value)}
              placeholder="e.g. 2 cartons, half a bag…"
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--line)] text-[var(--ink)] bg-[var(--paper)] placeholder:text-[var(--muted)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          {/* Note */}
          <div>
            <label htmlFor="item-note" className="block text-sm font-semibold text-[var(--ink)] mb-1.5">
              Note <span className="text-[var(--muted)] font-normal">(optional)</span>
            </label>
            <textarea
              id="item-note"
              value={form.note}
              onChange={(e) => set("note", e.target.value)}
              placeholder="Brand preference, where to buy, etc."
              rows={2}
              className="w-full px-4 py-2.5 rounded-xl border border-[var(--line)] text-[var(--ink)] bg-[var(--paper)] placeholder:text-[var(--muted)] text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent)] resize-none"
            />
          </div>

          {/* Add to shopping list toggle */}
          <label className="flex items-center gap-3 cursor-pointer">
            <div className="relative flex-shrink-0">
              <input
                type="checkbox"
                checked={form.needToBuy}
                onChange={(e) => set("needToBuy", e.target.checked)}
                className="sr-only peer"
                id="need-to-buy"
              />
              <div className="w-11 h-6 bg-[var(--line)] rounded-full peer-checked:bg-[var(--accent)] transition-colors" />
              <div className="absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform peer-checked:translate-x-5" />
            </div>
            <div>
              <p className="text-sm font-semibold text-[var(--ink)]">Add to shopping list</p>
              <p className="text-xs text-[var(--muted)]">Will appear in the Buy screen</p>
            </div>
          </label>

          {/* Buttons */}
          <div className="flex gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-3 rounded-xl border border-[var(--line)] text-[var(--ink)] font-semibold text-sm hover:bg-[var(--panel)] transition-colors"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 py-3 rounded-xl bg-[var(--accent)] text-white font-semibold text-sm hover:opacity-90 transition-opacity"
            >
              {item ? "Save Changes" : "Add Item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
