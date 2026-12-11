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

export default function Overview({ items }: Props) {
  const safeItems = items ?? [];

  const stats = useMemo(() => {
    const total      = safeItems.length;
    const full       = safeItems.filter((i) => i.stock === "full").length;
    const low        = safeItems.filter((i) => i.stock === "low").length;
    const out        = safeItems.filter((i) => i.stock === "out").length;
    const needToBuy  = safeItems.filter((i) => i.needToBuy || i.stock === "out" || i.stock === "low").length;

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

  const healthPct = stats.total > 0 ? Math.round((stats.full / stats.total) * 100) : 0;

  return (
    <div className="screen-content">
      <PageHeader title="Overview" />

      <div className="px-4 pb-6 flex flex-col gap-5">

        {/* Empty state */}
        {stats.total === 0 && (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <span className="text-6xl mb-4">🏠</span>
            <p className="text-[var(--ink)] font-semibold text-lg mb-1">Nothing tracked yet</p>
            <p className="text-[var(--muted)] text-sm">
              Head to <strong>Pantry</strong> to add your first item and stats will show here.
            </p>
          </div>
        )}

        {/* Health meter */}
        {stats.total > 0 && (
          <div className="p-5 rounded-2xl bg-[var(--panel)] border border-[var(--line)]">
            <div className="flex items-center justify-between mb-3">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-[var(--muted)]">
                  Pantry Health
                </p>
                <p className="text-3xl font-bold text-[var(--ink)] mt-0.5">{healthPct}%</p>
              </div>
              <span className="text-4xl">
                {healthPct >= 75 ? "😊" : healthPct >= 40 ? "😐" : "😟"}
              </span>
            </div>
            <div className="w-full h-3 rounded-full bg-[var(--line)] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-700 ${
                  healthPct >= 75
                    ? "bg-green-500"
                    : healthPct >= 40
                    ? "bg-amber-500"
                    : "bg-red-500"
                }`}
                style={{ width: `${healthPct}%` }}
              />
            </div>
            <p className="text-xs text-[var(--muted)] mt-2">
              {stats.full} fully stocked · {stats.low} low · {stats.out} out of stock
            </p>
          </div>
        )}

        {/* Quick stats */}
        {stats.total > 0 && (
          <div className="grid grid-cols-2 gap-3">
            <StatCard emoji="📦" label="Total Items"    value={stats.total} />
            <StatCard
              emoji="🛒"
              label="Need to Buy"
              value={stats.needToBuy}
              valueColor={stats.needToBuy > 0 ? "text-amber-600 dark:text-amber-400" : undefined}
              cardColor={stats.needToBuy > 0 ? "bg-amber-50 border-amber-200 dark:bg-amber-900/20 dark:border-amber-800" : undefined}
            />
            <StatCard
              emoji="✅"
              label="Fully Stocked"
              value={stats.full}
              valueColor="text-green-600 dark:text-green-400"
              cardColor="bg-green-50 border-green-200 dark:bg-green-900/20 dark:border-green-800"
            />
            <StatCard
              emoji="🚨"
              label="Out of Stock"
              value={stats.out}
              valueColor={stats.out > 0 ? "text-red-600 dark:text-red-400" : undefined}
              cardColor={stats.out > 0 ? "bg-red-50 border-red-200 dark:bg-red-900/20 dark:border-red-800" : undefined}
            />
          </div>
        )}

        {/* By category */}
        {Object.keys(stats.byCategory).length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--muted)] mb-3">
              By Category
            </p>
            <div className="flex flex-col gap-2">
              {(
                Object.entries(stats.byCategory) as [
                  Category,
                  { total: number; low: number; out: number }
                ][]
              ).map(([cat, data]) => {
                const meta = CATEGORY_META[cat];
                const okCount = data.total - data.low - data.out;
                const pct = Math.round((okCount / data.total) * 100);
                return (
                  <div
                    key={cat}
                    className="flex items-center gap-3 p-3 rounded-xl bg-[var(--paper)] border border-[var(--line)]"
                  >
                    <span className="text-2xl">{meta?.emoji ?? "📦"}</span>
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center justify-between mb-1">
                        <p className="text-sm font-semibold text-[var(--ink)]">
                          {meta?.label ?? cat}
                        </p>
                        <p className="text-xs text-[var(--muted)]">{data.total} items</p>
                      </div>
                      <div className="w-full h-2 rounded-full bg-[var(--line)] overflow-hidden">
                        <div
                          className={`h-full rounded-full ${
                            pct >= 75
                              ? "bg-green-500"
                              : pct >= 40
                              ? "bg-amber-500"
                              : "bg-red-500"
                          }`}
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      {(data.low > 0 || data.out > 0) && (
                        <p className="text-xs text-[var(--muted)] mt-1">
                          {data.low > 0 && `${data.low} low`}
                          {data.low > 0 && data.out > 0 && " · "}
                          {data.out > 0 && `${data.out} out`}
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Recently updated */}
        {stats.recentlyUpdated.length > 0 && (
          <div>
            <p className="text-xs font-bold uppercase tracking-widest text-[var(--muted)] mb-3">
              Recently Updated
            </p>
            <div className="flex flex-col gap-2">
              {stats.recentlyUpdated.map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 px-3 py-2.5 rounded-xl bg-[var(--paper)] border border-[var(--line)]"
                >
                  <span className="text-lg">{CATEGORY_META[item.category]?.emoji ?? "📦"}</span>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-[var(--ink)] truncate">{item.name}</p>
                    <p className="text-xs text-[var(--muted)]">
                      {new Date(item.updatedAt).toLocaleDateString(undefined, {
                        month: "short",
                        day: "numeric",
                        hour: "2-digit",
                        minute: "2-digit",
                      })}
                    </p>
                  </div>
                  <StockBadge stock={item.stock} />
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({
  emoji,
  label,
  value,
  cardColor,
  valueColor,
}: {
  emoji: string;
  label: string;
  value: number;
  cardColor?: string;
  valueColor?: string;
}) {
  return (
    <div
      className={`p-4 rounded-2xl border border-[var(--line)] ${
        cardColor ?? "bg-[var(--panel)]"
      }`}
    >
      <p className="text-2xl mb-1">{emoji}</p>
      <p className={`text-2xl font-bold ${valueColor ?? "text-[var(--ink)]"}`}>{value}</p>
      <p className="text-xs text-[var(--muted)] mt-0.5">{label}</p>
    </div>
  );
}

function StockBadge({ stock }: { stock: string }) {
  const styles: Record<string, string> = {
    full: "bg-green-100 text-green-700 dark:bg-green-900/40 dark:text-green-300",
    low:  "bg-amber-100 text-amber-700 dark:bg-amber-900/40 dark:text-amber-300",
    out:  "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300",
  };
  return (
    <span
      className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase flex-shrink-0 ${
        styles[stock] ?? "bg-[var(--panel)] text-[var(--muted)]"
      }`}
    >
      {stock}
    </span>
  );
}
