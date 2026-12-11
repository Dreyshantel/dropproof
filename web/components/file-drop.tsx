"use client";

import { FileUp, Loader2 } from "lucide-react";
import { useRef, useState } from "react";
import { formatBytes } from "@/lib/format";
import { MAX_HASH_BYTES, sha256File } from "@/lib/hash";
import { cn } from "@/lib/utils";

export type HashedFile = { name: string; size: number; sha256: string };

/** Lets the user pick or drop a file and hashes it locally. The file is never uploaded. */
export function FileDrop({ onHashed, label, compact }: { onHashed: (f: HashedFile) => void; label: string; compact?: boolean }) {
  const input = useRef<HTMLInputElement>(null);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function take(file: File | undefined) {
    if (!file) return;
    setError(null);
    if (file.size > MAX_HASH_BYTES) {
      setError(`That file is ${formatBytes(file.size)}. Files up to 1 GB can be hashed in the browser.`);
      return;
    }
    setBusy(file.name);
    try {
      const sha256 = await sha256File(file);
      onHashed({ name: file.name, size: file.size, sha256 });
    } catch {
      setError("Could not read that file.");
    } finally {
      setBusy(null);
      if (input.current) input.current.value = "";
    }
  }

  return (
    <div>
      <button
        type="button"
        onClick={() => input.current?.click()}
        onDragOver={(e) => {
          e.preventDefault();
          setOver(true);
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(e) => {
          e.preventDefault();
          setOver(false);
          void take(e.dataTransfer.files?.[0]);
        }}
        className={cn(
          "flex w-full flex-col items-center justify-center rounded-xl border border-dashed text-center transition-colors",
          compact ? "px-4 py-5" : "px-6 py-9",
          over ? "border-brand bg-brand-soft" : "border-line-strong bg-canvas hover:border-brand/60",
        )}
      >
        {busy ? <Loader2 className="h-5 w-5 animate-spin text-brand" /> : <FileUp className="h-5 w-5 text-muted" />}
        <span className="mt-2 text-sm font-medium">{busy ? `Hashing ${busy}…` : label}</span>
        <span className="mt-1 text-xs text-muted">Hashed on this device with SHA-256. The file is not uploaded.</span>
      </button>
      <input ref={input} type="file" className="hidden" onChange={(e) => void take(e.target.files?.[0])} />
      {error && <p className="mt-2 text-xs text-bad">{error}</p>}
    </div>
  );
}
