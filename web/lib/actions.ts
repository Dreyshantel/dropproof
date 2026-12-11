// Works out what each person can do next, from the realm's rules.
import type { Milestone, Project } from "./types";
import { isFinal, roleOf } from "./types";

export type Todo = { projectId: number; projectTitle: string; milestone: number | null; text: string; urgent: boolean };

export function todosFor(p: Project, me: string, nowSec: number): Todo[] {
  const role = roleOf(p, me);
  const out: Todo[] = [];
  const add = (milestone: number | null, text: string, urgent = false) =>
    out.push({ projectId: p.id, projectTitle: p.title, milestone, text, urgent });

  if (p.status === "proposed") {
    if (role === "freelancer") add(null, "Review and accept the project terms", true);
    return out;
  }
  if (p.status !== "active") return out;

  for (const m of p.milestones) {
    const n = m.index;
    const offerFromOther = m.dispute?.hasOffer && m.dispute.offerBy !== me;
    if (role === "client") {
      if (m.state === "pending") add(n, `Fund “${m.title}”`);
      if (m.state === "submitted") add(n, `Review the delivery for “${m.title}”`, true);
      if (m.state === "funded" && m.dueAt && nowSec >= m.dueAt) add(n, `Deadline passed on “${m.title}”: you can reclaim`);
      if (m.state === "disputed" && offerFromOther) add(n, `Answer the split offer on “${m.title}”`, true);
    } else if (role === "freelancer") {
      if (m.state === "funded") add(n, `Deliver “${m.title}”`, true);
      if (m.state === "submitted" && m.reviewEndsAt && nowSec >= m.reviewEndsAt)
        add(n, `Review window ended on “${m.title}”: you can claim payment`, true);
      if (m.state === "disputed" && offerFromOther) add(n, `Answer the split offer on “${m.title}”`, true);
    } else if (role === "arbiter") {
      if (m.state === "disputed") add(n, `Dispute on “${m.title}” awaits your decision`, true);
    }
  }
  return out;
}

export function escrowed(p: Project): number {
  return p.milestones
    .filter((m) => m.state === "funded" || m.state === "submitted" || m.state === "disputed")
    .reduce((s, m) => s + m.amount, 0);
}

export function total(p: Project): number {
  return p.milestones.reduce((s, m) => s + m.amount, 0);
}

export function paidToFreelancer(p: Project): number {
  return p.milestones.reduce((s, m) => s + m.toFreelancer, 0);
}

export function progress(p: Project): { done: number; all: number } {
  return { done: p.milestones.filter((m) => isFinal(m.state)).length, all: p.milestones.length };
}

export function latestSubmission(m: Milestone) {
  return m.submissions.length ? m.submissions[m.submissions.length - 1] : null;
}
