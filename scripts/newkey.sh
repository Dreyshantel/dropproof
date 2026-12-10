#!/usr/bin/env bash
# Create a new gnokey key in the DropProof keystore.
#
#   ./scripts/newkey.sh <name>
#
# Asks for a password twice (hidden), creates the key and prints its address
# and its 24-word recovery phrase. Write the phrase down offline: it is shown
# only once and is the only way to recover the key. Never paste it anywhere.
set -euo pipefail
NAME="${1:?usage: newkey.sh <name>}"
source "$(dirname "$0")/common.sh"

if [[ -n "$(key_addr "$NAME")" ]]; then
  echo "Key '$NAME' already exists: $(key_addr "$NAME")"
  exit 0
fi
read -rs -p "New password for '$NAME': " p1; echo
read -rs -p "Repeat password: " p2; echo
[[ "$p1" == "$p2" ]] || { echo "Passwords differ." >&2; exit 1; }
[[ ${#p1} -ge 8 ]] || { echo "Use at least 8 characters." >&2; exit 1; }
printf '%s\n%s\n' "$p1" "$p1" | gk add -home "$KEYHOME" -insecure-password-stdin "$NAME"
echo
echo "Keystore: $KEYHOME"
echo "Address:  $(key_addr "$NAME")"
echo "Fund it at https://faucet.gno.land (Onyx)."
