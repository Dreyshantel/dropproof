"use client";

import { AlertTriangle, Wallet } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Logo } from "@/components/logo";
import { Button } from "@/components/ui/button";
import { WalletButton } from "@/components/wallet-button";
import { useWallet } from "@/components/wallet-provider";
import { ADENA_INSTALL_URL } from "@/lib/adena";
import { config } from "@/lib/config";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/app", label: "Dashboard" },
  { href: "/app/new", label: "New project" },
  { href: "/app/activity", label: "Activity" },
  { href: "/verify", label: "Verify a file" },
];

export function AppShell({ children, requireWallet = true }: { children: React.ReactNode; requireWallet?: boolean }) {
  const path = usePathname();
  const w = useWallet();
  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-20 border-b border-line bg-canvas/85 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-5">
          <Logo href="/app" />
          <nav className="hidden items-center gap-1 md:flex">
            {nav.map((n) => {
              const active = n.href === "/app" ? path === "/app" : path.startsWith(n.href);
              return (
                <Link
                  key={n.href}
                  href={n.href}
                  className={cn(
                    "rounded-lg px-3 py-1.5 text-sm transition-colors",
                    active ? "bg-black/[0.06] font-medium text-ink" : "text-ink-soft hover:text-ink",
                  )}
                >
                  {n.label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex items-center gap-3">
            <span className="hidden items-center gap-1.5 rounded-full border border-line px-2.5 py-1 text-xs text-muted sm:inline-flex">
              <span className="h-1.5 w-1.5 rounded-full bg-brand" /> {config.chainId}
            </span>
            <WalletButton />
          </div>
        </div>
        <nav className="flex gap-1 overflow-x-auto px-4 pb-2 md:hidden">
          {nav.map((n) => (
            <Link key={n.href} href={n.href} className="shrink-0 rounded-lg px-3 py-1 text-sm text-ink-soft hover:bg-black/5">
              {n.label}
            </Link>
          ))}
        </nav>
      </header>
      {w.wrongNetwork && (
        <div className="border-b border-warn/20 bg-warn-soft">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-3 px-5 py-2.5 text-sm text-warn">
            <AlertTriangle className="h-4 w-4" />
            Adena is on <b>{w.chainId}</b>. DropProof runs on <b>{config.chainId}</b>; transactions are disabled until you switch.
            <Button size="sm" variant="secondary" className="ml-auto" onClick={w.switchNetwork}>
              Switch to {config.chainId}
            </Button>
          </div>
        </div>
      )}
      <main className="mx-auto max-w-6xl px-5 py-8 md:py-10">
        {requireWallet && w.status !== "connected" ? <ConnectGate /> : children}
      </main>
    </div>
  );
}

function ConnectGate() {
  const w = useWallet();
  return (
    <div className="mx-auto mt-10 max-w-md text-center animate-in">
      <div className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-soft text-brand">
        <Wallet className="h-6 w-6" />
      </div>
      <h1 className="text-xl font-semibold">Connect your wallet</h1>
      <p className="mt-2 text-sm text-muted">
        DropProof uses the Adena wallet to sign every action. Your keys stay in Adena; DropProof never holds them or your funds.
      </p>
      <div className="mt-6">
        {w.status === "no-extension" ? (
          <a href={ADENA_INSTALL_URL} target="_blank" rel="noreferrer">
            <Button size="lg">Install Adena</Button>
          </a>
        ) : (
          <Button size="lg" onClick={w.connect} loading={w.status === "connecting" || w.status === "checking"}>
            Connect Adena
          </Button>
        )}
      </div>
      <p className="mt-4 text-xs text-muted">
        Need test GNOT? Use the{" "}
        <a className="underline" href="https://faucet.gno.land" target="_blank" rel="noreferrer">
          gno.land faucet
        </a>
        .
      </p>
    </div>
  );
}

export function PageHeader({ title, subtitle, actions }: { title: string; subtitle?: React.ReactNode; actions?: React.ReactNode }) {
  return (
    <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
        {subtitle && <p className="mt-1.5 text-sm text-muted">{subtitle}</p>}
      </div>
      {actions}
    </div>
  );
}
