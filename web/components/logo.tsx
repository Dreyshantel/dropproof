import Link from "next/link";

export function Logo({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="flex items-center gap-2 text-ink" aria-label="DropProof home">
      <svg width="26" height="26" viewBox="0 0 32 32" aria-hidden>
        <rect x="1" y="1" width="30" height="30" rx="9" fill="var(--color-brand)" />
        <path d="M16 7.5c-3.6 4.4-6 7.6-6 10.6a6 6 0 0 0 12 0c0-3-2.4-6.2-6-10.6Z" fill="#fff" />
        <path d="m13.4 18.4 1.9 1.9 3.6-3.8" fill="none" stroke="var(--color-brand)" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <span className="text-[17px] font-semibold tracking-tight">DropProof</span>
    </Link>
  );
}
