import { ArrowRight, FileCheck2, Lock, Scale, ShieldCheck } from "lucide-react";
import Link from "next/link";
import { Logo } from "@/components/logo";
import { LiveStats } from "@/components/live-stats";
import { buttonVariants } from "@/components/ui/button";
import { config, gnowebLink, sourceLink } from "@/lib/config";
import { cn } from "@/lib/utils";

const steps = [
  {
    icon: Lock,
    title: "Client locks the payment",
    body: "Each milestone is funded into the DropProof realm before work starts. Nobody, including us, can take it out except by the rules below.",
  },
  {
    icon: FileCheck2,
    title: "Freelancer delivers with proof",
    body: "Your browser computes the file's SHA-256 fingerprint. Only the fingerprint goes on chain, with a timestamp and block height. The file stays private.",
  },
  {
    icon: ShieldCheck,
    title: "Client verifies and approves",
    body: "Drop the received file in to confirm it is exactly what was submitted, then approve. The realm pays the freelancer in the same transaction.",
  },
  {
    icon: Scale,
    title: "Fair rules if things go quiet",
    body: "No answer within the review window? The freelancer can claim. No delivery by the deadline? The client gets the money back. Disputes freeze both.",
  },
];

export default function Landing() {
  return (
    <div className="min-h-screen">
      <header className="mx-auto flex h-16 max-w-6xl items-center px-5">
        <Logo />
        <nav className="ml-auto flex items-center gap-2">
          <Link href="/verify" className={cn(buttonVariants({ variant: "ghost", size: "sm" }), "hidden sm:inline-flex")}>
            Verify a file
          </Link>
          <Link href="/app" className={buttonVariants({ size: "sm" })}>
            Open app
          </Link>
        </nav>
      </header>

      <section className="mx-auto max-w-6xl px-5 pb-16 pt-14 md:pt-24">
        <div className="max-w-3xl animate-in">
          <p className="mb-5 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-xs text-ink-soft">
            <span className="h-1.5 w-1.5 rounded-full bg-good" /> Live on the gno.land {config.chainId} testnet
          </p>
          <h1 className="text-4xl font-semibold leading-[1.08] tracking-tight md:text-6xl">
            Deliver with confidence.
            <br />
            <span className="text-brand">Pay with proof.</span>
          </h1>
          <p className="mt-6 max-w-2xl text-lg leading-relaxed text-ink-soft">
            DropProof is milestone escrow for freelance work. The client&apos;s payment is locked on chain before you start, every
            delivery gets a tamper-proof fingerprint, and money moves only by rules both sides agreed to.
          </p>
          <div className="mt-9 flex flex-wrap gap-3">
            <Link href="/app/new" className={buttonVariants({ size: "lg" })}>
              Start a project <ArrowRight className="h-4 w-4" />
            </Link>
            <Link href="/app" className={buttonVariants({ size: "lg", variant: "secondary" })}>
              Go to dashboard
            </Link>
          </div>
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto grid max-w-6xl gap-px bg-line md:grid-cols-4">
          {steps.map((s, i) => (
            <div key={s.title} className="bg-surface p-6 md:p-7">
              <div className="flex items-center gap-3">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-soft text-brand">
                  <s.icon className="h-[18px] w-[18px]" />
                </span>
                <span className="text-xs font-medium text-muted">Step {i + 1}</span>
              </div>
              <h3 className="mt-4 font-semibold">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-ink-soft">{s.body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mx-auto grid max-w-6xl gap-10 px-5 py-16 md:grid-cols-2 md:py-20">
        <div>
          <h2 className="text-2xl font-semibold tracking-tight">What the proof proves, and what it doesn&apos;t</h2>
          <p className="mt-4 leading-relaxed text-ink-soft">
            A matching SHA-256 hash proves the file you hold is byte-for-byte the one the freelancer submitted, and when. That ends
            arguments about <em>whether</em> and <em>what</em> was delivered.
          </p>
          <p className="mt-3 leading-relaxed text-ink-soft">
            It cannot prove the work is good. That judgement stays with the client, and if the two sides disagree, a dispute freezes
            the money until they agree a split or the arbiter they both named decides.
          </p>
        </div>
        <LiveStats />
      </section>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center gap-x-6 gap-y-2 px-5 py-8 text-sm text-muted">
          <span>DropProof · built on gno.land</span>
          <a className="hover:text-ink" href={gnowebLink()} target="_blank" rel="noreferrer">
            Realm on gnoweb
          </a>
          <a className="hover:text-ink" href={sourceLink()} target="_blank" rel="noreferrer">
            On-chain source
          </a>
          <a className="hover:text-ink" href="https://github.com/Dreyshantel/dropproof" target="_blank" rel="noreferrer">
            GitHub
          </a>
          <span className="mono ml-auto min-w-0 max-w-full break-all text-xs">{config.realmPath}</span>
        </div>
      </footer>
    </div>
  );
}
