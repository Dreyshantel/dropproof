"use client";

import { ArrowRight, Plus } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { ProjectTable } from "@/components/project-table";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useWallet } from "@/components/wallet-provider";
import { escrowed, todosFor } from "@/lib/actions";
import { formatGnot } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { listProjects } from "@/lib/rpc";
import { roleOf } from "@/lib/types";
import { cn } from "@/lib/utils";

type View = "all" | "client" | "freelancer";

export default function DashboardPage() {
  return (
    <AppShell>
      <Dashboard />
    </AppShell>
  );
}

function Dashboard() {
  const { address } = useWallet();
  const me = address!;
  const { data, error, loading, reload } = useLoad(() => listProjects(me), [me], 20000);
  const [view, setView] = useState<View>("all");

  const projects = useMemo(
    () => (data ?? []).filter((p) => view === "all" || roleOf(p, me) === view),
    [data, view, me],
  );
  const now = Math.floor(Date.now() / 1000);
  const todos = projects.flatMap((p) => todosFor(p, me, now));
  const stats = [
    { label: "Projects", value: String(projects.length) },
    { label: "Active", value: String(projects.filter((p) => p.status === "active" || p.status === "proposed").length) },
    { label: "Completed", value: String(projects.filter((p) => p.status === "completed").length) },
    { label: "In escrow", value: formatGnot(projects.reduce((s, p) => s + escrowed(p), 0)) },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        subtitle="Every number here is read live from the DropProof realm."
        actions={
          <Link href="/app/new" className={buttonVariants()}>
            <Plus className="h-4 w-4" /> New project
          </Link>
        }
      />

      <div className="mb-6 inline-flex rounded-lg border border-line bg-surface p-1" role="tablist">
        {(["all", "client", "freelancer"] as View[]).map((v) => (
          <button
            key={v}
            role="tab"
            aria-selected={view === v}
            onClick={() => setView(v)}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm transition-colors",
              view === v ? "bg-ink text-white" : "text-ink-soft hover:text-ink",
            )}
          >
            {v === "all" ? "All" : v === "client" ? "As client" : "As freelancer"}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-5">
            <div className="text-xs text-muted">{s.label}</div>
            <div className="mt-1.5 text-2xl font-semibold tracking-tight">{loading && !data ? "—" : s.value}</div>
          </Card>
        ))}
      </div>

      {error && (
        <Card className="mt-6 border-bad/30 bg-bad-soft p-4 text-sm text-bad">
          {error}{" "}
          <button className="underline" onClick={reload}>
            Retry
          </button>
        </Card>
      )}

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="mb-3 text-sm font-semibold">Projects</h2>
          <ProjectTable projects={projects} me={me} loading={loading && !data} />
        </div>
        <div>
          <h2 className="mb-3 text-sm font-semibold">Waiting on you</h2>
          <Card className="divide-y divide-line">
            {loading && !data ? (
              <div className="p-5 text-sm text-muted">Loading…</div>
            ) : todos.length === 0 ? (
              <div className="p-5 text-sm text-muted">Nothing needs your action right now.</div>
            ) : (
              todos.slice(0, 8).map((t, i) => (
                <Link
                  key={i}
                  href={`/app/p/${t.projectId}`}
                  className="group flex items-start gap-3 p-4 text-sm hover:bg-canvas"
                >
                  <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", t.urgent ? "bg-warn" : "bg-info")} />
                  <span className="flex-1">
                    <span className="block text-ink">{t.text}</span>
                    <span className="block text-xs text-muted">{t.projectTitle}</span>
                  </span>
                  <ArrowRight className="mt-0.5 h-4 w-4 text-muted opacity-0 transition-opacity group-hover:opacity-100" />
                </Link>
              ))
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
