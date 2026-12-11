"use client";

import { Info, Plus, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { Button } from "@/components/ui/button";
import { Card, CardBody } from "@/components/ui/card";
import { FieldError, Hint, Input, Label, Select, Textarea } from "@/components/ui/field";
import { useWallet } from "@/components/wallet-provider";
import { formatGnot, isAddress, parseGnot } from "@/lib/format";
import { useTx } from "@/lib/hooks";
import { listProjects } from "@/lib/rpc";

type Unit = "m" | "h" | "d";
type Row = { title: string; amount: string; deadline: string; unit: Unit };

const LIMITS = { title: 80, description: 2000, milestones: 10 };
const unitSeconds: Record<Unit, number> = { m: 60, h: 3600, d: 86400 };

function durationError(value: string, unit: Unit, minSec: number, maxSec: number, what: string): string | null {
  if (!/^\d+$/.test(value) || Number(value) <= 0) return `${what} must be a whole number.`;
  const s = Number(value) * unitSeconds[unit];
  if (s < minSec) return `${what} must be at least 10 minutes.`;
  if (s > maxSec) return `${what} is too long (max ${Math.round(maxSec / 86400)} days).`;
  return null;
}

export default function NewProjectPage() {
  return (
    <AppShell>
      <NewProject />
    </AppShell>
  );
}

function NewProject() {
  const router = useRouter();
  const { address } = useWallet();
  const me = address!;
  const { send, busy } = useTx();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [freelancer, setFreelancer] = useState("");
  const [arbiter, setArbiter] = useState("");
  const [review, setReview] = useState("3");
  const [reviewUnit, setReviewUnit] = useState<Unit>("d");
  const [rows, setRows] = useState<Row[]>([{ title: "", amount: "", deadline: "7", unit: "d" }]);
  const [touched, setTouched] = useState(false);

  const errors = useMemo(() => {
    const e: Record<string, string | null> = {};
    e.title = !title.trim() ? "Give the project a title." : title.trim().length > LIMITS.title ? "Keep the title under 80 characters." : null;
    e.description = description.length > LIMITS.description ? "Keep the description under 2000 characters." : null;
    const f = freelancer.trim();
    e.freelancer = !isAddress(f) ? "Enter the freelancer's g1… address." : f === me ? "You cannot hire yourself." : null;
    const a = arbiter.trim();
    e.arbiter = a && !isAddress(a) ? "Enter a valid g1… address or leave empty." : a && (a === me || a === f) ? "The arbiter must be a third person." : null;
    e.review = durationError(review, reviewUnit, 600, 60 * 86400, "Review window");
    rows.forEach((r, i) => {
      e[`t${i}`] = !r.title.trim() ? "Name this milestone." : /[;:]/.test(r.title) ? "Avoid ; and : in milestone titles." : r.title.trim().length > LIMITS.title ? "Too long." : null;
      e[`a${i}`] = parseGnot(r.amount) === null ? "Enter an amount in GNOT, like 5 or 2.5." : null;
      e[`d${i}`] = durationError(r.deadline, r.unit, 600, 365 * 86400, "Deadline");
    });
    return e;
  }, [title, description, freelancer, arbiter, review, reviewUnit, rows, me]);

  const valid = Object.values(errors).every((v) => !v);
  const totalUgnot = rows.reduce((s, r) => s + (parseGnot(r.amount) ?? 0), 0);
  const show = (k: string) => (touched ? errors[k] : null);

  const update = (i: number, patch: Partial<Row>) => setRows((rs) => rs.map((r, j) => (j === i ? { ...r, ...patch } : r)));

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!valid) return;
    const spec = rows.map((r) => `${r.title.trim()}:${parseGnot(r.amount)}:${r.deadline}${r.unit}`).join(";");
    const ok = await send("Create project", {
      func: "CreateProject",
      args: [title.trim(), description, freelancer.trim(), spec, `${review}${reviewUnit}`, arbiter.trim()],
    });
    if (!ok) return;
    // The realm lists an address's projects newest first.
    const mine = await listProjects(me).catch(() => []);
    const created = mine.find((p) => p.client === me && p.title === title.trim());
    router.push(created ? `/app/p/${created.id}` : "/app");
  }

  return (
    <form onSubmit={submit} noValidate>
      <PageHeader
        title="New project"
        subtitle="Define the work and the payment for each milestone. The freelancer must accept these terms before you can fund anything."
      />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardBody className="space-y-5">
              <div>
                <Label htmlFor="title">Project title</Label>
                <Input id="title" value={title} maxLength={LIMITS.title} onChange={(e) => setTitle(e.target.value)} placeholder="Brand refresh for Kofi's Coffee" />
                <FieldError>{show("title")}</FieldError>
              </div>
              <div>
                <Label htmlFor="desc">Description</Label>
                <Textarea id="desc" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="Scope, deliverable formats, what 'done' means…" />
                <Hint>Everything you write here is public on chain. Do not include passwords, private links or personal data.</Hint>
                <FieldError>{show("description")}</FieldError>
              </div>
              <div>
                <Label htmlFor="freelancer">Freelancer address</Label>
                <Input id="freelancer" className="mono" value={freelancer} onChange={(e) => setFreelancer(e.target.value)} placeholder="g1…" spellCheck={false} />
                <Hint>Ask the freelancer for their Adena address. They will accept the terms from their own wallet.</Hint>
                <FieldError>{show("freelancer")}</FieldError>
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody>
              <div className="mb-4 flex items-center justify-between">
                <div>
                  <h3 className="font-semibold">Milestones</h3>
                  <p className="text-sm text-muted">Each one is funded and paid separately. Up to 10.</p>
                </div>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  disabled={rows.length >= LIMITS.milestones}
                  onClick={() => setRows((r) => [...r, { title: "", amount: "", deadline: "7", unit: "d" }])}
                >
                  <Plus className="h-4 w-4" /> Add
                </Button>
              </div>
              <div className="space-y-4">
                {rows.map((r, i) => (
                  <div key={i} className="rounded-xl border border-line p-4">
                    <div className="mb-3 flex items-center justify-between">
                      <span className="text-xs font-medium text-muted">Milestone {i + 1}</span>
                      {rows.length > 1 && (
                        <button type="button" aria-label="Remove milestone" className="text-muted hover:text-bad" onClick={() => setRows((rs) => rs.filter((_, j) => j !== i))}>
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-[1fr_130px_210px]">
                      <div>
                        <Label htmlFor={`t${i}`} className="text-xs">What is delivered</Label>
                        <Input id={`t${i}`} value={r.title} onChange={(e) => update(i, { title: e.target.value })} placeholder="Logo concepts" />
                        <FieldError>{show(`t${i}`)}</FieldError>
                      </div>
                      <div>
                        <Label htmlFor={`a${i}`} className="text-xs">Amount (GNOT)</Label>
                        <Input id={`a${i}`} inputMode="decimal" value={r.amount} onChange={(e) => update(i, { amount: e.target.value })} placeholder="5" />
                        <FieldError>{show(`a${i}`)}</FieldError>
                      </div>
                      <div>
                        <Label htmlFor={`d${i}`} className="text-xs">Time to deliver</Label>
                        <div className="flex gap-2">
                          <Input id={`d${i}`} inputMode="numeric" value={r.deadline} onChange={(e) => update(i, { deadline: e.target.value })} />
                          <Select value={r.unit} onChange={(e) => update(i, { unit: e.target.value as Unit })} aria-label="Unit" className="w-28 shrink-0">
                            <option value="d">days</option>
                            <option value="h">hours</option>
                            <option value="m">min</option>
                          </Select>
                        </div>
                        <FieldError>{show(`d${i}`)}</FieldError>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </CardBody>
          </Card>

          <Card>
            <CardBody className="grid grid-cols-1 gap-5 sm:grid-cols-2">
              <div>
                <Label htmlFor="review">Client review window</Label>
                <div className="flex gap-2">
                  <Input id="review" inputMode="numeric" value={review} onChange={(e) => setReview(e.target.value)} />
                  <Select value={reviewUnit} onChange={(e) => setReviewUnit(e.target.value as Unit)} aria-label="Unit">
                    <option value="d">days</option>
                    <option value="h">hours</option>
                    <option value="m">min</option>
                  </Select>
                </div>
                <Hint>If you do not approve, ask for changes or dispute within this time, the freelancer can claim payment.</Hint>
                <FieldError>{show("review")}</FieldError>
              </div>
              <div>
                <Label htmlFor="arbiter">Arbiter (optional)</Label>
                <Input id="arbiter" className="mono" value={arbiter} onChange={(e) => setArbiter(e.target.value)} placeholder="g1… a person you both trust" spellCheck={false} />
                <Hint>Can split disputed funds. Without one, disputes only end by mutual agreement.</Hint>
                <FieldError>{show("arbiter")}</FieldError>
              </div>
            </CardBody>
          </Card>
        </div>

        <div>
          <Card className="sticky top-24">
            <CardBody>
              <h3 className="font-semibold">Summary</h3>
              <dl className="mt-4 space-y-2 text-sm">
                {rows.map((r, i) => (
                  <div key={i} className="flex justify-between gap-3">
                    <dt className="truncate text-ink-soft">{r.title || `Milestone ${i + 1}`}</dt>
                    <dd className="tabular-nums">{parseGnot(r.amount) ? formatGnot(parseGnot(r.amount)!) : "—"}</dd>
                  </div>
                ))}
                <div className="flex justify-between border-t border-line pt-3 font-semibold">
                  <dt>Total</dt>
                  <dd className="tabular-nums">{formatGnot(totalUgnot)}</dd>
                </div>
              </dl>
              <div className="mt-5 flex gap-2 rounded-lg bg-canvas p-3 text-xs leading-relaxed text-ink-soft">
                <Info className="mt-0.5 h-4 w-4 shrink-0 text-muted" />
                Creating the project costs only a network fee. You fund each milestone separately after the freelancer accepts.
              </div>
              <Button type="submit" size="lg" className="mt-5 w-full" loading={busy === "CreateProject"}>
                Create project
              </Button>
              {touched && !valid && <p className="mt-2 text-center text-xs text-bad">Fix the highlighted fields first.</p>}
            </CardBody>
          </Card>
        </div>
      </div>
    </form>
  );
}
