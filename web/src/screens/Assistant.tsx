import { PageHeader, SignInPrompt } from "@freeappstore/sdk/ui";
import { useAuth } from "@freeappstore/sdk/hooks";
import { fas } from "../App";
import type { RemoteAi } from "../useRemoteAi";

const MCP_URL = "https://mcp.freeappstore.online/mcp";
const GUIDE_URL = "https://freeappstore.online/connect-ai";

const ERRORS: Record<string, string> = {
  idle_expired: "Stopped after two minutes without assistant activity. Connect again when you are ready.",
  session_expired: "The session reached its time limit. Connect again to continue.",
  session_revoked: "Access was stopped from the FreeAppStore console.",
  global_daily_activation_limit: "The shared daily allowance for remote AI is used up. It resets at 00:00 UTC.",
  daily_activation_limit: "Your account's daily allowance for remote AI is used up. It resets at 00:00 UTC.",
  quota_exhausted: "Too many connections for now. Try again later.",
  session_limit_stop_another_session: "Too many apps are connected. Stop one on another device or tab.",
  signed_out: "Your sign-in has expired. Sign in again to connect.",
  page_hidden: "Stopped when the page was closed.",
  page_frozen: "Waiting for this app to return.",
  credential_changed: "Refreshing this account's connection.",
  account_changed: "The account changed. Connect again for this account.",
  offline: "Waiting for a network connection.",
  reconnect_exhausted: "Automatic reconnect paused. Try again when the connection is stable.",
  availability_retry_exhausted: "Automatic reconnect paused. Try again when the connection is stable.",
};

const CARD = "rounded-2xl border border-[var(--line)] bg-[var(--paper)] p-4 sm:p-5 space-y-3";

export default function Assistant({ ai }: { ai: RemoteAi }) {
  const auth = useAuth(fas);

  if (!auth.user) {
    return (
      <div className="p-4 max-w-lg mx-auto">
        <div className="sr-only"><PageHeader title="AI Assistant" /></div>
        <SignInPrompt app={fas} action="use the AI assistant" />
      </div>
    );
  }

  const open = ai.remote === "open";
  const connecting = ai.remote === "connecting";
  const live = open || connecting;
  const problem = live || !ai.remoteError ? null : (ERRORS[ai.remoteError] ?? `Disconnected (${ai.remoteError}).`);

  return (
    <div className="p-4 max-w-2xl mx-auto space-y-4 pb-8">
      <div className="sr-only"><PageHeader title="AI Assistant" /></div>

      <section className={CARD} aria-label="Remote AI">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2" role="status">
            <span
              className={`w-2.5 h-2.5 rounded-full shrink-0 ${open ? "bg-green-500" : connecting ? "bg-amber-400 animate-pulse" : "bg-[var(--muted)]"}`}
              aria-hidden="true"
            />
            <span className="font-semibold text-[var(--ink)]">
              {open ? "Available to your assistant" : connecting ? "Connecting…" : "Not connected"}
            </span>
          </div>
          <button
            onClick={live ? ai.stop : ai.remoteError === "signed_out" ? auth.signIn : ai.connect}
            className={`px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-[44px] ${
              live
                ? "bg-red-100 text-red-700 dark:bg-red-900/40 dark:text-red-300 hover:bg-red-200 dark:hover:bg-red-900/60"
                : "bg-[var(--accent)] text-white hover:opacity-90"
            }`}
          >
            {live ? "Stop" : ai.remoteError === "signed_out" ? "Sign in again" : "Connect remote AI"}
          </button>
        </div>

        {problem && <p role="alert" className="text-sm text-[var(--ink)]">{problem}</p>}

        <label className="flex items-center gap-3 cursor-pointer min-h-[44px]">
          <input
            type="checkbox"
            checked={ai.automatic}
            onChange={(e) => ai.setAutomatic(e.target.checked)}
            className="w-5 h-5 shrink-0 rounded accent-[var(--accent)]"
          />
          <span className="text-sm font-medium text-[var(--ink)]">Connect automatically while this app is open</span>
        </label>
        {ai.preferenceError && (
          <p role="alert" className="text-sm text-[var(--ink)]">
            {ai.preferenceError === "enable_not_saved"
              ? "This browser could not save the choice, so it applies only to this visit."
              : "Access is stopped now, but this browser could not save the choice for future visits."}
          </p>
        )}
        <p className="text-sm text-[var(--muted)] leading-relaxed">
          {ai.automatic
            ? "Remembered for your account in this browser. Stop turns it off."
            : "Without this, a connection ends after two minutes without assistant activity."}{" "}
          Your assistant can read, add, change and delete pantry items while connected, and its provider receives what it
          reads. Your pantry stays on this device and is not stored on a server.
        </p>
      </section>

      <section className={CARD}>
        <h2 className="font-semibold text-[var(--ink)]">How to use it</h2>
        <ol className="list-decimal pl-5 space-y-2 text-sm text-[var(--muted)]">
          <li>
            Once: add FreeAppStore to your assistant with the address{" "}
            <code className="font-mono text-xs text-[var(--ink)] break-all select-all">{MCP_URL}</code>. Sign in with the same
            account as here, and allow it to read and change live app data.
          </li>
          <li>Connect above and keep this app open.</li>
          <li>Ask your assistant: "List my open FreeAppStore apps, then tell me what I need to buy."</li>
        </ol>
        <a href={GUIDE_URL} target="_blank" rel="noopener noreferrer" className="inline-block text-sm font-medium text-[var(--accent)] underline py-2">
          Steps for Claude, ChatGPT and others
        </a>
      </section>

      <section className={CARD}>
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-semibold text-[var(--ink)]">Changes by your assistant</h2>
          {ai.activity.length > 0 && (
            <button onClick={ai.clearActivity} className="text-xs text-[var(--muted)] hover:text-[var(--ink)] transition-colors min-h-[44px] px-2">
              Clear
            </button>
          )}
        </div>
        {ai.activity.length === 0 ? (
          <p className="text-sm text-[var(--muted)]">Nothing yet.</p>
        ) : (
          <ul className="space-y-1.5 max-h-64 overflow-y-auto" aria-live="polite">
            {ai.activity.map((a) => (
              <li key={a.id} className="flex gap-2 items-start text-sm rounded-lg px-3 py-2 bg-[var(--panel)] text-[var(--ink)]">
                <span className="shrink-0 text-xs font-mono pt-0.5 text-[var(--muted)]">{new Date(a.at).toLocaleTimeString()}</span>
                <span className="break-words min-w-0">{a.text}</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
