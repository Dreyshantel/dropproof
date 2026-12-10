#!/usr/bin/env bash
# Create a new gnokey key in the DropProof keystore.
#
#   ./scripts/newkey.sh <name>             create a new key
#   ./scripts/newkey.sh <name> --recover   restore a key from its 24 words
#
# Asks for a password twice (hidden), creates the key and prints its address
# and its 24-word recovery phrase. Write the phrase down offline: it is shown
# only once and is the only way to recover the key. Never paste it anywhere.
# With --recover, the phrase is typed at a hidden prompt instead.
set -euo pipefail
NAME="${1:?usage: newkey.sh <name> [--recover]}"
RECOVER="${2:-}"
source "$(dirname "$0")/common.sh"

if [[ -n "$(key_addr "$NAME")" ]]; then
  echo "Key '$NAME' already exists: $(key_addr "$NAME")"
  exit 0
fi
read -rs -p "New password for '$NAME': " p1; echo
read -rs -p "Repeat password: " p2; echo
[[ "$p1" == "$p2" ]] || { echo "Passwords differ." >&2; exit 1; }
[[ ${#p1} -ge 8 ]] || { echo "Use at least 8 characters." >&2; exit 1; }
if [[ "$RECOVER" == "--recover" ]]; then
  read -rs -p "Recovery phrase (24 words, hidden): " words; echo
  words="$(echo "$words" | tr -s ' ' | sed 's/^ //; s/ $//')"
  printf '%s\n%s\n%s\n' "$words" "$p1" "$p1" | gk add -recover -home "$KEYHOME" -insecure-password-stdin "$NAME" >/dev/null
  unset words
else
  printf '%s\n%s\n' "$p1" "$p1" | gk add -home "$KEYHOME" -insecure-password-stdin "$NAME"
fi
echo
echo "Keystore: $KEYHOME"
echo "Address:  $(key_addr "$NAME")"
echo "Fund it at https://faucet.gno.land (Onyx)."
