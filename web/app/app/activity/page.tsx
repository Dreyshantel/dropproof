"use client";

import Link from "next/link";
import { AppShell, PageHeader } from "@/components/app-shell";
import { eventLabel } from "@/components/activity-list";
import { Card } from "@/components/ui/card";
import { useWallet } from "@/components/wallet-provider";
import { gnowebLink } from "@/lib/config";
import { formatDate, formatGnot, shortAddr } from "@/lib/format";
import { useLoad } from "@/lib/hooks";
import { getProject, listProjects } from "@/lib/rpc";
import type { Project, ProjectEvent } from "@/lib/types";

export default function ActivityPage() {
  return (
    <AppShell>
      <Activity />
    </AppShell>
  );
}

type Row = ProjectEvent & { project: Project };

async function loadActivity(me: string): Promise<Row[]> {
  const list = await listProjects(me);
  const full = await Promise.all(list.slice(0, 25).map((p) => getProject(p.id)));
  return full
    .filter((p): p is Project => !!p)
    .flatMap((p) => (p.events ?? []).map((e) => ({ ...e, project: p })))
    .sort((a, b) => b.height - a.height || b.seq - a.seq);
}

function Activity() {
  const { address } = useWallet();
  const me = address!;
  const { data, error, loading } = useLoad(() => loadActivity(me), [me], 30000);

  return (
    <>
      <PageHeader title="Activity" subtitle="Every recorded action on your projects, newest first, as stored by the realm." />
      <Card className="overflow-hidden">
        {loading && !data ? (
          <div className="p-6 text-sm text-muted">Loading from chain…</div>
        ) : error ? (
          <div className="p-6 text-sm text-bad">{error}</div>
        ) : !data?.length ? (
          <div className="p-6 text-sm text-muted">No activity yet.</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="border-b border-line bg-canvas text-left text-xs text-muted">
                <tr>
                  <th className="px-5 py-3 font-medium">Event</th>
                  <th className="px-5 py-3 font-medium">Project</th>
                  <th className="px-5 py-3 font-medium">By</th>
                  <th className="px-5 py-3 font-medium">Amount</th>
                  <th className="px-5 py-3 font-medium">Block</th>
                  <th className="px-5 py-3 font-medium">Time</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {data.map((e) => (
                  <tr key={`${e.project.id}-${e.seq}`} className="hover:bg-canvas">
                    <td className="px-5 py-3">
                      {eventLabel(e.kind)}
                      {e.milestone >= 0 && <span className="text-muted"> · M{e.milestone + 1}</span>}
                    </td>
                    <td className="px-5 py-3">
                      <Link className="hover:underline" href={`/app/p/${e.project.id}`}>
                        {e.project.title}
                      </Link>
                    </td>
                    <td className="mono px-5 py-3 text-xs">{e.actor === me ? "you" : shortAddr(e.actor)}</td>
                    <td className="px-5 py-3 tabular-nums">{e.amount > 0 ? formatGnot(e.amount) : "—"}</td>
                    <td className="px-5 py-3 tabular-nums">
                      <a className="hover:underline" href={gnowebLink(`p/${e.project.id}`)} target="_blank" rel="noreferrer">
                        {e.height}
                      </a>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3 text-muted">{formatDate(e.time)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </>
  );
}
