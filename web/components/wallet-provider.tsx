"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { getAdena, waitForAdena } from "@/lib/adena";
import { config } from "@/lib/config";

type Status = "checking" | "no-extension" | "disconnected" | "connecting" | "connected";

type Wallet = {
  status: Status;
  address: string | null;
  chainId: string | null;
  wrongNetwork: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
  switchNetwork: () => Promise<void>;
};

const WalletContext = createContext<Wallet | null>(null);
const REMEMBER_KEY = "dropproof.connected";

export function WalletProvider({ children }: { children: React.ReactNode }) {
  const [status, setStatus] = useState<Status>("checking");
  const [address, setAddress] = useState<string | null>(null);
  const [chainId, setChainId] = useState<string | null>(null);
  const listening = useRef(false);

  const readAccount = useCallback(async (): Promise<boolean> => {
    const adena = getAdena();
    if (!adena) return false;
    const acc = await adena.GetAccount();
    if (acc.status !== "success" || !acc.data?.address) return false;
    setAddress(acc.data.address);
    setChainId(acc.data.chainId || null);
    setStatus("connected");
    return true;
  }, []);

  const listen = useCallback(() => {
    const adena = getAdena();
    if (!adena || listening.current) return;
    listening.current = true;
    adena.On("changedAccount", () => {
      if (localStorage.getItem(REMEMBER_KEY)) void readAccount();
    });
    adena.On("changedNetwork", () => {
      if (localStorage.getItem(REMEMBER_KEY)) void readAccount();
    });
  }, [readAccount]);

  // On load: find the extension and silently restore a previous connection.
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const adena = await waitForAdena();
      if (cancelled) return;
      if (!adena) {
        setStatus("no-extension");
        return;
      }
      listen();
      if (localStorage.getItem(REMEMBER_KEY)) {
        const ok = await readAccount().catch(() => false);
        if (!ok && !cancelled) {
          localStorage.removeItem(REMEMBER_KEY);
          setStatus("disconnected");
        }
      } else {
        setStatus("disconnected");
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [listen, readAccount]);

  const connect = useCallback(async () => {
    const adena = getAdena();
    if (!adena) {
      setStatus("no-extension");
      return;
    }
    setStatus("connecting");
    try {
      const res = await adena.AddEstablish("DropProof");
      if (res.status !== "success" && res.type !== "ALREADY_CONNECTED") {
        setStatus("disconnected");
        if (res.type === "CONNECTION_REJECTED") toast.message("Connection cancelled in Adena.");
        else if (res.type === "WALLET_LOCKED") toast.error("Adena is locked. Unlock it and try again.");
        else toast.error(res.message || "Could not connect to Adena.");
        return;
      }
      listen();
      if (await readAccount()) {
        localStorage.setItem(REMEMBER_KEY, "1");
      } else {
        setStatus("disconnected");
        toast.error("Adena did not share an account. Create or unlock an account and try again.");
      }
    } catch (e) {
      setStatus("disconnected");
      toast.error(e instanceof Error ? e.message : "Could not connect to Adena.");
    }
  }, [listen, readAccount]);

  const disconnect = useCallback(() => {
    // Adena has no disconnect call: forget the session on our side. The site
    // stays trusted in Adena until the user removes it there.
    localStorage.removeItem(REMEMBER_KEY);
    setAddress(null);
    setChainId(null);
    setStatus(getAdena() ? "disconnected" : "no-extension");
  }, []);

  const switchNetwork = useCallback(async () => {
    const adena = getAdena();
    if (!adena) return;
    let res = await adena.SwitchNetwork(config.chainId);
    if (res.type === "UNADDED_NETWORK") {
      const added = await adena.AddNetwork({ chainId: config.chainId, rpcUrl: config.rpcUrl, chainName: config.chainName });
      if (added.status !== "success") {
        toast.error(added.message || "Could not add the network to Adena.");
        return;
      }
      res = await adena.SwitchNetwork(config.chainId);
    }
    if (res.status === "success" || res.type === "REDUNDANT_CHANGE_REQUEST") {
      await readAccount();
      toast.success(`Switched to ${config.chainName}.`);
    } else if (res.type !== "SWITCH_NETWORK_REJECTED") {
      toast.error(res.message || "Could not switch network.");
    }
  }, [readAccount]);

  const wrongNetwork = status === "connected" && !!chainId && chainId !== config.chainId;

  return (
    <WalletContext.Provider value={{ status, address, chainId, wrongNetwork, connect, disconnect, switchNetwork }}>
      {children}
    </WalletContext.Provider>
  );
}

export function useWallet(): Wallet {
  const ctx = useContext(WalletContext);
  if (!ctx) throw new Error("useWallet must be used inside WalletProvider");
  return ctx;
}
