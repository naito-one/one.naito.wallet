# Debugging and measuring tools

Scripts for what the tests can't show: a real browser's back/forward cache and tabs, realistic wallets, and the Android app's speed on a phone.

## Browser debugging scripts

Four scripts in `scripts/` drive a real Chrome over the DevTools protocol, for the things a tab only does when it is frozen, restored or sharing a database with another tab. None of them runs automatically, and none is a test. Each takes `CHROME` for the browser binary and needs Node 22 or later for its global `WebSocket`; each one's own comment says what its output means.

```bash
# why a page can't be restored from the back/forward cache, with the reason behind DevTools' "Internal error"
node scripts/bfcache.mjs https://dev.wallet.naito.one/login

# what two tabs do when the one holding the database is frozen and then closed
cd frontend && pnpm generate --envName dev && cd ..
node scripts/serve-static.mjs frontend/.output/public 34180 &
node scripts/multitab.mjs http://localhost:34180/wallets/<id>/accounts

# what PGlite's own onLeaderChange announces, which `leaderEpoch` depends on
node scripts/pglite-leader.mjs
```

`bfcache.mjs` and `multitab.mjs` take an `INIT_SCRIPT` that runs in the page before anything else, which is how a suspect is ruled out — `window.Worker=function(){throw new Error('x')}` keeps PGlite out of the way, and tells an app-level problem from one in the local database. `serve-static.mjs` answers a client-side route with `200.html` and a 200, the way the backend does, because a 404 would keep every page out of the back/forward cache by itself.

## Test wallets

`frontend/scripts/demo-wallet.mjs` writes the wallet the app's demo wallets are made from, as a file to import, with options the app doesn't use, such as the dates it covers and how much the income and expenses are scaled. Run it from `frontend/` without arguments to see them:

```bash
node scripts/demo-wallet.mjs personal ~/personal.json --start 2023-11-16 --income 0.85
```

## Profiling on a phone

`scripts/device-perf/perf.mjs` measures the Android app on a phone over adb and the DevTools protocol: boot timings, the SQL a page runs, DevTools traces and the backend traffic. Running it without arguments lists its commands. It needs the APK from `scripts/android.sh --live` and a build of the app with the instrumentation in `scripts/device-perf/instrumentation.patch`, which exposes the app's own functions to it and marks the timings it reads. The patch is never committed:

```bash
git apply scripts/device-perf/instrumentation.patch
cd frontend && NUXT_SITE_URL=http://localhost:3000 NATIVE=oss pnpm exec nuxt generate && cd ..
node scripts/device-perf/perf.mjs serve &
node scripts/device-perf/perf.mjs setup 10000
node scripts/device-perf/perf.mjs cold 5
git apply -R scripts/device-perf/instrumentation.patch
```

Measure a generated build rather than `pnpm dev`, whose unbundled modules make every boot slower than a real one. `setup` signs up an account and gives it paid time in the local backend's database, since an account without paid time never syncs where payments are on.
