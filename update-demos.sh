#!/usr/bin/env bash
# Rebuilds the product demos from the sibling repositories into demo/.
# Usage: ./update-demos.sh [mealmate agendadeck lojadeck imobideck microtrade agent-platform]
set -euo pipefail
here="$(cd "$(dirname "$0")" && pwd)"

repo_of() {
  case "$1" in
    lojadeck) echo ecommerce ;;
    imobideck) echo "real estate" ;;
    mealmate | agendadeck | microtrade) echo "$1" ;;
    *) echo "unknown demo: $1" >&2; exit 1 ;;
  esac
}

[ $# -gt 0 ] || set -- mealmate agendadeck lojadeck imobideck microtrade agent-platform
for demo in "$@"; do
  if [ "$demo" = agent-platform ]; then
    src="$here/../agent-platform"
    make -C "$src" web-demo >/dev/null
  else
    src="$here/../$(repo_of "$demo")/frontend"
    (cd "$src" && npm test --silent >/dev/null && npm run build:demo --silent >/dev/null)
  fi
  rm -rf "${here:?}/demo/$demo"
  mkdir -p "$here/demo"
  cp -R "$src/dist-demo" "$here/demo/$demo"
  echo "demo/$demo updated"
done
