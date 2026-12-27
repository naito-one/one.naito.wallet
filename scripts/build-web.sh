#!/usr/bin/env bash
# Build the web files of a commit in Docker, so that two machines get the same files
#
# scripts/build-web.sh <commit> <dev|prod> <directory>
#
# NATIVE=oss builds the files an app bundles instead, as in `pnpm generate`
# OFFLINE=1 fails on a package missing from pnpm's store instead of downloading it
set -euo pipefail

if [[ $# -ne 3 ]]; then
  echo 'Usage: scripts/build-web.sh <commit> <dev|prod> <directory>' >&2
  exit 2
fi
root=$(cd "$(dirname "$0")/.." && pwd)
commit=$(git -C "$root" rev-parse --verify "$1^{commit}")
app_env=$2
mkdir -p "$3"
out=$(cd "$3" && pwd)

# files of a previous build would mix with the new ones
if [[ -n $(ls -A "$out") ]]; then
  echo "$out isn't empty" >&2
  exit 2
fi

# node:26.13.0-bookworm. The build itself runs on the Node version of frontend/pnpm-lock.yaml
image=node@sha256:a546d3f8acd2af4382668a7e6acd3bc4418e6a27478373e3246f8162f5181509

# only the commit's files, so uncommitted changes can't reach the build
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
git -C "$root" archive "$commit" | tar --extract --directory "$work"

# pnpm links the packages from its store. Their scripts would run outside the container, so we skip them
# few connections at a time, because downloading every package at once can cut a VPN
(
  cd "$work/frontend"
  pnpm install --frozen-lockfile --ignore-scripts --network-concurrency 4 ${OFFLINE:+--offline}
)
modules=frontend/node_modules
mkdir -p "$work/$modules/.cache"

# Docker takes the value of a variable from our environment when we only give its name
env=(--env NATIVE)
for field in IBAN HOLDER STREET NUMBER POSTCODE CITY COUNTRY EMAIL; do
  env+=(--env "NUXT_PUBLIC_DEPOSIT_$field")
done

# the folder's path changes the names of the scripts, so it is always /build
# the packages are read-only, because they are the same files as in pnpm's store
docker run --rm \
  --network none \
  --user "$(id -u):$(id -g)" \
  --volume "$work:/build" \
  --volume "$work/$modules:/build/$modules:ro" \
  --tmpfs "/build/$modules/.cache:mode=1777" \
  --workdir /build/frontend \
  "${env[@]}" \
  --env HOME=/tmp \
  --env CI=1 \
  --env NUXT_TELEMETRY_DISABLED=1 \
  --env BUILD_ID="$commit" \
  --env SOURCE_DATE_EPOCH="$(git -C "$root" log -1 --format=%ct "$commit")" \
  "$image" bash -euo pipefail -c '
    export PATH="$PWD/node_modules/.bin:$PATH"
    nuxt prepare
    nuxt generate --envName "$1"
  ' build "$app_env"

cp -r "$work/frontend/.output/public/." "$out"
