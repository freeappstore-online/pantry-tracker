import { useEffect, useRef, useState } from "react";
import type { FreeAppStore } from "@freeappstore/sdk";
import { buildTools, type Save } from "./aiTools";
import { REMOTE_AUTO_KEY, RemoteAiAccess, type RemoteAccessState } from "./remoteAiAccess";

export interface Activity {
  id: string;
  at: number;
  text: string;
}

/** Lets an assistant connected to the FreeAppStore MCP use the pantry. Off until the user connects. */
export function useRemoteAi(fas: FreeAppStore, save: Save) {
  const [state, setState] = useState<RemoteAccessState>({ automatic: false, remote: "off", remoteError: null, preferenceError: null });
  const [activity, setActivity] = useState<Activity[]>([]);
  const accessRef = useRef<RemoteAiAccess | null>(null);

  useEffect(() => {
    const common = () => ({
      label: /Mobi|Android|iPhone|iPad/i.test(navigator.userAgent) ? "My phone" : "My browser",
      tools: buildTools(save, (text) =>
        setActivity((prev) => [{ id: crypto.randomUUID(), at: Date.now(), text }, ...prev.slice(0, 49)])
      ),
    });
    const access = new RemoteAiAccess({
      // Access storage inside the controller's guarded calls (it may be blocked by the browser).
      storage: {
        getItem: (key) => localStorage.getItem(key),
        setItem: (key, value) => localStorage.setItem(key, value),
        removeItem: (key) => localStorage.removeItem(key),
      },
      manual: (onStatus) => fas.runtime.expose({ ...common(), onStatus }),
      available: (accountId, onStatus) => fas.runtime.keepAvailable({ ...common(), accountId, onStatus }),
      changed: setState,
    });
    accessRef.current = access;
    access.configure(true, fas.auth.user?.id ?? null);
    const authOff = fas.auth.onChange((user) => access.configure(true, user?.id ?? null));
    const onStorage = (e: StorageEvent) => {
      if (e.key === REMOTE_AUTO_KEY || e.key === null) access.syncConsent();
    };
    window.addEventListener("storage", onStorage);
    return () => {
      window.removeEventListener("storage", onStorage);
      authOff();
      accessRef.current = null;
      access.dispose();
    };
  }, [fas, save]);

  return {
    ...state,
    activity,
    clearActivity: () => setActivity([]),
    connect: () => accessRef.current?.connect(),
    stop: () => accessRef.current?.stop(),
    setAutomatic: (on: boolean) => accessRef.current?.setAutomatic(on),
  };
}

export type RemoteAi = ReturnType<typeof useRemoteAi>;
