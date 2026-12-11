# Architecture

DropProof has two parts and no server of its own:

```
 browser (Next.js app)                        gno.land chain (onyx-1)
 ┌───────────────────────────┐   JSON-RPC    ┌──────────────────────────────┐
 │ pages, forms, SHA-256      │──abci_query─▶│ realm r/<addr>/dropproof      │
 │ (crypto.subtle, local)     │  vm/qeval     │  state: projects, milestones │
 │                            │               │  escrow: realm's own banker  │
 │ Adena extension (window.   │──signed tx──▶│  reads: *JSON() functions    │
 │ adena) signs vm/m_call     │  DoContract   │  gnoweb pages: Render()      │
 └───────────────────────────┘               └──────────────────────────────┘
```

## Realm

All rules and all money live in one realm, `realm/dropproof`. It holds every
funded milestone in its own account and pays out with the realm banker. The
web app cannot move money; it only asks the user's wallet to call the realm.
See [realm-design.md](realm-design.md) for the state model and every function.

## Reads

The app reads state by evaluating realm functions over the chain's JSON-RPC
(`abci_query` on path `vm/qeval`), for example
`gno.land/r/.../dropproof.GetProjectJSON(2)`. The realm builds the JSON
itself (`views.gno`), so the app needs no indexer. Reads are free, need no
wallet, and refresh every few seconds on open pages. Code: `web/lib/rpc.ts`.

## Writes

Every action is one `vm/m_call` message signed in Adena through
`window.adena.DoContract`. Funding a milestone sends the exact amount with
the call (`send: "<n>ugnot"`); the realm rejects any other amount. The app
shows the realm's own error text when a call fails and only reports success
after the chain accepts the transaction. Code: `web/lib/adena.ts`,
`web/lib/tx.ts`.

## Files and proofs

Files never touch the chain or any DropProof server. The browser computes the
SHA-256 with `crypto.subtle` and the freelancer records the hash, file name,
size and a delivery reference (for example a shared-drive link). Anyone can
later drop a file on `/verify` and compare it with the recorded hash. A
match proves the file is the delivered one; it says nothing about quality.

## Web app layout

| Path | Page |
| --- | --- |
| `/` | Landing page with live realm stats |
| `/app` | Dashboard: your projects as client, freelancer or arbiter |
| `/app/new` | Create a project with milestones |
| `/app/p/[id]` | Project: milestone cards with the actions your role allows |
| `/app/activity` | Recent on-chain events across your projects |
| `/app/settings` | Network, realm and wallet details |
| `/verify` | Public file verification, no wallet needed |

Configuration is five public `NEXT_PUBLIC_*` values (`web/.env.example`). The
app holds no secrets and no keys.
