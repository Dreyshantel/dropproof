"use client";

import { Check, Copy } from "lucide-react";
import { useState } from "react";
import { shortAddr } from "@/lib/format";
import { cn } from "@/lib/utils";

export function CopyButton({ value, label = "Copy", className }: { value: string; label?: string; className?: string }) {
  const [done, setDone] = useState(false);
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      className={cn("inline-flex h-6 w-6 items-center justify-center rounded-md text-muted hover:bg-black/5 hover:text-ink", className)}
      onClick={async () => {
        await navigator.clipboard.writeText(value);
        setDone(true);
        setTimeout(() => setDone(false), 1200);
      }}
    >
      {done ? <Check className="h-3.5 w-3.5 text-good" /> : <Copy className="h-3.5 w-3.5" />}
    </button>
  );
}

export function Address({ value, you, className }: { value: string; you?: boolean; className?: string }) {
  return (
    <span className={cn("inline-flex items-center gap-1", className)}>
      <span className="mono text-[13px]" title={value}>
        {shortAddr(value)}
      </span>
      {you && <span className="rounded bg-brand-soft px-1.5 text-[11px] font-medium text-brand-strong">you</span>}
      <CopyButton value={value} label="Copy address" />
    </span>
  );
}
