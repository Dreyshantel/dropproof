"use client";

import { Search } from "lucide-react";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useRef, useState } from "react";
import { AppShell, PageHeader } from "@/components/app-shell";
import { FileDrop, type HashedFile } from "@/components/file-drop";
import { VerifyResult } from "@/components/verify-result";
import { MilestoneBadge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input, Label } from "@/components/ui/field";
import { formatBytes, formatDate } from "@/lib/format";
import { getProject } from "@/lib/rpc";
import type { Project } from "@/lib/types";
import { cn } from "@/lib/utils";

export default function VerifyPage() {
  return (
    <AppShell requireWallet={false}>
      <Suspense>
        <Verify />
      </Suspense>
    </AppShell>
  );
}

function Verify() {
  const params = useSearchParams();
  const [idText, setIdText] = useState(params.get("project") ?? "");
  const [project, setProject] = useState<Project | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [pick, setPick] = useState<{ m: number; s: number } | null>(null);
  const [file, setFile] = useState<HashedFile | null>(null);
  const autoLoaded = useRef(false);

  // A link like /verify?project=3 looks the project up straight away.
  useEffect(() => {
    if (autoLoaded.current || !params.get("project")) return;
    autoLoaded.current = true;
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function load(e?: React.FormEvent) {
    e?.preventDefault();
    const id = Number(idText);
    setError(null);
    setProject(null);
    setPick(null);
    setFile(null);
    if (!Number.isInteger(id) || id < 1) {
      setError("Enter a project number, like 3.");
      return;
    }
    setLoading(true);
    try {
      const p = await getProject(id);
      if (!p) setError(`Project #${id} does not exist.`);
      else {
        setProject(p);
        const withSubs = p.milestones.filter((m) => m.submissions.length);
        if (withSubs.length) {
          const m = withSubs[withSubs.length - 1];
          setPick({ m: m.index, s: m.submissions.length - 1 });
        }
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not load the project.");
    } finally {
      setLoading(false);
    }
  }

  const chosen = project && pick ? project.milestones[pick.m].submissions[pick.s] : null;

  return (
    <div className="mx-auto max-w-2xl">
      <PageHeader
        title="Verify a delivered file"
        subtitle="Check that a file is exactly the one recorded on chain. Anyone can do this; no wallet needed, and the file never leaves your device."
      />
      <Card className="p-5">
        <form onSubmit={load} className="flex items-end gap-3">
          <div className="flex-1">
            <Label htmlFor="pid">Project number</Label>
            <Input id="pid" inputMode="numeric" value={idText} onChange={(e) => setIdText(e.target.value)} placeholder="e.g. 3" />
          </div>
          <Button type="submit" loading={loading}>
            <Search className="h-4 w-4" /> Look up
          </Button>
        </form>
        {error && <p className="mt-3 text-sm text-bad">{error}</p>}
      </Card>

      {project && (
        <Card className="mt-6 p-5 animate-in">
          <h2 className="font-semibold">{project.title}</h2>
          <p className="text-sm text-muted">Choose the delivery to check against.</p>
          <div className="mt-4 space-y-2">
            {project.milestones.every((m) => !m.submissions.length) && <p className="text-sm text-muted">Nothing has been delivered on this project yet.</p>}
            {project.milestones.flatMap((m) =>
              m.submissions.map((s, si) => {
                const on = pick?.m === m.index && pick?.s === si;
                return (
                  <button
                    key={`${m.index}-${si}`}
                    onClick={() => {
                      setPick({ m: m.index, s: si });
                      setFile(null);
                    }}
                    className={cn(
                      "flex w-full items-center gap-3 rounded-xl border p-3 text-left text-sm transition-colors",
                      on ? "border-brand bg-brand-soft/60" : "border-line hover:bg-canvas",
                    )}
                  >
                    <span className="flex-1">
                      <span className="font-medium">{s.fileName}</span>
                      <span className="block text-xs text-muted">
                        Milestone {m.index + 1}: {m.title} · version {si + 1} · {formatBytes(s.size)} · {formatDate(s.submittedAt)}
                      </span>
                    </span>
                    {si === m.submissions.length - 1 && <MilestoneBadge state={m.state} />}
                  </button>
                );
              }),
            )}
          </div>
          {chosen && (
            <div className="mt-5 space-y-3">
              <FileDrop label="Drop the file you received" onHashed={setFile} />
              {file && <VerifyResult file={file} against={chosen} />}
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
