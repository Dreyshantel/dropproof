"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { useWallet } from "@/components/wallet-provider";
import { config } from "./config";
import { callRealm, TxError, type CallSpec } from "./tx";

/** Loads data, exposes reload(), and optionally refreshes it on an interval. */
export function useLoad<T>(load: () => Promise<T>, deps: unknown[], pollMs = 0) {
  const [data, setData] = useState<T | undefined>(undefined);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const loadRef = useRef(load);
  loadRef.current = load;

  const reload = useCallback(async () => {
    try {
      const v = await loadRef.current();
      setData(v);
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not load data.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    setLoading(true);
    void reload();
    if (!pollMs) return;
    const t = setInterval(() => {
      if (document.visibilityState === "visible") void reload();
    }, pollMs);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  return { data, error, loading, reload };
}

export type TxPhase = "idle" | "signing" | "done";

/**
 * Sends realm calls with honest feedback: a pending toast while Adena asks
 * the user to sign and the chain executes, then success only once the chain
 * confirmed it, or the real error.
 */
export function useTx() {
  const w = useWallet();
  const [busy, setBusy] = useState<string | null>(null);

  const send = useCallback(
    async (label: string, spec: CallSpec, after?: () => void | Promise<void>): Promise<boolean> => {
      if (w.status !== "connected" || !w.address) {
        toast.error("Connect your wallet first.");
        return false;
      }
      if (w.wrongNetwork) {
        toast.error(`Switch Adena to ${config.chainId} first.`);
        return false;
      }
      setBusy(spec.func);
      const id = toast.loading(`${label}: confirm in Adena…`, {
        description: "After you approve, the transaction is executed on chain. This takes a few seconds.",
      });
      try {
        const res = await callRealm(w.address, spec);
        toast.success(`${label}: done`, {
          id,
          description: `Confirmed at block ${res.height}.`,
        });
        await after?.();
        return true;
      } catch (e) {
        const err = e instanceof TxError ? e : new TxError(e instanceof Error ? e.message : String(e), "failed");
        if (err.kind === "rejected") toast.message(err.message, { id, description: undefined });
        else toast.error(`${label} failed`, { id, description: err.message });
        return false;
      } finally {
        setBusy(null);
      }
    },
    [w.status, w.address, w.wrongNetwork],
  );

  return { send, busy };
}
