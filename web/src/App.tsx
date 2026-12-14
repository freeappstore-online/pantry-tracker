import { useEffect, useState, useCallback } from "react";
import { initApp } from "@freeappstore/sdk";
import { type NavItem, Shell } from "@freeappstore/sdk/ui";
import { loadItems, saveItems, STORAGE_KEY } from "./storage";
import { useRemoteAi } from "./useRemoteAi";
import type { PantryItem } from "./types";
import Overview from "./screens/Overview";
import Pantry from "./screens/Pantry";
import ShoppingList from "./screens/ShoppingList";
import Assistant from "./screens/Assistant";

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
  {
    label: "Assistant",
    href: "/assistant",
    title: "AI Assistant — Pantry Tracker",
    icon: <Icon d="M9.75 3.104v5.714a2.25 2.25 0 01-.659 1.591L5 14.5M9.75 3.104c-.251.023-.501.05-.75.082m.75-.082a24.301 24.301 0 014.5 0m0 0v5.714c0 .597.237 1.17.659 1.591L19.8 15M14.25 3.104c.251.023.501.05.75.082M19.8 15l-1.57.393A9.065 9.065 0 0112 15a9.065 9.065 0 00-6.23-.607L5 14.5m14.8.5-1.155 6.345a2.25 2.25 0 01-2.219 1.905H7.574a2.25 2.25 0 01-2.219-1.905L4.2 15m15.6 0H4.2" />,
  },
];

const ABOUT = `Pantry Tracker helps you keep on top of what's in your fridge, freezer and pantry. Track stock levels, build a shopping list automatically from low or out-of-stock items, and let your AI assistant update your pantry on your behalf via a live session.`;

type Screen = "overview" | "pantry" | "buy" | "assistant";

function pathToScreen(path: string): Screen {
  if (path === "/pantry") return "pantry";
  if (path === "/buy") return "buy";
  if (path === "/assistant") return "assistant";
  return "overview";
}

export default function App() {
  const [items, setItems] = useState<PantryItem[]>(loadItems);
  const [screen, setScreen] = useState<Screen>(() =>
    pathToScreen(window.location.pathname)
  );

  // Another tab saved (key is null when storage was cleared): saving this tab's old copy would undo it
  useEffect(() => {
    const reload = (e: StorageEvent) => {
      if (e.key === STORAGE_KEY || e.key === null) setItems(loadItems());
    };
    window.addEventListener("storage", reload);
    return () => window.removeEventListener("storage", reload);
  }, []);

  const navigate = useCallback((href: string) => {
    setScreen(pathToScreen(href));
  }, []);

  const handleSave = useCallback(
    (updated: PantryItem[]): { ok: boolean; reason?: string } => {
      const result = saveItems(updated);
      if (result.ok) setItems(updated);
      return result;
    },
    []
  );

  // Lives here, not in the Assistant screen, so the session survives moving between tabs
  const remoteAi = useRemoteAi(fas, handleSave);

  const SCREENS: Record<Screen, React.ReactNode> = {
    overview: <Overview items={items} />,
    pantry: <Pantry items={items} onSave={handleSave} />,
    buy: <ShoppingList items={items} onSave={handleSave} />,
    assistant: <Assistant ai={remoteAi} />,
  };

  return (
    <Shell
      app={fas}
      appName="Pantry Tracker"
      nav={NAV}
      onNavigate={navigate}
      about={ABOUT}
      signIn
    >
      {SCREENS[screen]}
    </Shell>
  );
}
