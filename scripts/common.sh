# Shared settings for the DropProof scripts. Sourced, not run.
#
# Keys live in their own keystore folder, separate from gnokey's default
# one, so a problem with the default store cannot block a deploy:
#   GNOKEY_HOME   keystore folder (default: ~/.gnokey-dropproof)
#
# Password handling: the scripts ask for a key's password once with a hidden
# prompt and hand it to gnokey on stdin (-insecure-password-stdin). It never
# leaves your computer and is not written anywhere. This also avoids the
# console problems gnokey's own prompt has in Git Bash / MSYS2 terminals.

KEYHOME="${GNOKEY_HOME:-$HOME/.gnokey-dropproof}"
mkdir -p "$KEYHOME"
# Native Windows gnokey.exe needs a Windows path, not an MSYS one.
if command -v cygpath >/dev/null 2>&1; then
  KEYHOME="$(cygpath -m "$KEYHOME")"
fi

gk() { gnokey "$@"; }

key_addr() { # key_addr <name>
  gk list -home "$KEYHOME" </dev/null | awk -v k="$1" '$2==k {for(i=1;i<=NF;i++) if ($i=="addr:") {print $(i+1)}}'
}

ask_password() { # ask_password <name> ; sets PW
  local pw
  read -rs -p "Password for key '$1': " pw
  echo >&2
  PW="$pw"
}

# with_password <name> gnokey-args... : runs a signing gnokey command.
with_password() {
  local name="$1"; shift
  if [[ -z "${PW_FOR:-}" || "$PW_FOR" != "$name" ]]; then
    ask_password "$name"
    PW_FOR="$name"
  fi
  printf '%s\n' "$PW" | gk "$@" -home "$KEYHOME" -insecure-password-stdin "$name"
}
