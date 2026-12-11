"use client";

import { Hourglass } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { total } from "@/lib/actions";
import { formatDuration, formatGnot } from "@/lib/format";
import { useTx } from "@/lib/hooks";
import type { Project, Role } from "@/lib/types";

export function ProposalPanel({ project: p, role, onDone }: { project: Project; role: Role; onDone: () => void }) {
  const { send, busy } = useTx();
  if (role === "freelancer")
    return (
      <Card className="border-brand/30 p-5">
        <h2 className="font-semibold">You have been offered this project</h2>
        <p className="mt-1.5 text-sm text-ink-soft">
          {p.milestones.length} milestone{p.milestones.length === 1 ? "" : "s"} worth {formatGnot(total(p))} in total. The client has{" "}
          {formatDuration(p.reviewWindow)} to review each delivery. Once you accept, these terms are locked and the client can fund
          milestones. You only start work on a milestone once it shows as Funded.
        </p>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button loading={busy === "AcceptProject"} onClick={() => send("Accept project", { func: "AcceptProject", args: [p.id] }, onDone)}>
            Accept terms
          </Button>
          <Button variant="secondary" loading={busy === "CancelProject"} onClick={() => send("Decline project", { func: "CancelProject", args: [p.id] }, onDone)}>
            Decline
          </Button>
        </div>
      </Card>
    );
  if (role === "client")
    return (
      <Card className="flex flex-wrap items-center gap-4 p-5">
        <Hourglass className="h-5 w-5 text-warn" />
        <div className="min-w-0 flex-1 text-sm">
          <p className="font-medium">Waiting for the freelancer to accept</p>
          <p className="text-muted">Send them this page&apos;s link. You can fund milestones once they accept.</p>
        </div>
        <Button variant="secondary" size="sm" loading={busy === "CancelProject"} onClick={() => send("Withdraw offer", { func: "CancelProject", args: [p.id] }, onDone)}>
          Withdraw offer
        </Button>
      </Card>
    );
  return null;
}
