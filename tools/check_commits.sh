#!/bin/sh
# Every new commit must be authored and committed under the public identity of the project.
# Usage: tools/check_commits.sh <git range>
# Only hashes are printed: the log is public, and the wrong name must not end up in it.
set -eu
identity="Neyu703 <129206215+Neyu703@users.noreply.github.com>"
range=$1
# After a rewritten history the previous state no longer exists: then every commit is checked
git rev-parse -q --verify "${range%%..*}^{commit}" >/dev/null || range=${range##*..}
commits=$(git log --format="%h|%an <%ae>|%cn <%ce>" "$range")
wrong=$(printf '%s\n' "$commits" | awk -F'|' -v id="$identity" 'NF && ($2 != id || $3 != id) {print $1}')
if [ -n "$wrong" ]; then
  echo "Foreign author or committer on:" $wrong
  echo "Rebase with: git -c user.name=Neyu703 -c user.email=129206215+Neyu703@users.noreply.github.com rebase --force-rebase <base>"
  echo "Then push develop by fast-forward; do not merge with the GitHub button."
  exit 1
fi
