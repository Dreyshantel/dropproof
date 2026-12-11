import { ShieldAlert, ShieldCheck } from "lucide-react";
import type { HashedFile } from "@/components/file-drop";
import { formatBytes, formatDate } from "@/lib/format";
import type { Submission } from "@/lib/types";

export function VerifyResult({ file, against }: { file: HashedFile; against: Submission }) {
  const match = file.sha256 === against.sha256;
  return (
    <div className={`rounded-xl border p-4 animate-in ${match ? "border-good/30 bg-good-soft" : "border-bad/30 bg-bad-soft"}`}>
      <div className={`flex items-center gap-2 font-semibold ${match ? "text-good" : "text-bad"}`}>
        {match ? <ShieldCheck className="h-5 w-5" /> : <ShieldAlert className="h-5 w-5" />}
        {match ? "Match: this is the delivered file" : "No match: this file differs from the delivery"}
      </div>
      <p className="mt-2 text-sm text-ink-soft">
        {match
          ? `“${file.name}” is byte-for-byte the file submitted as “${against.fileName}” at block ${against.height} (${formatDate(against.submittedAt)}). This confirms the file was not changed. It does not confirm the work meets your requirements.`
          : `“${file.name}” (${formatBytes(file.size)}) does not match “${against.fileName}” (${formatBytes(against.size)}) recorded at block ${against.height}. Even a one-byte change produces a different fingerprint.`}
      </p>
      <dl className="mt-3 grid gap-1 text-xs">
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-muted">Your file</dt>
          <dd className="mono break-all">{file.sha256}</dd>
        </div>
        <div className="flex gap-2">
          <dt className="w-20 shrink-0 text-muted">On chain</dt>
          <dd className="mono break-all">{against.sha256}</dd>
        </div>
      </dl>
    </div>
  );
}
