"use client";

import { ChevronDown, LogOut, Settings, Wallet } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { useWallet } from "@/components/wallet-provider";
import { ADENA_INSTALL_URL } from "@/lib/adena";
import { shortAddr } from "@/lib/format";

export function WalletButton() {
  const w = useWallet();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const close = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (w.status === "checking") return <Button variant="secondary" size="sm" loading>Wallet</Button>;
  if (w.status === "no-extension")
    return (
      <a href={ADENA_INSTALL_URL} target="_blank" rel="noreferrer">
        <Button variant="secondary" size="sm">
          <Wallet className="h-4 w-4" /> Install Adena
        </Button>
      </a>
    );
  if (w.status !== "connected" || !w.address)
    return (
      <Button size="sm" onClick={w.connect} loading={w.status === "connecting"}>
        <Wallet className="h-4 w-4" /> Connect wallet
      </Button>
    );

  return (
    <div className="relative" ref={ref}>
      <Button variant="secondary" size="sm" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span className={`h-2 w-2 rounded-full ${w.wrongNetwork ? "bg-warn" : "bg-good"}`} aria-hidden />
        <span className="mono text-[13px]">{shortAddr(w.address)}</span>
        <ChevronDown className="h-3.5 w-3.5 text-muted" />
      </Button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-56 rounded-xl border border-line bg-surface p-1.5 shadow-[var(--shadow-pop)] animate-in">
          <div className="px-2.5 py-2 text-xs text-muted">
            {w.wrongNetwork ? `Wrong network: ${w.chainId}` : `Connected to ${w.chainId}`}
          </div>
          <Link href="/app/settings" className="flex items-center gap-2 rounded-lg px-2.5 py-2 text-sm hover:bg-canvas" onClick={() => setOpen(false)}>
            <Settings className="h-4 w-4 text-muted" /> Wallet & network
          </Link>
          <button
            className="flex w-full items-center gap-2 rounded-lg px-2.5 py-2 text-left text-sm hover:bg-canvas"
            onClick={() => {
              setOpen(false);
              w.disconnect();
            }}
          >
            <LogOut className="h-4 w-4 text-muted" /> Disconnect
          </button>
        </div>
      )}
    </div>
  );
}
