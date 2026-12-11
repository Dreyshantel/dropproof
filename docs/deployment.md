# Deployment

## Current deployment

| | |
| --- | --- |
| Chain | `onyx-1`, RPC `https://rpc.onyx.testnets.gno.land:443` |
| Realm | `gno.land/r/g19wzjfk7e7xm8sl5k4qrtsv2hhzfljmu9jyukrr/dropproof` |
| Block | 1780533 (11 Dec 2026), status `live` |
| Source on chain | https://onyx.testnets.gno.land/r/g19wzjfk7e7xm8sl5k4qrtsv2hhzfljmu9jyukrr/dropproof$source |

## Deploy the realm

Needs `gnokey` built from gno v1.8.1 and a key with about 15 GNOT
(faucet: https://faucet.gno.land).

```sh
./scripts/newkey.sh dp-deployer            # or: ./scripts/newkey.sh name --recover
./scripts/deploy.sh dp-deployer            # defaults: onyx-1 and the Onyx RPC
```

`deploy.sh` copies the realm to a temporary folder, drops the tests, rewrites
the placeholder path `gno.land/r/tavern/dropproof` to
`gno.land/r/<your address>/dropproof`, sends `addpkg`, and waits until the
package is `live`. New packages on Onyx start `inert` for a few seconds.

Check it end to end with two funded keys:

```sh
./scripts/smoke.sh gno.land/r/<address>/dropproof dp-client dp-freelancer
```

## Run the web app

```sh
cd web
npm install
npm run dev          # http://localhost:3000
```

To use another realm or chain, copy `.env.example` to `.env.local` and edit
it. `.env.local` is ignored by git; all values in it are public anyway.

## Host the web app

The app is a standard Next.js app with no server-side secrets, so any
Next.js host works. On Vercel: import the repository, set the root directory
to `web`, add the `NEXT_PUBLIC_*` values from `.env.example`, and deploy.
