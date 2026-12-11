"use client";

import { formatGnot } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { getStats } from "@/lib/rpc";
import { Card } from "@/components/ui/card";

export function LiveStats() {
  const { data, error, loading } = useLoad(getStats, [], 30000);
  const items = [
    { label: "Projects created", value: data ? String(data.projects) : "—" },
    { label: "Held in escrow now", value: data ? formatGnot(data.held) : "—" },
    { label: "Paid out by the realm", value: data ? formatGnot(data.paidOut) : "—" },
  ];
  return (
    <Card className="p-6">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-semibold">Live from the realm</h3>
        <span className="inline-flex items-center gap-1.5 text-xs text-muted">
          <span className={`h-1.5 w-1.5 rounded-full ${error ? "bg-bad" : loading ? "bg-line-strong" : "bg-good"}`} />
          {error ? "RPC unreachable" : loading ? "Loading" : "Read from chain"}
        </span>
      </div>
      <dl className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3 md:grid-cols-1 lg:grid-cols-3">
        {items.map((i) => (
          <div key={i.label}>
            <dt className="text-xs text-muted">{i.label}</dt>
            <dd className="mt-1 text-2xl font-semibold tracking-tight">{i.value}</dd>
          </div>
        ))}
      </dl>
      {error && <p className="mt-4 text-xs text-bad">{error}</p>}
    </Card>
  );
}
