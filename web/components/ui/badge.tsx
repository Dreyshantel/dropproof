import { cn } from "@/lib/utils";
import type { MilestoneState, ProjectStatus } from "@/lib/types";

type Tone = "neutral" | "brand" | "good" | "warn" | "bad" | "info";

const tones: Record<Tone, string> = {
  neutral: "bg-black/[0.05] text-ink-soft",
  brand: "bg-brand-soft text-brand-strong",
  good: "bg-good-soft text-good",
  warn: "bg-warn-soft text-warn",
  bad: "bg-bad-soft text-bad",
  info: "bg-info-soft text-info",
};

export function Badge({ tone = "neutral", className, children }: { tone?: Tone; className?: string; children: React.ReactNode }) {
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium", tones[tone], className)}>
      <span className="h-1.5 w-1.5 rounded-full bg-current opacity-80" aria-hidden />
      {children}
    </span>
  );
}

const milestoneTone: Record<MilestoneState, Tone> = {
  pending: "neutral",
  funded: "info",
  submitted: "warn",
  disputed: "bad",
  released: "good",
  refunded: "neutral",
  settled: "brand",
};

const milestoneLabel: Record<MilestoneState, string> = {
  pending: "Not funded",
  funded: "Funded",
  submitted: "In review",
  disputed: "Disputed",
  released: "Paid",
  refunded: "Refunded",
  settled: "Settled",
};

export function MilestoneBadge({ state }: { state: MilestoneState }) {
  return <Badge tone={milestoneTone[state]}>{milestoneLabel[state]}</Badge>;
}

const projectTone: Record<ProjectStatus, Tone> = {
  proposed: "warn",
  active: "info",
  completed: "good",
  cancelled: "neutral",
};

const projectLabel: Record<ProjectStatus, string> = {
  proposed: "Awaiting acceptance",
  active: "Active",
  completed: "Completed",
  cancelled: "Cancelled",
};

export function ProjectBadge({ status }: { status: ProjectStatus }) {
  return <Badge tone={projectTone[status]}>{projectLabel[status]}</Badge>;
}
