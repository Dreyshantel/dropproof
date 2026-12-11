"use client";

import { ExternalLink } from "lucide-react";
import { Address } from "@/components/address";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useWallet } from "@/components/wallet-provider";
import { config, gnowebLink, sourceLink } from "@/lib/config";
import { formatGnot } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { getBalance } from "@/lib/rpc";

export default function SettingsPage() {
  return (
    <AppShell>
      <Settings />
    </AppShell>
  );
}

function Settings() {
  const w = useWallet();
  const me = w.address!;
  const { data: balance, error } = useLoad(() => getBalance(me), [me], 20000);

  return (
    <div className="max-w-2xl">
      <PageHeader title="Wallet & network" />
      <Card className="divide-y divide-line">
        <Item label="Connected account">
          <Address value={me} />
        </Item>
        <Item label="Balance">{error ? <span className="text-bad">{error}</span> : balance === undefined ? "…" : formatGnot(balance)}</Item>
        <Item label="Wallet network">
          {w.wrongNetwork ? (
            <span className="flex items-center gap-3">
              <span className="text-warn">{w.chainId}</span>
              <Button size="sm" variant="secondary" onClick={w.switchNetwork}>
                Switch to {config.chainId}
              </Button>
            </span>
          ) : (
            w.chainId
          )}
        </Item>
        <Item label="DropProof network">{config.chainName}</Item>
        <Item label="RPC">
          <span className="mono text-xs">{config.rpcUrl}</span>
        </Item>
        <Item label="Realm">
          <span className="mono break-all text-xs">{config.realmPath}</span>
        </Item>
      </Card>
      <div className="mt-6 flex flex-wrap gap-2">
        <a href="https://faucet.gno.land" target="_blank" rel="noreferrer">
          <Button variant="secondary">
            Get test GNOT <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </a>
        <a href={gnowebLink()} target="_blank" rel="noreferrer">
          <Button variant="secondary">
            Realm on gnoweb <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </a>
        <a href={sourceLink()} target="_blank" rel="noreferrer">
          <Button variant="secondary">
            On-chain source <ExternalLink className="h-3.5 w-3.5" />
          </Button>
        </a>
        <Button variant="danger" onClick={w.disconnect}>
          Disconnect
        </Button>
      </div>
      <p className="mt-4 text-xs text-muted">
        Disconnect forgets this session in DropProof. To fully revoke access, remove the site from Adena&apos;s connected sites.
      </p>
    </div>
  );
}

function Item({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 text-sm">
      <span className="text-muted">{label}</span>
      <span>{children}</span>
    </div>
  );
}
