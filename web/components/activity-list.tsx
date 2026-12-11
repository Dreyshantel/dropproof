import { relative, formatGnot, shortAddr } from "@/lib/format";
import type { Project, ProjectEvent } from "@/lib/types";

const labels: Record<string, string> = {
  created: "Project created",
  accepted: "Freelancer accepted the terms",
  withdrawn: "Client withdrew the offer",
  declined: "Freelancer declined",
  funded: "Milestone funded",
  submitted: "Delivery recorded",
  changes_requested: "Changes requested",
  approved: "Approved and paid",
  claimed_after_review: "Paid after the review window",
  reclaimed_after_deadline: "Reclaimed after the deadline",
  refunded_by_freelancer: "Refunded by the freelancer",
  dispute_opened: "Dispute opened",
  dispute_withdrawn: "Dispute withdrawn",
  split_proposed: "Split proposed",
  split_accepted: "Split accepted and paid",
  resolved_by_arbiter: "Arbiter decided",
  completed: "Project completed",
};

const dot: Record<string, string> = {
  funded: "bg-info",
  submitted: "bg-warn",
  approved: "bg-good",
  claimed_after_review: "bg-good",
  split_accepted: "bg-brand",
  resolved_by_arbiter: "bg-brand",
  dispute_opened: "bg-bad",
  completed: "bg-good",
};

export function eventLabel(kind: string) {
  return labels[kind] ?? kind.replace(/_/g, " ");
}

function who(p: Project, a: string, me: string | null) {
  if (a === me) return "you";
  if (a === p.client) return "client";
  if (a === p.freelancer) return "freelancer";
  if (a === p.arbiter) return "arbiter";
  return shortAddr(a);
}

export function ActivityList({ events, project, me, now }: { events: ProjectEvent[]; project: Project; me: string | null; now: number }) {
  if (!events.length) return <p className="text-sm text-muted">No activity yet.</p>;
  const nowMs = now * 1000;
  return (
    <ol className="relative space-y-4 before:absolute before:bottom-1 before:left-[5px] before:top-1 before:w-px before:bg-line">
      {[...events].reverse().map((e) => (
        <li key={e.seq} className="relative pl-6">
          <span className={`absolute left-0 top-1.5 h-[11px] w-[11px] rounded-full border-2 border-surface ${dot[e.kind] ?? "bg-line-strong"}`} />
          <div className="text-sm">
            {eventLabel(e.kind)}
            {e.milestone >= 0 && <span className="text-muted"> · milestone {e.milestone + 1}</span>}
          </div>
          <div className="text-xs text-muted">
            by {who(project, e.actor, me)} · {relative(e.time, nowMs)} · block {e.height}
            {e.amount > 0 && ["funded", "approved", "claimed_after_review", "split_accepted", "resolved_by_arbiter", "split_proposed"].includes(e.kind) && (
              <> · {formatGnot(e.amount)}</>
            )}
          </div>
        </li>
      ))}
    </ol>
  );
}
