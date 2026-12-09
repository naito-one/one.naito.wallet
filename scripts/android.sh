#!/usr/bin/env bash
# Build the open debug APK in Docker, and install it on the phone adb is connected to
#
# scripts/android.sh         the app bundles its pages, and talks to the dev server
# scripts/android.sh --live  the app loads the pages from `NATIVE=open pnpm dev` and talks to `encore run`, both on this machine
set -euo pipefail

root=$(cd "$(dirname "$0")/.." && pwd)
# Gradle's downloads and the debug signing key, kept between builds so an APK installs over the last one
home=${XDG_CACHE_HOME:-$HOME/.cache}/naito-wallet-android
mkdir -p "$home"
live=
if [[ ${1:-} == --live ]]; then
  live=1
fi

cd "$root/frontend"
if [[ $live ]]; then
  # the app never shows the bundled pages, but `cap sync` needs some
  if [[ ! -f .output/public/index.html ]]; then
    mkdir -p .output/public
    echo '<!doctype html>' > .output/public/index.html
  fi
else
  NATIVE=open pnpm exec nuxt generate --envName dev
fi
LIVE_RELOAD=$live pnpm exec cap sync android

docker build -t naito-wallet-android -f "$root/scripts/android.Dockerfile" "$root/scripts"
docker run --rm \
  --user "$(id -u):$(id -g)" \
  -e HOME=/home/builder \
  -v "$home:/home/builder" \
  -v "$root:$root" \
  -w "$root/frontend/android" \
  naito-wallet-android ./gradlew --no-daemon assembleOpenDebug

adb install -r android/app/build/outputs/apk/open/debug/app-open-debug.apk
if [[ $live ]]; then
  adb reverse tcp:3000 tcp:3000
  adb reverse tcp:4000 tcp:4000
fi
