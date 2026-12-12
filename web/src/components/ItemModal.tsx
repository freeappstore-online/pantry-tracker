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
  { value: "fridge",  label: "🧊 Fridge" },
  { value: "freezer", label: "❄️ Freezer" },
  { value: "pantry",  label: "🥫 Pantry" },
  { value: "other",   label: "📦 Other" },
];

const STOCK_LEVELS: { value: StockLevel; label: string; desc: string }[] = [
  { value: "full", label: "✅ Full",    desc: "Plenty in stock" },
  { value: "low",  label: "⚠️ Low",    desc: "Running low, buy soon" },
  { value: "out",  label: "🚨 Out",    desc: "Completely out of stock" },
];

export function ItemModal({ item, onSave, onClose }: Props) {
  const [form, setForm]     = useState<PantryItem>(() => (item ? { ...item } : newItem()));
  const [errors, setErrors] = useState<{ name?: string }>({});
  const nameRef   = useRef<HTMLInputElement>(null);
  const dialogRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setForm(item ? { ...item } : newItem());
    setErrors({});
  }, [item]);

  useEffect(() => {
    const t = setTimeout(() => nameRef.current?.focus(), 50);
    return () => clearTimeout(t);
  }, []);

  // Focus trap
  useEffect(() => {
    const el = dialogRef.current;
    if (!el) return;
    const trap = (e: KeyboardEvent) => {
      if (e.key === "Escape") { onClose(); return; }
      if (e.key !== "Tab") return;
      const focusable = el.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      );
      const first = focusable[0];
      const last  = focusable[focusable.length - 1];
      if (e.shiftKey ? document.activeElement === first : document.activeElement === last) {
        e.preventDefault();
        (e.shiftKey ? last : first).focus();
      }
    };
    el.addEventListener("keydown", trap);
    return () => el.removeEventListener("keydown", trap);
  }, [onClose]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const errs: { name?: string } = {};
    if (!form.name.trim()) errs.name = "Name is required";
    if (Object.keys(errs).length) { setErrors(errs); return; }
    onSave({ ...form, name: form.name.trim(), updatedAt: Date.now() });
  };

  const set = <K extends keyof PantryItem>(key: K, val: PantryItem[K]) =>
    setForm((f) => ({ ...f, [key]: val }));

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={item ? "Edit item" : "Add item"}
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/50"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Sheet — full width on mobile, card on sm+ */}
      <div
        ref={dialogRef}
        className="relative z-10 w-full sm:max-w-md bg-[var(--paper)] rounded-t-3xl sm:rounded-2xl shadow-xl flex flex-col max-h-[92dvh] overflow-hidden"
      >
        {/* Drag handle (mobile) */}
        <div className="flex justify-center pt-3 pb-1 sm:hidden" aria-hidden="true">
          <div className="w-10 h-1 rounded-full bg-[var(--line)]" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-[var(--line)] shrink-0">
          <h2 className="font-semibold text-lg text-[var(--ink)]">
            {item ? "Edit item" : "Add item"}
          </h2>
          <button
            onClick={onClose}
            className="w-9 h-9 flex items-center justify-center rounded-xl text-[var(--muted)] hover:bg-[var(--panel)] transition-colors"
            aria-label="Close"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Form — scrollable */}
        <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto">
          <div className="px-5 py-4 space-y-5">
            {/* Name */}
            <div className="space-y-1.5">
              <label htmlFor="item-name" className="block text-sm font-semibold text-[var(--ink)]">
                Name <span className="text-red-500" aria-hidden="true">*</span>
              </label>
              <input
                ref={nameRef}
                id="item-name"
                type="text"
                value={form.name}
                onChange={(e) => set("name", e.target.value)}
                className={`w-full rounded-xl border px-3 py-2.5 text-sm text-[var(--ink)] bg-[var(--paper)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] ${
                  errors.name ? "border-red-400" : "border-[var(--line)]"
                }`}
                placeholder="e.g. Oat milk"
                autoComplete="off"
                aria-required="true"
                aria-describedby={errors.name ? "name-error" : undefined}
              />
              {errors.name && (
                <p id="name-error" className="text-xs text-red-500" role="alert">{errors.name}</p>
              )}
            </div>

            {/* Category */}
            <div className="space-y-1.5">
              <span className="block text-sm font-semibold text-[var(--ink)]">Category</span>
              <div className="grid grid-cols-2 gap-2">
                {CATEGORIES.map((c) => (
                  <button
                    key={c.value}
                    type="button"
                    onClick={() => set("category", c.value)}
                    className={`px-3 py-2.5 rounded-xl text-sm font-medium text-left transition-colors min-h-[44px] ${
                      form.category === c.value
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)]"
                    }`}
                    aria-pressed={form.category === c.value}
                  >
                    {c.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Stock level */}
            <div className="space-y-1.5">
              <span className="block text-sm font-semibold text-[var(--ink)]">Stock level</span>
              <div className="space-y-2">
                {STOCK_LEVELS.map((s) => (
                  <button
                    key={s.value}
                    type="button"
                    onClick={() => set("stock", s.value)}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm transition-colors min-h-[44px] ${
                      form.stock === s.value
                        ? "bg-[var(--accent)] text-white"
                        : "bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)]"
                    }`}
                    aria-pressed={form.stock === s.value}
                  >
                    <span className="font-medium">{s.label}</span>
                    <span className={`text-xs ml-auto ${form.stock === s.value ? "text-white/80" : "text-[var(--muted)]"}`}>
                      {s.desc}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Quantity */}
            <div className="space-y-1.5">
              <label htmlFor="item-quantity" className="block text-sm font-semibold text-[var(--ink)]">
                Quantity <span className="text-[var(--muted)] font-normal">(optional)</span>
              </label>
              <input
                id="item-quantity"
                type="text"
                value={form.quantity}
                onChange={(e) => set("quantity", e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 text-sm text-[var(--ink)] bg-[var(--paper)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
                placeholder="e.g. 2 cartons, half a bag"
                autoComplete="off"
              />
            </div>

            {/* Note */}
            <div className="space-y-1.5">
              <label htmlFor="item-note" className="block text-sm font-semibold text-[var(--ink)]">
                Note <span className="text-[var(--muted)] font-normal">(optional)</span>
              </label>
              <textarea
                id="item-note"
                value={form.note}
                onChange={(e) => set("note", e.target.value)}
                className="w-full rounded-xl border border-[var(--line)] px-3 py-2.5 text-sm text-[var(--ink)] bg-[var(--paper)] placeholder:text-[var(--muted)] focus:outline-none focus:ring-2 focus:ring-[var(--accent)] resize-none"
                placeholder="e.g. Brand preference, expiry note…"
                rows={3}
              />
            </div>

            {/* Shopping list toggle */}
            <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
              <input
                type="checkbox"
                checked={form.needToBuy}
                onChange={(e) => set("needToBuy", e.target.checked)}
                className="w-5 h-5 rounded accent-[var(--accent)]"
              />
              <span className="text-sm font-medium text-[var(--ink)]">Add to shopping list</span>
            </label>
          </div>

          {/* Footer */}
          <div className="px-5 py-4 border-t border-[var(--line)] flex gap-3 shrink-0 bg-[var(--paper)]">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 rounded-xl text-sm font-semibold bg-[var(--panel)] text-[var(--ink)] hover:bg-[var(--line)] transition-colors min-h-[48px]"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="flex-1 px-4 py-3 rounded-xl text-sm font-semibold bg-[var(--accent)] text-white hover:opacity-90 transition-opacity min-h-[48px]"
            >
              {item ? "Save changes" : "Add item"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
