export const UGNOT_PER_GNOT = 1_000_000;

/** 1500000 -> "1.5 GNOT" */
export function formatGnot(ugnot: number, withUnit = true): string {
  const whole = Math.trunc(ugnot / UGNOT_PER_GNOT);
  const frac = Math.abs(ugnot % UGNOT_PER_GNOT);
  let s = whole.toLocaleString("en-US");
  if (frac) s += "." + String(frac).padStart(6, "0").replace(/0+$/, "");
  return withUnit ? `${s} GNOT` : s;
}

/** "1.5" -> 1500000, or null when not a valid positive amount with at most 6 decimals. */
export function parseGnot(input: string): number | null {
  const s = input.trim();
  if (!/^\d+(\.\d{1,6})?$/.test(s)) return null;
  const [w, f = ""] = s.split(".");
  const v = Number(w) * UGNOT_PER_GNOT + Number(f.padEnd(6, "0"));
  return Number.isSafeInteger(v) && v > 0 ? v : null;
}

export function shortAddr(a: string): string {
  return a.length > 14 ? `${a.slice(0, 8)}…${a.slice(-4)}` : a;
}

export function isAddress(a: string): boolean {
  return /^g1[0-9a-z]{38}$/.test(a.trim());
}

export function formatDuration(seconds: number): string {
  const d = Math.floor(seconds / 86400);
  const h = Math.floor((seconds % 86400) / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  if (d && !h) return `${d} day${d === 1 ? "" : "s"}`;
  if (d) return `${d}d ${h}h`;
  if (h && !m) return `${h} hour${h === 1 ? "" : "s"}`;
  if (h) return `${h}h ${m}m`;
  return `${m} min`;
}

export function formatDate(unix: number): string {
  if (!unix) return "—";
  return new Date(unix * 1000).toLocaleString(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/** "in 2 days", "3 hours ago" */
export function relative(unix: number, nowMs = Date.now()): string {
  const diff = unix * 1000 - nowMs;
  const abs = Math.abs(diff) / 1000;
  const rtf = new Intl.RelativeTimeFormat(undefined, { numeric: "auto" });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ["day", 86400],
    ["hour", 3600],
    ["minute", 60],
  ];
  for (const [unit, secs] of units) {
    if (abs >= secs) return rtf.format(Math.round(diff / 1000 / secs), unit);
  }
  return rtf.format(Math.round(diff / 1000), "second");
}

export function formatBytes(n: number): string {
  if (n < 1024) return `${n} B`;
  const units = ["KB", "MB", "GB", "TB"];
  let v = n / 1024;
  let i = 0;
  while (v >= 1024 && i < units.length - 1) {
    v /= 1024;
    i++;
  }
  return `${v.toFixed(v < 10 ? 1 : 0)} ${units[i]}`;
}
