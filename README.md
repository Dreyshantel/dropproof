# DropProof

**Deliver with confidence. Pay with proof.**

DropProof is milestone escrow for freelance work on [gno.land](https://gno.land).
The client locks GNOT per milestone in a Gno realm before work starts. The
freelancer records the SHA-256 fingerprint of each delivered file on chain.
The client approves and the realm pays the freelancer in the same
transaction. Both sides can later prove exactly which file was delivered and
when.

A matching hash proves the file is the one that was delivered. It does not
prove the work is good, and DropProof never pretends otherwise.

## Live on Onyx testnet

| | |
| --- | --- |
| Chain | `onyx-1` (gno.land testnet) |
| Realm | [`gno.land/r/g19wzjfk7e7xm8sl5k4qrtsv2hhzfljmu9jyukrr/dropproof`](https://onyx.testnets.gno.land/r/g19wzjfk7e7xm8sl5k4qrtsv2hhzfljmu9jyukrr/dropproof) |
| Deployed | 11 Dec 2026, block 1780533 |
| Web app | runs locally for now (see below); hosted URL to follow |

## How it works

1. The client creates a project: title, freelancer address, milestones with
   amounts and deadlines, a review window, and optionally an arbiter.
2. The freelancer accepts the terms on chain. From then on they are frozen.
3. The client funds a milestone by sending exactly its amount with the call.
4. The freelancer submits a deliverable: the browser hashes the file and the
   realm records the name, size, SHA-256 and a delivery reference.
5. The client checks the received file against the recorded hash, then
   approves (payment released), asks for changes, or opens a dispute.

Safety valves: the freelancer can claim payment if the client does not
respond within the review window; the client can take funds back if nothing
is delivered by the deadline; the freelancer can refund at any time. A
dispute freezes every timeout, and disputed funds move only by a split both
sides accept or by the arbiter both agreed to.

## Repository

| Path | What |
| --- | --- |
| `web/` | Next.js web app: dashboard, milestone actions, file verification |
| `realm/dropproof/` | The Gno realm (escrow, state, JSON reads, gnoweb pages) and its tests |
| `scripts/deploy.sh` | Deploys the realm to Onyx under your address namespace |
| `scripts/smoke.sh` | Runs one real journey on testnet with two keys |
| `spike/adena-check.html` | Checks Adena, GNOT-carrying calls and browser RPC reads |
| `docs/realm-design.md` | State model, functions, payment handling, security |
| `docs/architecture.md` | How the realm, wallet, RPC and browser fit together |
| `docs/deployment.md` | Deploying the realm and running or hosting the web app |
| `docs/testing.md` | Test strategy, cases and results |

## Run the web app

You need Node.js 20 or newer and the [Adena](https://adena.app) browser
extension with an account on the Onyx testnet (`onyx-1`).

```sh
cd web
npm install
npm run dev
```

Open http://localhost:3000. The app talks to the live realm above by default;
copy `web/.env.example` to `web/.env.local` to point it somewhere else.
Reading projects and verifying files needs no wallet. Creating, funding,
submitting and approving are signed in Adena and cost a small network fee.

## Run the tests

See [`realm/README.md`](realm/README.md). With gno v1.8.1 installed:

```sh
cd realm && gno test -v ./dropproof
```

## Deploy to Onyx testnet

```sh
./scripts/newkey.sh dp-deployer   # once; fund the printed address at https://faucet.gno.land
./scripts/deploy.sh dp-deployer   # prints the realm path
./scripts/smoke.sh gno.land/r/<address>/dropproof dp-client dp-freelancer
```

The scripts keep keys in their own keystore, `~/.gnokey-dropproof`
(override with `GNOKEY_HOME`), ask for passwords with a hidden prompt, and
work in Git Bash and MSYS2 on Windows. A deploy costs about 15 GNOT on
testnet, most of it the one-time storage fee for the realm's code.

## License

MIT
