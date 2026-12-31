#!/bin/sh
# Stops a commit that gives the code more access or weakens its checks, until a person has read it.
set -eu
cd "$(git rev-parse --show-toplevel)"
[ "${BLOOD_FENCE:-}" = reviewed ] && exit 0

changes=$(git diff --cached -U0 --no-color -- '*.blood' | grep -E '^[-+]' | grep -vE '^(\+\+\+|---) ' || true)
found=$(printf '%s\n' "$changes" | grep -E \
  -e '^[-+].*(caps:|test_caps:|toolchain:|ffi:|allow_ffi|allow_callbacks|Grant \{|Dep \{|std\.Unsafe)' \
  -e '^\+.*@skip' \
  -e '^-.*(requires |ensures |@budget|test "|assert )' || true)
scripts=$(git diff --cached --name-only -- gate.sh fence.sh .github/workflows)

if [ -n "$found$scripts" ]; then
  echo 'fence: these changes need a person to review them' >&2
  [ -z "$found" ] || printf '%s\n' "$found" >&2
  [ -z "$scripts" ] || printf '%s\n' "$scripts" >&2
  echo 'Reviewed them? Commit again with BLOOD_FENCE=reviewed.' >&2
  exit 1
fi
