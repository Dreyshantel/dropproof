import { FolderOpen } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { ProjectBadge } from "@/components/ui/badge";
import { progress, total } from "@/lib/actions";
import { formatGnot, shortAddr } from "@/lib/format";
import type { Project } from "@/lib/types";
import { roleOf } from "@/lib/types";

export function ProjectTable({ projects, me, loading }: { projects: Project[]; me: string; loading?: boolean }) {
  if (loading)
    return (
      <Card className="p-5">
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <div key={i} className="h-10 animate-pulse rounded-lg bg-black/[0.04]" />
          ))}
        </div>
      </Card>
    );
  if (projects.length === 0)
    return (
      <Card className="flex flex-col items-center px-6 py-12 text-center">
        <FolderOpen className="h-8 w-8 text-muted" />
        <p className="mt-3 font-medium">No projects yet</p>
        <p className="mt-1 max-w-sm text-sm text-muted">
          Create one as a client, or share your address with a client so they can name you as the freelancer.
        </p>
        <Link href="/app/new" className={buttonVariants({ className: "mt-5" })}>
          Create a project
        </Link>
      </Card>
    );
  return (
    <Card className="overflow-hidden">
      <ul className="divide-y divide-line">
        {projects.map((p) => {
          const role = roleOf(p, me);
          const other = role === "client" ? p.freelancer : p.client;
          const pr = progress(p);
          return (
            <li key={p.id}>
              <Link href={`/app/p/${p.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-2 px-5 py-4 hover:bg-canvas">
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="truncate font-medium">{p.title}</span>
                    <span className="text-xs text-muted">#{p.id}</span>
                  </div>
                  <div className="mt-0.5 text-xs text-muted">
                    {role === "client" ? "You hired" : role === "freelancer" ? "Client" : "Arbiter for"}{" "}
                    <span className="mono">{shortAddr(other)}</span> · {pr.done}/{pr.all} milestones closed
                  </div>
                </div>
                <div className="text-right text-sm font-medium tabular-nums">{formatGnot(total(p))}</div>
                <ProjectBadge status={p.status} />
              </Link>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
