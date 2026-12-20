#!/usr/bin/env bash
# Fails when an old name or an old font appears in this folder outside scripts/rebrand-allowlist.txt.
# _to_delete/ (archived old files) is not searched.
# Plain bash and grep only.
set -u

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ALLOW="$ROOT/scripts/rebrand-allowlist.txt"
PATTERN='ucip|urbanwarden|urban warden|urban-warden|urban climate intelligence|on watch|pixel leaf|Pixelify|fonts\.googleapis|fonts\.gstatic|font-family:[^;]*\bInter\b'

cd "$ROOT" || exit 2
[ -f "$ALLOW" ] || { echo "missing $ALLOW" >&2; exit 2; }

# -I skips binary files (brand images, fonts, design.zip). .keep files are excluded by name.
hits="$(grep -rIniE "$PATTERN" . \
  --exclude-dir=node_modules --exclude-dir=.next --exclude-dir=.git --exclude-dir=_to_delete \
  --exclude='.keep' | sed 's#^\./##' | tr -d '\r')"

bad_lines=""
total=0
allowed_count=0
while IFS= read -r line; do
  [ -z "$line" ] && continue
  total=$((total + 1))
  file="${line%%:*}"
  rest="${line#*:}"
  text="${rest#*:}"
  allowed=0
  while IFS= read -r entry || [ -n "$entry" ]; do
    entry="${entry%$'\r'}"
    case "$entry" in '' | '#'*) continue ;; esac
    pfile="${entry%%:*}"
    ppat="${entry#*:}"
    # shellcheck disable=SC2254
    case "$file" in $pfile) ;; *) continue ;; esac
    if printf '%s\n' "$text" | grep -qiE -- "$ppat"; then
      allowed=1
      break
    fi
  done < "$ALLOW"
  if [ "$allowed" -eq 1 ]; then
    allowed_count=$((allowed_count + 1))
  else
    bad_lines+="$line"$'\n'
  fi
done <<< "$hits"

if [ -n "$bad_lines" ]; then
  echo "check-rebrand: hits that are not allowlisted:" >&2
  printf '%s' "$bad_lines" >&2
  echo "check-rebrand: FAIL ($total hits, $allowed_count allowlisted)" >&2
  exit 1
fi

echo "check-rebrand: OK ($total hits, all $allowed_count allowlisted)"
