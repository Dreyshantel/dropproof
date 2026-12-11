"use client";

import { ArrowLeft, ExternalLink, RefreshCw } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AppShell } from "@/components/app-shell";
import { Address } from "@/components/address";
import { ActivityList } from "@/components/activity-list";
import { MilestoneCard } from "@/components/milestone-card";
import { ProposalPanel } from "@/components/proposal-panel";
import { ProjectBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { useWallet } from "@/components/wallet-provider";
import { escrowed, paidToFreelancer, total } from "@/lib/actions";
import { gnowebLink } from "@/lib/config";
import { formatDuration, formatGnot } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { getProject } from "@/lib/rpc";
import { roleOf } from "@/lib/types";

export default function ProjectPage() {
  return (
    <AppShell requireWallet={false}>
      <ProjectView />
    </AppShell>
  );
}

function ProjectView() {
  const params = useParams<{ id: string }>();
  const id = Number(params.id);
  const { address } = useWallet();
  const { data: p, error, loading, reload } = useLoad(() => getProject(id), [id], 15000);

  if (!Number.isInteger(id) || id < 1) return <Missing text="That is not a valid project number." />;
  if (loading && p === undefined)
    return (
      <div className="space-y-4">
        <div className="h-8 w-72 animate-pulse rounded-lg bg-black/[0.05]" />
        <div className="h-40 animate-pulse rounded-2xl bg-black/[0.04]" />
        <div className="h-40 animate-pulse rounded-2xl bg-black/[0.04]" />
      </div>
    );
  if (error && !p)
    return (
      <Card className="p-6 text-sm">
        <p className="text-bad">{error}</p>
        <Button variant="secondary" size="sm" className="mt-3" onClick={reload}>
          Try again
        </Button>
      </Card>
    );
  if (!p) return <Missing text={`Project #${id} does not exist on this realm.`} />;

  const role = roleOf(p, address);
  const now = Math.floor(Date.now() / 1000);

  return (
    <div className="animate-in">
      <Link href="/app" className="mb-5 inline-flex items-center gap-1.5 text-sm text-muted hover:text-ink">
        <ArrowLeft className="h-4 w-4" /> Dashboard
      </Link>

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold tracking-tight">{p.title}</h1>
            <ProjectBadge status={p.status} />
          </div>
          <p className="mt-1 text-sm text-muted">
            Project #{p.id} · review window {formatDuration(p.reviewWindow)}
            {role !== "viewer" && <> · you are the {role}</>}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="ghost" size="sm" onClick={reload} aria-label="Refresh">
            <RefreshCw className="h-4 w-4" />
          </Button>
          <a href={gnowebLink(`p/${p.id}`)} target="_blank" rel="noreferrer">
            <Button variant="secondary" size="sm">
              On-chain record <ExternalLink className="h-3.5 w-3.5" />
            </Button>
          </a>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          {p.description && (
            <Card className="p-5">
              <h2 className="mb-2 text-sm font-semibold">Scope</h2>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-soft">{p.description}</p>
            </Card>
          )}

          {p.status === "proposed" && <ProposalPanel project={p} role={role} onDone={reload} />}

          <div>
            <h2 className="mb-3 text-sm font-semibold">Milestones</h2>
            <div className="space-y-4">
              {p.milestones.map((m) => (
                <MilestoneCard key={m.index} project={p} milestone={m} role={role} me={address} now={now} onDone={reload} />
              ))}
            </div>
          </div>
        </div>

        <div className="space-y-6">
          <Card className="p-5">
            <h2 className="text-sm font-semibold">Money</h2>
            <dl className="mt-4 space-y-2.5 text-sm">
              <Row label="Project total" value={formatGnot(total(p))} />
              <Row label="Held in escrow" value={formatGnot(escrowed(p))} />
              <Row label="Paid to freelancer" value={formatGnot(paidToFreelancer(p))} />
              <Row label="Returned to client" value={formatGnot(p.milestones.reduce((s, m) => s + m.toClient, 0))} />
            </dl>
          </Card>
          <Card className="p-5">
            <h2 className="text-sm font-semibold">People</h2>
            <dl className="mt-4 space-y-3 text-sm">
              <Person label="Client" value={p.client} me={address} />
              <Person label="Freelancer" value={p.freelancer} me={address} />
              {p.arbiter ? (
                <Person label="Arbiter" value={p.arbiter} me={address} />
              ) : (
                <div className="flex justify-between gap-3">
                  <dt className="text-muted">Arbiter</dt>
                  <dd className="text-right text-xs text-muted">None: disputes end only by agreement</dd>
                </div>
              )}
            </dl>
          </Card>
          <Card className="p-5">
            <h2 className="mb-4 text-sm font-semibold">Activity</h2>
            <ActivityList events={p.events ?? []} project={p} me={address} now={now} />
          </Card>
        </div>
      </div>
    </div>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd className="font-medium tabular-nums">{value}</dd>
    </div>
  );
}

function Person({ label, value, me }: { label: string; value: string; me: string | null }) {
  return (
    <div className="flex items-center justify-between gap-3">
      <dt className="text-muted">{label}</dt>
      <dd>
        <Address value={value} you={value === me} />
      </dd>
    </div>
  );
}

function Missing({ text }: { text: string }) {
  return (
    <Card className="mx-auto max-w-md p-8 text-center">
      <p className="font-medium">{text}</p>
      <Link href="/app" className="mt-3 inline-block text-sm text-brand underline">
        Back to dashboard
      </Link>
    </Card>
  );
}
