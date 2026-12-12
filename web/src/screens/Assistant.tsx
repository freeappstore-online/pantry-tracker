import { useEffect, useRef, useState, useCallback } from "react";
import { PageHeader, SignInPrompt, useToast } from "@freeappstore/sdk/ui";
import { useAuth } from "@freeappstore/sdk/hooks";
import { fas } from "../App";
import { activateLive } from "../fas-capabilities/live";
import type { PantryItem, Category, StockLevel } from "../types";

// ── Command schema ────────────────────────────────────────────────────────────

type AiCommand =
  | { action: "add_item";         name: string; category?: Category; stock?: StockLevel; quantity?: string; note?: string }
  | { action: "update_stock";     name: string; stock: StockLevel }
  | { action: "mark_need_to_buy"; name: string; value?: boolean }
  | { action: "mark_restocked";   name: string }
  | { action: "delete_item";      name: string };

function isCategory(v: unknown): v is Category {
  return v === "fridge" || v === "pantry" || v === "freezer" || v === "other";
}
function isStockLevel(v: unknown): v is StockLevel {
  return v === "full" || v === "low" || v === "out";
}

function validateCommand(raw: unknown): AiCommand {
  if (typeof raw !== "object" || raw === null) throw new Error("Payload must be an object");
  const p = raw as Record<string, unknown>;
  if (typeof p.action !== "string") throw new Error("Missing action");

  switch (p.action) {
    case "add_item": {
      if (typeof p.name !== "string" || !p.name.trim()) throw new Error("add_item requires name");
      return {
        action: "add_item",
        name: p.name.trim(),
        category: isCategory(p.category) ? p.category : "pantry",
        stock: isStockLevel(p.stock) ? p.stock : "full",
        quantity: typeof p.quantity === "string" ? p.quantity : "",
        note: typeof p.note === "string" ? p.note : "",
      };
    }
    case "update_stock": {
      if (typeof p.name !== "string" || !p.name.trim()) throw new Error("update_stock requires name");
      if (!isStockLevel(p.stock)) throw new Error("update_stock requires valid stock level");
      return { action: "update_stock", name: p.name.trim(), stock: p.stock };
    }
    case "mark_need_to_buy": {
      if (typeof p.name !== "string" || !p.name.trim()) throw new Error("mark_need_to_buy requires name");
      return { action: "mark_need_to_buy", name: p.name.trim(), value: p.value !== false };
    }
    case "mark_restocked": {
      if (typeof p.name !== "string" || !p.name.trim()) throw new Error("mark_restocked requires name");
      return { action: "mark_restocked", name: p.name.trim() };
    }
    case "delete_item": {
      if (typeof p.name !== "string" || !p.name.trim()) throw new Error("delete_item requires name");
      return { action: "delete_item", name: p.name.trim() };
    }
    default:
      throw new Error(`Unknown action: ${p.action}`);
  }
}

// ── Log entry ─────────────────────────────────────────────────────────────────

interface LogEntry {
  id: string;
  ts: number;
  kind: "success" | "error" | "info";
  text: string;
}

// ── Props ─────────────────────────────────────────────────────────────────────

interface Props {
  items: PantryItem[];
  onSave: (items: PantryItem[]) => { ok: boolean; reason?: string };
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function Assistant({ items, onSave }: Props) {
  const auth = useAuth(fas);
  const toast = useToast();

  const [active, setActive] = useState(false);
  const [connState, setConnState] = useState<string>("disconnected");
  const [log, setLog] = useState<LogEntry[]>([]);
  const abortRef = useRef<AbortController | null>(null);
  const closeRef = useRef<(() => void) | null>(null);

  // Stable ref so the receiver always sees the latest item list
  const itemsRef = useRef<PantryItem[]>(items);
  useEffect(() => { itemsRef.current = items; }, [items]);

  const addLog = useCallback((kind: LogEntry["kind"], text: string) => {
    setLog((prev) => [
      { id: `${Date.now()}-${Math.random()}`, ts: Date.now(), kind, text },
      ...prev.slice(0, 49),
    ]);
  }, []);

  // ── Apply a validated command ─────────────────────────────────────────────
  const applyCommand = useCallback((cmd: AiCommand): string => {
    const current = [...itemsRef.current];

    switch (cmd.action) {
      case "add_item": {
        const exists = current.find(
          (i) => i.name.toLowerCase() === cmd.name.toLowerCase()
        );
        if (exists) throw new Error(`Item "${cmd.name}" already exists`);
        const newItem: PantryItem = {
          id: `item-${Date.now()}-${Math.random().toString(36).slice(2)}`,
          name: cmd.name,
          category: cmd.category ?? "pantry",
          stock: cmd.stock ?? "full",
          quantity: cmd.quantity ?? "",
          note: cmd.note ?? "",
          needToBuy: false,
          updatedAt: Date.now(),
        };
        const result = onSave([...current, newItem]);
        if (!result.ok) throw new Error(result.reason ?? "Save failed");
        return `Added "${cmd.name}"`;
      }

      case "update_stock": {
        const idx = current.findIndex(
          (i) => i.name.toLowerCase() === cmd.name.toLowerCase()
        );
        if (idx === -1) throw new Error(`Item "${cmd.name}" not found`);
        const updated = current.map((i, n) =>
          n === idx ? { ...i, stock: cmd.stock, updatedAt: Date.now() } : i
        );
        const result = onSave(updated);
        if (!result.ok) throw new Error(result.reason ?? "Save failed");
        return `Updated "${cmd.name}" stock to ${cmd.stock}`;
      }

      case "mark_need_to_buy": {
        const idx = current.findIndex(
          (i) => i.name.toLowerCase() === cmd.name.toLowerCase()
        );
        if (idx === -1) throw new Error(`Item "${cmd.name}" not found`);
        const val = cmd.value !== false;
        const updated = current.map((i, n) =>
          n === idx ? { ...i, needToBuy: val, updatedAt: Date.now() } : i
        );
        const result = onSave(updated);
        if (!result.ok) throw new Error(result.reason ?? "Save failed");
        return `"${cmd.name}" ${val ? "added to" : "removed from"} shopping list`;
      }

      case "mark_restocked": {
        const idx = current.findIndex(
          (i) => i.name.toLowerCase() === cmd.name.toLowerCase()
        );
        if (idx === -1) throw new Error(`Item "${cmd.name}" not found`);
        const updated = current.map((i, n) =>
          n === idx
            ? { ...i, stock: "full" as const, needToBuy: false, updatedAt: Date.now() }
            : i
        );
        const result = onSave(updated);
        if (!result.ok) throw new Error(result.reason ?? "Save failed");
        return `"${cmd.name}" marked as restocked`;
      }

      case "delete_item": {
        const idx = current.findIndex(
          (i) => i.name.toLowerCase() === cmd.name.toLowerCase()
        );
        if (idx === -1) throw new Error(`Item "${cmd.name}" not found`);
        const updated = current.filter((_, n) => n !== idx);
        const result = onSave(updated);
        if (!result.ok) throw new Error(result.reason ?? "Save failed");
        return `Deleted "${cmd.name}"`;
      }
    }
  }, [onSave]);

  // ── Start live session ────────────────────────────────────────────────────
  const handleConnect = useCallback(async () => {
    if (active) return;
    setActive(true);
    setConnState("connecting");
    addLog("info", "Starting AI assistant session…");

    const ac = new AbortController();
    abortRef.current = ac;

    try {
      const { close } = await activateLive(
        fas,
        "pantry-ai-assistant",
        {
          onState: (state) => {
            setConnState(state);
            if (state === "open")
              addLog("info", "Session open — AI assistant can now send commands");
            if (state === "closed")
              addLog("info", "Session closed");
          },
          onError: (err) => {
            addLog("error", `Connection error: ${err.message ?? String(err)}`);
          },
          receive: async (payload: unknown) => {
            let cmd: AiCommand;
            try {
              cmd = validateCommand(payload);
            } catch (e) {
              const msg = e instanceof Error ? e.message : String(e);
              addLog("error", `Invalid command: ${msg}`);
              throw e; // re-throw → SDK sends NACK
            }
            try {
              const summary = applyCommand(cmd);
              addLog("success", `✓ ${summary}`);
              toast.show(summary, { variant: "success" });
            } catch (e) {
              const msg = e instanceof Error ? e.message : String(e);
              addLog("error", `Command failed: ${msg}`);
              throw e; // re-throw → SDK sends NACK
            }
          },
        },
        { signal: ac.signal }
      );
      closeRef.current = close;
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      addLog("error", `Could not start session: ${msg}`);
      setActive(false);
      setConnState("disconnected");
    }
  }, [active, addLog, applyCommand, toast]);

  // ── Stop live session ─────────────────────────────────────────────────────
  const handleDisconnect = useCallback(() => {
    abortRef.current?.abort();
    closeRef.current?.();
    abortRef.current = null;
    closeRef.current = null;
    setActive(false);
    setConnState("disconnected");
    addLog("info", "Session stopped");
  }, [addLog]);

  // Clean up on unmount
  useEffect(() => () => {
    abortRef.current?.abort();
    closeRef.current?.();
  }, []);

  // ── Render ────────────────────────────────────────────────────────────────

  if (!auth.user) {
    return (
      <div className="p-4 max-w-lg mx-auto">
        <PageHeader title="AI Assistant" />
        <SignInPrompt app={fas} action="use the AI assistant" />
      </div>
    );
  }

  const isOpen = connState === "open";
  const isConnecting = connState === "connecting";

  const stateDot = isOpen
    ? "bg-green-500"
    : isConnecting
    ? "bg-amber-400 animate-pulse"
    : "bg-[var(--muted)]";

  const stateLabel = isOpen
    ? "Connected"
    : isConnecting
    ? "Connecting…"
    : "Disconnected";

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-6">
      <PageHeader title="AI Assistant" />

      {/* Session card */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <span className={`w-2.5 h-2.5 rounded-full ${stateDot}`} aria-hidden="true" />
            <span className="font-semibold text-[var(--ink)]">{stateLabel}</span>
          </div>
          {active ? (
            <button
              onClick={handleDisconnect}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/60 transition-colors"
            >
              Stop session
            </button>
          ) : (
            <button
              onClick={handleConnect}
              className="px-4 py-2 rounded-xl text-sm font-semibold bg-[var(--accent)] text-white hover:opacity-90 transition-opacity"
            >
              Start session
            </button>
          )}
        </div>

        <p className="text-sm text-[var(--muted)] leading-relaxed">
          When a session is active your AI assistant can send commands to this app on your
          behalf. Both this app and your assistant must be signed into the same account at
          the same time. No data is stored on any server — the channel is a live relay only.
        </p>

        {/* Topic for the assistant to reference */}
        <div className="rounded-xl bg-[var(--panel)] p-3 space-y-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">
            Session topic
          </p>
          <code className="text-sm font-mono text-[var(--ink)] break-all select-all">
            pantry-ai-assistant
          </code>
          <p className="text-xs text-[var(--muted)]">
            Tell your assistant to connect to this topic in the{" "}
            <strong>pantry-tracker</strong> app.
          </p>
        </div>
      </div>

      {/* Supported commands */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 space-y-3">
        <h2 className="font-semibold text-[var(--ink)]">Supported commands</h2>
        <p className="text-sm text-[var(--muted)]">
          Your assistant sends JSON over the live session with an <code className="font-mono text-xs">action</code> field:
        </p>
        <div className="space-y-2">
          {[
            { action: "add_item",         desc: "Add a new item (name, category, stock, quantity, note)" },
            { action: "update_stock",     desc: "Change an item's stock level (full / low / out)" },
            { action: "mark_need_to_buy", desc: "Add or remove an item from the shopping list" },
            { action: "mark_restocked",   desc: "Mark an item as full and clear from shopping list" },
            { action: "delete_item",      desc: "Remove an item by name" },
          ].map(({ action, desc }) => (
            <div key={action} className="flex gap-3 items-start">
              <code className="shrink-0 text-xs font-mono bg-[var(--panel)] text-[var(--accent)] rounded-lg px-2 py-1 mt-0.5">
                {action}
              </code>
              <span className="text-sm text-[var(--muted)]">{desc}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Activity log */}
      <div className="rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-5 space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="font-semibold text-[var(--ink)]">Activity log</h2>
          {log.length > 0 && (
            <button
              onClick={() => setLog([])}
              className="text-xs text-[var(--muted)] hover:text-[var(--ink)] transition-colors"
            >
              Clear
            </button>
          )}
        </div>

        {log.length === 0 ? (
          <p className="text-sm text-[var(--muted)] italic">
            No activity yet. Start a session and have your assistant send a command.
          </p>
        ) : (
          <ul
            className="space-y-1.5 max-h-72 overflow-y-auto"
            aria-label="Command log"
            aria-live="polite"
          >
            {log.map((entry) => (
              <li
                key={entry.id}
                className={`flex gap-2 items-start text-sm rounded-lg px-3 py-2 ${
                  entry.kind === "success"
                    ? "bg-green-50 text-green-800 dark:bg-green-900/20 dark:text-green-300"
                    : entry.kind === "error"
                    ? "bg-red-50 text-red-800 dark:bg-red-900/20 dark:text-red-300"
                    : "bg-[var(--panel)] text-[var(--muted)]"
                }`}
              >
                <span className="shrink-0 text-xs font-mono pt-0.5 opacity-60">
                  {new Date(entry.ts).toLocaleTimeString()}
                </span>
                <span>{entry.text}</span>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
