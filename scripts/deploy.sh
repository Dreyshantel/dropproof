#!/usr/bin/env bash
# Deploy the DropProof realm to a gno.land network.
#
#   ./scripts/deploy.sh <gnokey-key-name> [chain-id] [remote]
#
# The realm goes under the deployer's address namespace,
# gno.land/r/<g1 address>/dropproof, which needs no name registration on
# Onyx. The sources use gno.land/r/tavern/dropproof as a placeholder; this
# script rewrites it in a temporary copy and never edits your files.
#
# Optional environment variables:
#   NAME=dropproof_v2   deploy under another package name (realms are
#                       immutable, so a fix ships under a new path)
#   GNOKEY_HOME=<dir>   keystore folder (default ~/.gnokey-dropproof, see
#                       scripts/common.sh); create keys with scripts/newkey.sh
#   GAS_FEE, GAS_WANTED override the defaults below
set -euo pipefail

KEY="${1:?usage: deploy.sh <key-name> [chain-id] [remote]}"
CHAIN_ID="${2:-onyx-1}"
REMOTE="${3:-https://rpc.onyx.testnets.gno.land:443}"
NAME="${NAME:-dropproof}"
GAS_FEE="${GAS_FEE:-5000000ugnot}"
GAS_WANTED="${GAS_WANTED:-100000000}"

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
source "$ROOT/scripts/common.sh"
ADDR="$(key_addr "$KEY")"
if [[ ! "$ADDR" =~ ^g1[0-9a-z]{38}$ ]]; then
  echo "could not find key '$KEY' in $KEYHOME (create it with: ./scripts/newkey.sh $KEY)" >&2
  exit 1
fi
PKG="gno.land/r/$ADDR/$NAME"
echo "Deploying $PKG on $CHAIN_ID ($REMOTE)"

BUILD="$(mktemp -d)"
trap 'rm -rf "$BUILD"' EXIT
cp -r "$ROOT/realm/dropproof" "$BUILD/pkg"
# Tests are not needed on chain.
rm -rf "$BUILD/pkg/filetests" "$BUILD/pkg"/*_test.gno
# Rewrite the placeholder module path.
grep -rl "gno.land/r/tavern/dropproof" "$BUILD/pkg" | xargs sed -i.bak "s#gno.land/r/tavern/dropproof#$PKG#g"
find "$BUILD/pkg" -name '*.bak' -delete

PKGDIR="$BUILD/pkg"
command -v cygpath >/dev/null 2>&1 && PKGDIR="$(cygpath -m "$PKGDIR")"

with_password "$KEY" maketx addpkg \
  -pkgpath "$PKG" \
  -pkgdir "$PKGDIR" \
  -gas-fee "$GAS_FEE" \
  -gas-wanted "$GAS_WANTED" \
  -chainid "$CHAIN_ID" \
  -remote "$REMOTE" \
  -broadcast

# New packages on Onyx start "inert" until the approvals oracle enables them.
for i in $(seq 1 30); do
  status="$(gk query vm/qpkgmeta_json -data "$PKG" -remote "$REMOTE" </dev/null 2>/dev/null | grep -o '"status":"[a-z]*"' || true)"
  echo "    $status"
  [[ "$status" == *live* ]] && break
  sleep 4
done

echo
echo "Done."
echo "  Realm path: $PKG"
echo "  Page:       https://onyx.testnets.gno.land/r/$ADDR/$NAME"
echo "  Set NEXT_PUBLIC_REALM_PATH=$PKG in web/.env.local"
