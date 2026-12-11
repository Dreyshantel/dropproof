# Testing

## Strategy

1. **Unit tests** (`realm/dropproof/util_test.gno`) for the pure helpers:
   milestone parsing, durations, hash normalisation, text validation, JSON
   string escaping and GNOT formatting.
2. **Filetests** (`realm/dropproof/filetests/`) for whole journeys. Each
   switches the calling user with `testing.SetRealm(testing.NewUserRealm(...))`,
   simulates coins sent with a call with `testing.SetOriginSend` and
   `testing.IssueCoins`, moves block time with `testing.SetContext`, and
   checks real balances paid by the realm's banker. After every money
   movement, `checkBooks` asserts the realm's balance equals `TotalHeld()`.
3. **Testnet smoke test** (`scripts/smoke.sh`): one real journey on Onyx with
   two funded keys: create, accept, fund, submit, compare the on-chain hash
   with a local file, approve.
4. **Web app checks**: `npm run build` (type check and production build),
   and every page driven in a headless browser against a local chain seeded
   with projects in each state, on desktop and phone widths.
5. **Manual end-to-end** through the web app with two Adena accounts on Onyx.

## Test cases

| File | Covers |
| --- | --- |
| `z1_happy_path` | propose → accept → fund (exact amount) → submit (upper-case hash normalised) → approve → second milestone → `completed`; no double approval; JSON content; per-address lists; stats |
| `z2_timeouts_and_changes` | request changes (reason required) resets the deadline; review-window claim exactly at the boundary, freelancer only; deadline reclaim, client only; no reclaim once submitted; voluntary refund; 3-revision cap |
| `z3_disputes` | strangers cannot dispute; disputes block claim, approve and reclaim; split bounds; own offer cannot be accepted; counter-offer replaces offer; stale amount rejected; split pays both sides; arbiter only, only when disputed; withdrawal by opener only, with fresh review window; refund during dispute; no arbiter means funds stay locked |
| `z4_rejections` | same-party and invalid addresses; title, description, review window and milestone validation; accept, cancel and unknown project rules; funding by non-client, wrong amount (±1, wrong denom, extra coin, none), unknown milestone, from a code realm, twice; submission by non-freelancer, wrong state, bad hash, name, size, reference; every payout by the wrong caller; actions on final or unfunded milestones; declined project; quotes and newlines in JSON and Markdown; Render routes |

## Results

Run on 2026-12-10 with gno v1.8.1 (the commit Onyx runs):

```
$ gno test -v ./dropproof
--- PASS: TestParseMilestones
--- PASS: TestParseMilestonesRejects
--- PASS: TestParseDuration
--- PASS: TestNormalizeHash
--- PASS: TestMustTextRejectsControlCharacters
--- PASS: TestQuote
--- PASS: TestFormatGNOT
--- PASS: ./dropproof/z1_happy_path_filetest.gno
--- PASS: ./dropproof/z2_timeouts_and_changes_filetest.gno
--- PASS: ./dropproof/z3_disputes_filetest.gno
--- PASS: ./dropproof/z4_rejections_filetest.gno
ok      ./dropproof
```

Local chain run, 2026-12-10, `gnodev` built from v1.8.1, using the real
scripts (`scripts/deploy.sh` then `scripts/smoke.sh`):

| Step | Gas used | Tx cost (ugnot) |
| --- | --- | --- |
| Deploy realm (`addpkg`) | 62,697,245 | 19,234,900 incl. 9,234,900 storage fee (fee bid since lowered) |
| `CreateProject` | 8,848,903 | 3,349,300 |
| `AcceptProject` | 6,089,870 | 2,197,700 |
| `FundMilestone` with `send` | 7,521,771 | 2,210,600 |
| `SubmitDeliverable` | 8,944,692 | 2,419,800 |
| `Approve` | 8,170,890 | 2,379,800 |

The local file's SHA-256 matched the hash read back from the chain, the
milestone ended `released`, and the project JSON read over raw JSON-RPC
`abci_query` (the same request the browser makes) parsed correctly.

Onyx testnet: realm deployed 2026-12-11 at block 1780533 with
`scripts/deploy.sh`; the package reached status `live` and its gnoweb page
renders. The two-account smoke test and the web app journey on Onyx are
still to run.

## Known limitations

- Filetests simulate payments; the real `send` path is proven only by the
  testnet smoke test and the Adena check.
- Gas figures from filetests are not chain gas; `smoke.sh` uses generous
  limits until real numbers are measured.
- `ListProjectsJSON` returns every project of an address in one response;
  fine for the hackathon, needs paging for heavy users.
