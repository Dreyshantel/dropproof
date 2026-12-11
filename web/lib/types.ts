// Shapes returned by the realm's JSON read functions (realm/dropproof/views.gno).
// Amounts are in ugnot; times are Unix seconds, 0 when not set.

export type ProjectStatus = "proposed" | "active" | "completed" | "cancelled";

export type MilestoneState =
  | "pending"
  | "funded"
  | "submitted"
  | "disputed"
  | "released"
  | "refunded"
  | "settled";

export interface Submission {
  fileName: string;
  sha256: string;
  size: number;
  reference: string;
  note: string;
  submittedAt: number;
  height: number;
}

export interface Dispute {
  openedBy: string;
  reason: string;
  openedAt: number;
  hasOffer: boolean;
  offerBy: string;
  offerToFreelancer: number;
}

export interface Milestone {
  index: number;
  title: string;
  amount: number;
  deadline: number;
  state: MilestoneState;
  fundedAt: number;
  dueAt: number;
  reviewEndsAt: number;
  revisions: number;
  toFreelancer: number;
  toClient: number;
  closedAt: number;
  submissions: Submission[];
  dispute: Dispute | null;
}

export interface ProjectEvent {
  seq: number;
  kind: string;
  actor: string;
  milestone: number;
  amount: number;
  detail: string;
  time: number;
  height: number;
}

export interface Project {
  id: number;
  title: string;
  description: string;
  client: string;
  freelancer: string;
  arbiter: string;
  reviewWindow: number;
  status: ProjectStatus;
  createdAt: number;
  acceptedAt: number;
  milestones: Milestone[];
  events?: ProjectEvent[];
}

export interface Stats {
  projects: number;
  held: number;
  paidOut: number;
  now: number;
}

export const FINAL_STATES: MilestoneState[] = ["released", "refunded", "settled"];

export function isFinal(s: MilestoneState): boolean {
  return FINAL_STATES.includes(s);
}

export type Role = "client" | "freelancer" | "arbiter" | "viewer";

export function roleOf(p: Project, address: string | null | undefined): Role {
  if (!address) return "viewer";
  if (p.client === address) return "client";
  if (p.freelancer === address) return "freelancer";
  if (p.arbiter && p.arbiter === address) return "arbiter";
  return "viewer";
}
