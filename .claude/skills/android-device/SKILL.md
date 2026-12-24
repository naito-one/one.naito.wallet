---
name: android-device
description: Test, debug and measure the Android app on Gandalf's phone over adb — reproduce a bug, check which events the WebView fires, see a fix work, switch apps, freeze the page, toggle the network, grant permissions, take screenshots, and profile boot timings, SQL, traces and backend traffic with the harness in scripts/device-perf/. Use when asked to test or debug something on the phone or in the Android app, to check a fix on a device, or to profile, measure or speed up the mobile app.
---

# Testing and measuring on the phone

The harness is `scripts/device-perf/perf.mjs`. Run it without arguments for its commands, and read "Profiling on a phone" in `docs/development/tools.md` once. It drives the app's WebView over the DevTools protocol. Plain adb does the rest: switching apps, the network, permissions, screenshots.

Every path below is relative to the repo root, and every command runs from there.

## Starting a session

1. **Phone.** Run `adb devices`. If no device is listed, ask Gandalf to connect the phone, over USB or wireless debugging, and wait for their answer.
2. **App.** Run `adb shell pm list packages one.naito.wallet.oss`, start the app, and run `perf.mjs eval "location.href"`. `https://localhost/` is a bundled build, which ignores your frontend. `http://localhost:3000/` is the live APK, which loads the pages you serve. To install the live APK, run `scripts/android.sh --live`, which takes about 2 minutes in Docker, or `adb install` the APK it built last, in `frontend/android/app/build/outputs/apk/oss/debug/`. An APK signed with another key, such as one from GitHub, has to be uninstalled first, which deletes the app's data, so ask Gandalf before uninstalling it.
3. **Backend.** Check `http://localhost:4000/__encore/healthz`. Gandalf runs `encore run` themselves, with `OPEN_REGISTRATION=true` so `setup` can sign up. If it doesn't answer, ask them to start it. There is no local payment provider, so a test can't pay.
4. **Ports.** Run `adb reverse tcp:3000 tcp:3000 && adb reverse tcp:4000 tcp:4000`. Every harness command reverses them again, because adb over Wi-Fi forgets them when it reconnects. If the app shows `ERR_CONNECTION_REFUSED`, run `adb reverse --remove-all`, add both ports again, then force-stop and start the app.
5. **Frontend.** Pick one:
   - **`NATIVE=oss pnpm dev`** in `frontend/`, to watch a change to the interface. A saved change shows at once. Vite's client reconnects after the page was frozen and then reloads the page, so the dev server can't show anything about leaving the app and coming back.
   - **A generated build served by `perf.mjs serve`**, for anything about the app's lifecycle and for every measurement. Build with `(cd frontend && NUXT_SITE_URL=http://localhost:3000 NATIVE=oss timeout 500 pnpm exec nuxt generate)`, then run `node scripts/device-perf/perf.mjs serve` in the background. A rebuild deletes the files under the server, which then crashes, so start it again after each build. Check that `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/` answers 200: `pgrep -f` matches its own command line, so it reports a dead server as running.

## Driving the app

- **`perf.mjs eval '<js>'`** runs JavaScript in the page and prints the result. The page needs no instrumentation, so it works in any build that loads, including a bundled one. `--worker` reaches the database worker, which needs the instrumentation.
- **Record events, then act, then read.** Install listeners that push to an array on `window`, such as `visibilitychange`, the document's `freeze` and `resume`, `online` and `offline`, Capacitor's `Capacitor.Plugins.App.addListener('resume', …)`, or a `MutationObserver` watching for a text. Then trigger the case and read the array back with another `eval`. The array survives as long as the page does, so an empty one after the case means the page reloaded.
- **Leave the app the way a link does** with `adb shell am start -a android.intent.action.VIEW -d https://example.com`, which opens the browser. Come back with `adb shell monkey -p one.naito.wallet.oss -c android.intent.category.LAUNCHER 1`. Android freezes the page after about 60 s in the background. Wait 90 s to test a frozen page; the WebView then fires no `visibilitychange` on the way back, only `resume`.
- **The network:** `adb shell cmd connectivity airplane-mode enable|disable`. An always-on VPN keeps the page online even in airplane mode, so ask Gandalf to turn it off first. adb over USB survives airplane mode.
- **Permissions:** `adb shell pm grant one.naito.wallet.oss android.permission.CAMERA` instead of a tap on the prompt.
- **Screenshots:** `adb exec-out screencap -p > <scratchpad>/screen.png`, then read the file. Take one when a command hangs, before guessing why.
- **Component state:** a production build keeps a `<script setup>` component's refs in a closure. To set one, such as the deposit modal's `redirecting`, add a temporary line tagged `// perf-harness` that assigns it to `window`, and rebuild.
- **What adb can't do,** such as paying with a provider or tapping through another app, goes to Gandalf. Install the recorder first, tell them the exact steps, and read the log once they say they're done.

## Instrumentation

```bash
git apply scripts/device-perf/instrumentation.patch      # before building
git apply -R scripts/device-perf/instrumentation.patch   # before typechecking for real, testing or reporting
```

- **What it adds:**
  - timing marks in the database worker: script, init, PGlite ready, upgrade, migrate, ready
  - the SQL of every protocol message the worker runs
  - the first answer of every live query
  - a `listed` mark when a list stops loading
  - `window.__perf`: `db`, `pg()`, `sync()`, `router`, `signup`, `login`, `logout`, `unlock`, `createWallet`, `createAccount`, `deleteWallet`, `seed`, `drain`, `span`
- **The patch is never committed.** Remove it before the typecheck, the tests and the report, and check with `grep -rn perf-harness frontend/app` that nothing is left.
- **When the code drifted,** `git apply --reject` applies what still fits and leaves a `.rej` file per refused hunk. Add those lines by hand, delete the `.rej` files, then regenerate the patch from the instrumented files only, named one by one, because `frontend/` may hold other changes: `git add -N frontend/app/perf.ts frontend/app/plugins/perf.client.ts && git diff -- <every file the patch touches> > scripts/device-perf/instrumentation.patch && git reset -q frontend/app/perf.ts frontend/app/plugins/perf.client.ts`. A function the plugin exposes may have changed its signature too; typecheck with the patch applied to find out.
- **When Gandalf edits an instrumented file** while the patch is applied, `git apply -R` refuses it. Delete that file's `perf-harness` lines by hand, then reverse the rest with `git apply -R --exclude=<that file> scripts/device-perf/instrumentation.patch`.

## Test data

- **`setup <records>`** signs up an account with the password `perf-harness-password`, gives it ten years of paid time, and restarts the app so the engine reads that time. It then creates a wallet with 3 accounts and the records, and a second, empty wallet, so the app boots to the home list rather than opening its only wallet. It waits for the upload, then prints the username and the wallet id. Write those down for the session.
- **`reset`** clears the app's data: the local database, the session and the outbox. Use it after a change that needs a fresh local database, then run `setup` again.
- **`time <username> <days>`** sets paid time in the local backend's database. Negative days put the end of the paid time in the past. Restart the app afterwards so the engine reads it.
- **`op '<js>'`** runs an expression over `__perf`, such as `__perf.router.push('/subscription')` or `__perf.seed('<walletId>', 1000)`, then waits until the outbox is empty. When it never settles, read `__perf.sync().status` with `eval`: `accountInactive: true` means the app hasn't seen any paid time, and nothing will sync.

## Measuring

Gandalf's time goes into every build and every run, so never alternate one command with one code change. Each round goes:

1. **Plan** the question, the numbers that answer it, the commands that produce them, and the baseline: the same build mode, data and commands without the change. Reuse a baseline from an earlier run file when there is one.
2. **Code** every change the round measures before building. Make competing variants selectable, such as by a constant flipped between two builds.
3. **Gather:** build once per variant, then run the whole plan in one go, each command's output saved to a file in the scratchpad. Tell Gandalf how long it will take.
4. **Analyse:** compare medians with the baseline, and check that the change did what it was meant to before judging its effect. A change that worked but didn't move the boot time shows that the work it removed wasn't on the critical path.

The commands, all on an instrumented generated build:

- **`cold <n>`:** about 30 s per run. Medians of the boot timeline, the queries before the home list, memory and the database's size. After a build that changes what the database stores, leave the first run out. `--offline` removes port 4000 for the run.
- **`queries [run.json]`:** the SQL before the home list, grouped by statement.
- **`nav <path>`:** time to a page's list, and its slowest queries. A path the app already shows never lists again, so navigate elsewhere first.
- **`back <path> [runs]`:** from home to a wallet page and back. Start it on the home page.
- **`trace [path]`:** writes a file of about 90 MB, and slows the boot by about 20%, so compare it only with other traces. It prints the busiest events per thread, CPU self time per function, and how busy each thread is per 250 ms.
- **`net boot|idle <s>|op <js>`:** HTTP requests and WebSocket frames, with sizes on the wire and the row count of deflated messages.

Run files go to `$PERF_RUNS`, by default `naito-perf-runs` in the system's temporary folder. For a one-off question, read the JSON with a short script in the scratchpad rather than adding a command.

Boots vary by about 5%. Use 5 runs, compare medians, and treat a difference below about 150 ms as noise unless it holds across rounds. Compare only runs with the same build mode, records and network mode. A phone that heats up slows down, so run the baseline and the variant close together.

## Finishing

- Stop every server you started, through its background task or with `pkill -f '[p]erf.mjs serve'`; a bare `pkill -f 'perf.mjs serve'` also kills the shell running it. Left running, it keeps port 3000, and the phone keeps loading your build.
- Reverse the instrumentation, delete every temporary `perf-harness` line, and run `adb forward --remove-all`.
- Tell Gandalf what you left on the phone, such as a debug APK in place of their own or a test account, and any setting you asked them to change, such as the VPN.
