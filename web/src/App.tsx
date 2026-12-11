import { useEffect, useState, useCallback } from "react";
import { initApp } from "@freeappstore/sdk";
import { type NavItem, Shell } from "@freeappstore/sdk/ui";
import { loadItems, saveItems } from "./storage";
import type { PantryItem } from "./types";
import Overview from "./screens/Overview";
import Pantry from "./screens/Pantry";
import ShoppingList from "./screens/ShoppingList";

// "pantry-tracker" is replaced by the CLI scaffold or deployment flow with this app's id.
export const fas = initApp({ appId: "pantry-tracker" });

function Icon({ d }: { d: string }) {
  return (
    <svg
      width="20"
      height="20"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const NAV: NavItem[] = [
  {
    label: "Overview",
    href: "/",
    title: "Pantry Tracker",
    icon: <Icon d="M3 10.5 12 3l9 7.5V21h-6v-6H9v6H3z" />,
  },
  {
    label: "Pantry",
    href: "/pantry",
    title: "Pantry & Fridge — Pantry Tracker",
    icon: <Icon d="M4 7h16M4 7a2 2 0 01-2-2V5a2 2 0 012-2h16a2 2 0 012 2v0a2 2 0 01-2 2M4 7l1 12a2 2 0 002 2h10a2 2 0 002-2l1-12M9 11v4M15 11v4" />,
  },
  {
    label: "Buy",
    href: "/buy",
    title: "Shopping List — Pantry Tracker",
    icon: <Icon d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z" />,
  },
];

const ABOUT =
  "Pantry Tracker helps you keep tabs on what's in your fridge, freezer and pantry. Mark items as full, low or out of stock, and they'll automatically appear on your shopping list. All data is saved locally on your device — nothing is sent to any server.";

export default function App() {
  const [path, setPath] = useState(() => window.location.pathname);
  const [items, setItems] = useState<PantryItem[]>(() => {
    try {
      return loadItems();
    } catch {
      return [];
    }
  });

  useEffect(() => {
    const onPop = () => setPath(window.location.pathname);
    window.addEventListener("popstate", onPop);
    return () => window.removeEventListener("popstate", onPop);
  }, []);

  const navigate = useCallback((href: string) => {
    window.history.pushState({}, "", href);
    setPath(href);
  }, []);

  const handleSaveItems = useCallback(
    (updated: PantryItem[]): { ok: boolean; reason?: string } => {
      const result = saveItems(updated);
      if (result.ok) {
        setItems(updated);
      }
      return result;
    },
    []
  );

  // Count items needing to buy for the nav badge
  const buyCount = items.filter(
    (i) => i.needToBuy || i.stock === "out" || i.stock === "low"
  ).length;

  const navWithBadge: NavItem[] = NAV.map((n) =>
    n.href === "/buy" && buyCount > 0 ? { ...n, label: `Buy (${buyCount})` } : n
  );

  const screen = (() => {
    if (path === "/pantry") return <Pantry items={items} onSave={handleSaveItems} />;
    if (path === "/buy") return <ShoppingList items={items} onSave={handleSaveItems} />;
    return <Overview items={items} />;
  })();

  return (
    <Shell
      app={fas}
      appName="Pantry Tracker"
      nav={navWithBadge}
      onNavigate={navigate}
      about={ABOUT}
    >
      {screen}
    </Shell>
  );
}
