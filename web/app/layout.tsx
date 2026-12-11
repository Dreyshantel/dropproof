import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import { Toaster } from "sonner";
import { WalletProvider } from "@/components/wallet-provider";
import { config } from "@/lib/config";
import "./globals.css";

export const metadata: Metadata = {
  title: "DropProof · Deliver with confidence. Pay with proof.",
  description:
    "Milestone escrow for freelance work on gno.land. Clients lock payment per milestone, freelancers record a SHA-256 proof of every delivery, and the realm pays out on approval.",
  other: {
    // GnoConnect: lets gno-aware wallets and clients recognise this app.
    "gnoconnect:rpc": config.rpcUrl,
    "gnoconnect:chainid": config.chainId,
    "gnoconnect:txdomains": "auto",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`}>
      <body className="min-h-screen">
        <WalletProvider>{children}</WalletProvider>
        <Toaster position="bottom-right" richColors closeButton />
      </body>
    </html>
  );
}
