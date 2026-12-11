"use client";

import { Clock, ExternalLink, FileCheck2, Gavel, Scale } from "lucide-react";
import { useState } from "react";
import { CopyButton } from "@/components/address";
import { ConfirmButton } from "@/components/confirm-button";
import { FileDrop, type HashedFile } from "@/components/file-drop";
import { VerifyResult } from "@/components/verify-result";
import { MilestoneBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { FieldError, Hint, Input, Label, Textarea } from "@/components/ui/field";
import { latestSubmission } from "@/lib/actions";
import { formatBytes, formatDate, formatDuration, formatGnot, parseGnot, relative, shortAddr } from "@/lib/format";
import { useTx } from "@/lib/hooks";
import type { Milestone, Project, Role } from "@/lib/types";

type Props = { project: Project; milestone: Milestone; role: Role; me: string | null; now: number; onDone: () => void };
type Panel = null | "submit" | "changes" | "dispute" | "split" | "resolve" | "verify";

export function MilestoneCard({ project: p, milestone: m, role, me, now, onDone }: Props) {
  const { send, busy } = useTx();
  const [panel, setPanel] = useState<Panel>(null);
  const toggle = (x: Panel) => setPanel((cur) => (cur === x ? null : x));
  const sub = latestSubmission(m);
  const active = p.status === "active";
  const args = [p.id, m.index];
  const done = () => {
    setPanel(null);
    onDone();
  };

  const isClient = role === "client";
  const isFreelancer = role === "freelancer";
  const reviewOver = m.state === "submitted" && m.reviewEndsAt > 0 && now >= m.reviewEndsAt;
  const deadlinePassed = m.state === "funded" && m.dueAt > 0 && now >= m.dueAt;
  const d = m.dispute;

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-start gap-4 p-5">
        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-canvas text-sm font-semibold text-ink-soft">
          {m.index + 1}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold">{m.title}</h3>
            <MilestoneBadge state={m.state} />
          </div>
          <p className="mt-1 text-sm text-muted">{statusLine(m, now)}</p>
        </div>
        <div className="text-right">
          <div className="text-lg font-semibold tabular-nums">{formatGnot(m.amount)}</div>
          <div className="text-xs text-muted">{formatDuration(m.deadline)} to deliver</div>
        </div>
      </div>

      {sub && (
        <div className="mx-5 mb-4 rounded-xl border border-line bg-canvas p-4">
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <FileCheck2 className="h-4 w-4 text-brand" />
            <span className="font-medium">{sub.fileName}</span>
            <span className="text-muted">· {formatBytes(sub.size)} · block {sub.height} · {formatDate(sub.submittedAt)}</span>
            {m.submissions.length > 1 && <span className="text-xs text-muted">(version {m.submissions.length})</span>}
          </div>
          <div className="mt-2 flex items-center gap-1">
            <span className="text-xs text-muted">SHA-256</span>
            <code className="mono truncate text-xs text-ink-soft">{sub.sha256}</code>
            <CopyButton value={sub.sha256} label="Copy hash" />
          </div>
          {sub.reference && (
            <div className="mt-1.5 text-sm">
              {/^https?:\/\//.test(sub.reference) ? (
                <a href={sub.reference} target="_blank" rel="noreferrer noopener" className="inline-flex items-center gap-1 text-brand underline">
                  Get the file <ExternalLink className="h-3.5 w-3.5" />
                </a>
              ) : (
                <span className="text-ink-soft">Delivery reference: {sub.reference}</span>
              )}
            </div>
          )}
          {sub.note && <p className="mt-2 whitespace-pre-wrap text-sm text-ink-soft">“{sub.note}”</p>}
          <button className="mt-3 text-sm font-medium text-brand hover:underline" onClick={() => toggle("verify")}>
            {panel === "verify" ? "Hide verification" : "Verify a downloaded file against this record"}
          </button>
        </div>
      )}

      {d && m.state === "disputed" && (
        <div className="mx-5 mb-4 rounded-xl border border-bad/25 bg-bad-soft p-4 text-sm">
          <div className="flex items-center gap-2 font-medium text-bad">
            <Scale className="h-4 w-4" /> Disputed by {d.openedBy === p.client ? "the client" : "the freelancer"} {relative(d.openedAt)}
          </div>
          <p className="mt-1.5 text-ink-soft">“{d.reason}”</p>
          <p className="mt-2 text-ink-soft">
            {d.hasOffer
              ? `Offer on the table from ${d.offerBy === p.client ? "the client" : "the freelancer"}: ${formatGnot(d.offerToFreelancer)} to the freelancer, ${formatGnot(m.amount - d.offerToFreelancer)} back to the client.`
              : "No split proposed yet. Funds stay locked until both sides agree, the freelancer refunds, or the arbiter decides."}
          </p>
        </div>
      )}

      {active && renderActions()}

      {panel && panel !== "verify" && <div className="border-t border-line bg-canvas/60 p-5">{renderPanel()}</div>}
      {panel === "verify" && sub && (
        <div className="border-t border-line p-5">
          <VerifyPanel against={sub} />
        </div>
      )}
    </Card>
  );

  function renderActions() {
    const buttons: React.ReactNode[] = [];
    if (isClient && m.state === "pending")
      buttons.push(
        <ConfirmButton key="fund" loading={busy === "FundMilestone"} confirmText={`Send ${formatGnot(m.amount)} to escrow`}
          onConfirm={() => send("Fund milestone", { func: "FundMilestone", args, sendUgnot: m.amount }, done)}>
          Fund {formatGnot(m.amount)}
        </ConfirmButton>,
      );
    if (isFreelancer && m.state === "funded")
      buttons.push(<Button key="sub" onClick={() => toggle("submit")}>{m.submissions.length ? "Submit revised delivery" : "Submit delivery"}</Button>);
    if (isClient && m.state === "submitted") {
      buttons.push(
        <ConfirmButton key="ok" loading={busy === "Approve"} confirmText={`Release ${formatGnot(m.amount)} to freelancer`}
          onConfirm={() => send("Approve and pay", { func: "Approve", args }, done)}>
          Approve and pay
        </ConfirmButton>,
      );
      if (m.revisions < 3) buttons.push(<Button key="chg" variant="secondary" onClick={() => toggle("changes")}>Ask for changes ({3 - m.revisions} left)</Button>);
    }
    if (isFreelancer && reviewOver)
      buttons.push(
        <ConfirmButton key="claim" loading={busy === "ClaimAfterReview"} confirmText={`Claim ${formatGnot(m.amount)}`}
          onConfirm={() => send("Claim payment", { func: "ClaimAfterReview", args }, done)}>
          Claim payment
        </ConfirmButton>,
      );
    if (isClient && deadlinePassed)
      buttons.push(
        <ConfirmButton key="reclaim" variant="secondary" loading={busy === "ReclaimAfterDeadline"} confirmText={`Return ${formatGnot(m.amount)} to me`}
          onConfirm={() => send("Reclaim funds", { func: "ReclaimAfterDeadline", args }, done)}>
          Reclaim after deadline
        </ConfirmButton>,
      );
    if ((isClient || isFreelancer) && (m.state === "funded" || m.state === "submitted"))
      buttons.push(<Button key="disp" variant="ghost" onClick={() => toggle("dispute")}>Open dispute</Button>);
    if (m.state === "disputed" && (isClient || isFreelancer)) {
      if (d?.hasOffer && d.offerBy !== me)
        buttons.push(
          <ConfirmButton key="acc" loading={busy === "AcceptSplit"} confirmText="Confirm and pay both sides"
            onConfirm={() => send("Accept split", { func: "AcceptSplit", args: [...args, d.offerToFreelancer] }, done)}>
            Accept offer
          </ConfirmButton>,
        );
      buttons.push(<Button key="prop" variant="secondary" onClick={() => toggle("split")}>{d?.hasOffer ? "Counter-offer" : "Propose a split"}</Button>);
      if (d?.openedBy === me)
        buttons.push(
          <Button key="wd" variant="ghost" loading={busy === "WithdrawDispute"} onClick={() => send("Withdraw dispute", { func: "WithdrawDispute", args }, done)}>
            Withdraw dispute
          </Button>,
        );
    }
    if (role === "arbiter" && m.state === "disputed")
      buttons.push(<Button key="res" onClick={() => toggle("resolve")}><Gavel className="h-4 w-4" /> Decide</Button>);
    if (isFreelancer && (m.state === "funded" || m.state === "submitted" || m.state === "disputed"))
      buttons.push(
        <ConfirmButton key="ref" variant="ghost" loading={busy === "RefundClient"} confirmText={`Refund ${formatGnot(m.amount)} to client`}
          onConfirm={() => send("Refund client", { func: "RefundClient", args }, done)}>
          Refund client
        </ConfirmButton>,
      );
    if (!buttons.length) return null;
    return <div className="flex flex-wrap gap-2 border-t border-line px-5 py-4">{buttons}</div>;
  }

  function renderPanel() {
    switch (panel) {
      case "submit":
        return <SubmitForm busy={busy === "SubmitDeliverable"} onSubmit={(f, ref, note) => send("Submit delivery", { func: "SubmitDeliverable", args: [...args, f.name, f.sha256, f.size, ref, note] }, done)} />;
      case "changes":
        return <ReasonForm label="What needs to change?" cta="Send back for changes" busy={busy === "RequestChanges"}
          hint="The freelancer gets a fresh deadline. The money stays in escrow."
          onSubmit={(r) => send("Ask for changes", { func: "RequestChanges", args: [...args, r] }, done)} />;
      case "dispute":
        return <ReasonForm label="Why are you disputing this milestone?" cta="Open dispute" busy={busy === "OpenDispute"} danger
          hint="A dispute freezes the money and every timeout. It ends when both sides agree a split, the freelancer refunds, the arbiter decides, or you withdraw it."
          onSubmit={(r) => send("Open dispute", { func: "OpenDispute", args: [...args, r] }, done)} />;
      case "split":
        return <SplitForm amount={m.amount} cta="Propose split" busy={busy === "ProposeSplit"}
          onSubmit={(v) => send("Propose split", { func: "ProposeSplit", args: [...args, v] }, done)} />;
      case "resolve":
        return <SplitForm amount={m.amount} cta="Decide and pay out" busy={busy === "Resolve"}
          onSubmit={(v) => send("Arbiter decision", { func: "Resolve", args: [...args, v] }, done)} />;
      default:
        return null;
    }
  }
}

function statusLine(m: Milestone, now: number): string {
  switch (m.state) {
    case "pending":
      return "Waiting for the client to fund it.";
    case "funded":
      return m.dueAt > now ? `Funded. Delivery due ${relative(m.dueAt)}.` : `Funded. Delivery deadline passed ${relative(m.dueAt)}.`;
    case "submitted":
      return m.reviewEndsAt > now ? `Delivered. Client review ends ${relative(m.reviewEndsAt)}.` : `Delivered. Review window ended ${relative(m.reviewEndsAt)}.`;
    case "disputed":
      return "Frozen by a dispute. No timeout applies.";
    case "released":
      return `Paid ${formatGnot(m.toFreelancer)} to the freelancer ${relative(m.closedAt)}.`;
    case "refunded":
      return `Returned ${formatGnot(m.toClient)} to the client ${relative(m.closedAt)}.`;
    case "settled":
      return `Split: ${formatGnot(m.toFreelancer)} to the freelancer, ${formatGnot(m.toClient)} to the client.`;
  }
}

function SubmitForm({ busy, onSubmit }: { busy: boolean; onSubmit: (f: HashedFile, ref: string, note: string) => void }) {
  const [file, setFile] = useState<HashedFile | null>(null);
  const [ref, setRef] = useState("");
  const [note, setNote] = useState("");
  return (
    <div className="space-y-4">
      {file ? (
        <div className="rounded-xl border border-line bg-surface p-4 text-sm">
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium">{file.name}</span>
            <button className="text-xs text-muted underline" onClick={() => setFile(null)}>Choose another</button>
          </div>
          <div className="mt-1 text-xs text-muted">{formatBytes(file.size)}</div>
          <code className="mono mt-2 block break-all text-xs text-ink-soft">{file.sha256}</code>
        </div>
      ) : (
        <FileDrop label="Choose the deliverable file" onHashed={setFile} />
      )}
      <div>
        <Label htmlFor="ref">Where the client can get the file</Label>
        <Input id="ref" value={ref} maxLength={500} onChange={(e) => setRef(e.target.value)} placeholder="https://drive.google.com/… or WeTransfer link" />
        <Hint>Share the exact same file there. This link is public on chain, so use a link only the client should have.</Hint>
      </div>
      <div>
        <Label htmlFor="note">Note to the client (optional)</Label>
        <Textarea id="note" value={note} maxLength={1000} onChange={(e) => setNote(e.target.value)} className="min-h-16" />
      </div>
      <Button disabled={!file} loading={busy} onClick={() => file && onSubmit(file, ref.trim(), note)}>
        Record delivery on chain
      </Button>
    </div>
  );
}

function ReasonForm({ label, cta, hint, busy, danger, onSubmit }: { label: string; cta: string; hint: string; busy: boolean; danger?: boolean; onSubmit: (r: string) => void }) {
  const [reason, setReason] = useState("");
  const ok = reason.trim().length > 0 && reason.length <= 500;
  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="reason">{label}</Label>
        <Textarea id="reason" value={reason} maxLength={500} onChange={(e) => setReason(e.target.value)} className="min-h-20" />
        <Hint>{hint} The reason is public on chain.</Hint>
      </div>
      <Button variant={danger ? "danger" : "primary"} disabled={!ok} loading={busy} onClick={() => onSubmit(reason.trim())}>
        {cta}
      </Button>
    </div>
  );
}

function SplitForm({ amount, cta, busy, onSubmit }: { amount: number; cta: string; busy: boolean; onSubmit: (toFreelancer: number) => void }) {
  const [value, setValue] = useState("");
  const parsed = value.trim() === "0" ? 0 : parseGnot(value);
  const err = parsed === null && value ? "Enter an amount in GNOT." : parsed !== null && parsed > amount ? `At most ${formatGnot(amount)}.` : null;
  return (
    <div className="space-y-3">
      <div>
        <Label htmlFor="split">GNOT to the freelancer</Label>
        <Input id="split" inputMode="decimal" value={value} onChange={(e) => setValue(e.target.value)} placeholder={`0 to ${formatGnot(amount, false)}`} />
        <FieldError>{err}</FieldError>
        {parsed !== null && !err && (
          <Hint>
            {formatGnot(parsed)} to the freelancer, {formatGnot(amount - parsed)} back to the client.
          </Hint>
        )}
      </div>
      <Button disabled={parsed === null || !!err} loading={busy} onClick={() => parsed !== null && onSubmit(parsed)}>
        {cta}
      </Button>
    </div>
  );
}

function VerifyPanel({ against }: { against: NonNullable<ReturnType<typeof latestSubmission>> }) {
  const [file, setFile] = useState<HashedFile | null>(null);
  return (
    <div className="space-y-3">
      <FileDrop compact label="Drop the file you received" onHashed={setFile} />
      {file && <VerifyResult file={file} against={against} />}
      <p className="flex items-center gap-1.5 text-xs text-muted">
        <Clock className="h-3.5 w-3.5" /> Recorded by the freelancer at block {against.height}, {formatDate(against.submittedAt)}.
      </p>
    </div>
  );
}
