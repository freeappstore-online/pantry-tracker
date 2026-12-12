import { useMemo } from "react";
import { PageHeader } from "@freeappstore/sdk/ui";
import type { PantryItem, Category } from "../types";

interface Props {
  items: PantryItem[];
}

const CATEGORY_META: Record<Category, { label: string; emoji: string }> = {
  fridge:  { label: "Fridge",  emoji: "🧊" },
  freezer: { label: "Freezer", emoji: "❄️" },
  pantry:  { label: "Pantry",  emoji: "🥫" },
  other:   { label: "Other",   emoji: "📦" },
};

function StatCard({ label, value, sub }: { label: string; value: number | string; sub?: string }) {
  return (
    <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 flex flex-col gap-1 min-w-0">
      <span className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)] truncate">{label}</span>
      <span className="text-3xl font-bold text-[var(--ink)] leading-none">{value}</span>
      {sub && <span className="text-xs text-[var(--muted)] truncate">{sub}</span>}
    </div>
  );
}

export default function Overview({ items }: Props) {
  const safeItems = items ?? [];

  const stats = useMemo(() => {
    const total     = safeItems.length;
    const full      = safeItems.filter((i) => i.stock === "full").length;
    const low       = safeItems.filter((i) => i.stock === "low").length;
    const out       = safeItems.filter((i) => i.stock === "out").length;
    const needToBuy = safeItems.filter((i) => i.needToBuy || i.stock === "out" || i.stock === "low").length;

    const byCategory: Record<string, { total: number; low: number; out: number }> = {};
    for (const item of safeItems) {
      if (!byCategory[item.category]) byCategory[item.category] = { total: 0, low: 0, out: 0 };
      byCategory[item.category].total++;
      if (item.stock === "low") byCategory[item.category].low++;
      if (item.stock === "out") byCategory[item.category].out++;
    }

    const recentlyUpdated = [...safeItems]
      .sort((a, b) => b.updatedAt - a.updatedAt)
      .slice(0, 5);

    return { total, full, low, out, needToBuy, byCategory, recentlyUpdated };
  }, [safeItems]);

  return (
    <div className="p-4 max-w-3xl mx-auto space-y-6 pb-8">
      {/* visually hidden — keeps focus management for a11y */}
      <div className="sr-only">
        <PageHeader title="Overview" />
      </div>

      {/* Empty state */}
      {stats.total === 0 && (
        <div className="rounded-2xl border border-dashed border-[var(--line)] bg-[var(--paper)] p-8 text-center space-y-2">
          <p className="text-4xl">🥫</p>
          <p className="font-semibold text-[var(--ink)]">Your pantry is empty</p>
          <p className="text-sm text-[var(--muted)]">Head to the Pantry tab to add your first item.</p>
        </div>
      )}

      {stats.total > 0 && (
        <>
          {/* Summary stats — 2 cols on mobile, 4 on md+ */}
          <section aria-label="Summary">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <StatCard label="Total items" value={stats.total} />
              <StatCard label="Well stocked" value={stats.full} sub="full" />
              <StatCard label="Running low" value={stats.low} sub="buy soon" />
              <StatCard label="Out of stock" value={stats.out} sub="need now" />
            </div>
          </section>

          {/* Shopping list alert */}
          {stats.needToBuy > 0 && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-900/20 border border-amber-200 dark:border-amber-800 p-4 flex flex-wrap items-center gap-3">
              <span className="text-2xl" aria-hidden="true">🛒</span>
              <div className="min-w-0">
                <p className="font-semibold text-amber-800 dark:text-amber-200">
                  {stats.needToBuy} item{stats.needToBuy !== 1 ? "s" : ""} to buy
                </p>
                <p className="text-sm text-amber-700 dark:text-amber-300">Check the Buy tab for your shopping list.</p>
              </div>
            </div>
          )}

          {/* By category */}
          {Object.keys(stats.byCategory).length > 0 && (
            <section aria-label="By category">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)] mb-3">By category</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {(Object.entries(stats.byCategory) as [Category, { total: number; low: number; out: number }][]).map(
                  ([cat, data]) => {
                    const meta = CATEGORY_META[cat];
                    const pct = Math.round((data.total - data.low - data.out) / data.total * 100);
                    return (
                      <div
                        key={cat}
                        className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 space-y-3"
                      >
                        <div className="flex items-center justify-between gap-2 min-w-0">
                          <div className="flex items-center gap-2 min-w-0">
                            <span className="text-xl shrink-0" aria-hidden="true">{meta.emoji}</span>
                            <span className="font-semibold text-[var(--ink)] truncate">{meta.label}</span>
                          </div>
                          <span className="text-sm text-[var(--muted)] shrink-0">{data.total} item{data.total !== 1 ? "s" : ""}</span>
                        </div>
                        {/* progress bar */}
                        <div className="h-2 rounded-full bg-[var(--panel)] overflow-hidden">
                          <div
                            className="h-full rounded-full bg-green-500 transition-all"
                            style={{ width: `${pct}%` }}
                            role="presentation"
                          />
                        </div>
                        <div className="flex gap-3 text-xs text-[var(--muted)] flex-wrap">
                          {data.low > 0 && (
                            <span className="text-amber-600 dark:text-amber-400">⚠️ {data.low} low</span>
                          )}
                          {data.out > 0 && (
                            <span className="text-red-600 dark:text-red-400">🚨 {data.out} out</span>
                          )}
                          {data.low === 0 && data.out === 0 && (
                            <span className="text-green-600 dark:text-green-400">✅ All stocked</span>
                          )}
                        </div>
                      </div>
                    );
                  }
                )}
              </div>
            </section>
          )}

          {/* Recently updated */}
          {stats.recentlyUpdated.length > 0 && (
            <section aria-label="Recently updated">
              <h2 className="text-sm font-semibold uppercase tracking-wide text-[var(--muted)] mb-3">Recently updated</h2>
              <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] divide-y divide-[var(--line)]">
                {stats.recentlyUpdated.map((item) => {
                  const meta = CATEGORY_META[item.category as Category] ?? { emoji: "📦" };
                  return (
                    <div key={item.id} className="flex items-center gap-3 px-4 py-3 min-w-0">
                      <span className="text-lg shrink-0" aria-hidden="true">{meta.emoji}</span>
                      <span className="flex-1 font-medium text-[var(--ink)] truncate">{item.name}</span>
                      <span
                        className={`shrink-0 text-xs font-semibold px-2 py-0.5 rounded-full ${
                          item.stock === "full"
                            ? "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300"
                            : item.stock === "low"
                            ? "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300"
                            : "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300"
                        }`}
                      >
                        {item.stock}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}
    </div>
  );
}
