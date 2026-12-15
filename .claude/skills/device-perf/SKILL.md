---
name: device-perf
description: Measure, profile and develop the Android app on Gandalf's phone over adb — boot timings, SQL, DevTools traces, backend traffic — with the harness in scripts/device-perf/. Covers connecting the phone, the live APK, the instrumentation patch, test accounts with seeded records and paid time, and a plan-then-batch loop of code, data and analysis. Use when asked to profile, measure or speed up the mobile app, to test something on the phone, or to pick up on-device performance work from an earlier session.
---

# On-device performance work

The harness is `scripts/device-perf/perf.mjs`. Run it without arguments for its commands, and read the README's "Profiling on a phone" section once. It drives the app's WebView over the DevTools protocol, through functions the instrumentation exposes as `window.__perf` in the page and `self.__perf` in the database worker.

## The loop: plan, code, gather, analyse

Gandalf's time goes into every build and every run, so never alternate one command with one code change. Each round goes:

1. **Plan.** Write down the question, the numbers that answer it, the commands that produce them, and what each possible outcome would make you do next. Include the baseline: the same build mode, the same data and the same commands, without the change. If the baseline is already in an earlier run file, reuse it.
2. **Code.** Write every change the round measures before building anything. If two variants compete, make each one selectable, for example by a constant you flip between two builds, so one session of runs covers both.
3. **Gather.** Build once per variant, then run the whole plan in one go, with each command's output saved to a file in the scratchpad. Tell Gandalf roughly how long it will take.
4. **Analyse.** Read the files, compare medians with the baseline, and check that the change did what it was meant to before judging its effect. In this session, a change that worked but didn't move the boot time showed that the work it removed wasn't on the critical path. That was the real finding.
5. **Iterate,** or report. Before reporting, stop every server you started, such as `perf.mjs serve`, through the background task that runs it or with `pkill -f '[p]erf.mjs serve'`: a bare `pkill -f 'perf.mjs serve'` matches the shell running it and kills that too. Left running, it keeps port 3000, so Gandalf's `pnpm dev` moves to 3001 and the phone keeps loading your old build. A report gives a before/after table of medians, what the data shows, and what to try next.

## Starting a session

1. **Phone.** Run `adb devices`. If no device is listed, ask Gandalf to connect the phone, over USB or wireless debugging, and wait for their answer.
2. **App.** Run `adb shell pm list packages one.naito.wallet.oss`. If the app is missing, or the APK isn't the live one, ask Gandalf before running `scripts/android.sh --live`. It builds in Docker and takes several minutes. An APK from GitHub has to be uninstalled first, which deletes the app's data.
3. **Backend.** Check `http://localhost:4000/__encore/healthz`. Gandalf runs `encore run` themselves, with `OPEN_REGISTRATION=true` so `setup` can sign up. If it doesn't answer, ask them to start it.
4. **Ports.** Run `adb reverse tcp:3000 tcp:3000 && adb reverse tcp:4000 tcp:4000`. Every harness command reverses them again, because adb over Wi-Fi forgets them when it reconnects. If the app shows `ERR_CONNECTION_REFUSED`, run `adb reverse --remove-all`, add both ports again, then force-stop and start the app.
5. **Frontend.** Pick one mode:
   - **Measuring:** apply the instrumentation and generate a build (commands below), then run `node scripts/device-perf/perf.mjs serve` in the background. Before every batch, check that `curl -s -o /dev/null -w '%{http_code}' http://localhost:3000/` answers 200: `pgrep -f` matches its own command line, so it reports a dead server as running. Never measure `pnpm dev`: its unbundled modules make every boot slower and the numbers mean nothing.
   - **Developing,** to see a change behave on the phone: `cd frontend && NATIVE=oss pnpm dev`. A saved change shows at once. Apply the instrumentation too if you want to drive the app with `op` or `eval`.

## Instrumentation

Every path below is relative to the repo root, and every command runs from there. The build runs in a subshell, so the shell stays at the root for the `git apply -R`.

```bash
git apply scripts/device-perf/instrumentation.patch      # before building
(cd frontend && NUXT_SITE_URL=http://localhost:3000 NATIVE=oss timeout 500 pnpm exec nuxt generate)
git apply -R scripts/device-perf/instrumentation.patch   # before typechecking for real, testing or reporting
```

- **What it adds:**
  - timing marks in the database worker: script, init, PGlite ready, upgrade, migrate, ready
  - the SQL of every protocol message the worker runs
  - the first answer of every live query
  - a `listed` mark when a list stops loading
  - `window.__perf`: `db`, `pg()`, `sync()`, `router`, `signup`, `login`, `logout`, `unlock`, `createWallet`, `createAccount`, `deleteWallet`, `seed`, `drain`, `span`
- **The patch is never committed.** Remove it before the typecheck, the tests and the report, and check with `grep -rn perf-harness frontend/app` that nothing is left.
- **When the code drifted** and `git apply` refuses the patch, add the same lines by hand, guided by the patch. Then regenerate the patch so the next session can apply it again: `git add -N frontend/app/perf.ts frontend/app/plugins/perf.client.ts && git diff -- frontend/ > scripts/device-perf/instrumentation.patch && git reset -q frontend/app/perf.ts frontend/app/plugins/perf.client.ts`, with no other change under `frontend/` at that moment.
- **When Gandalf edits an instrumented file** while the patch is applied, `git apply -R` refuses it. Delete that file's `perf-harness` lines by hand, then reverse the rest with `git apply -R --exclude=<that file> scripts/device-perf/instrumentation.patch`. To measure something the marks don't cover, add a `span` or a mark tagged `// perf-harness` and fold it into the patch.

## Test data

- **`setup <records>`** signs up an account with the password `perf-harness-password` and gives it ten years of paid time. It then creates a wallet with 3 accounts, seeds the records and waits for the upload, then prints the username and the wallet id. Write those down in your notes for the session. Today's baseline used 10,000 records.
- **`reset`** clears the app's data: the local database, the session and the outbox. Use it after a change that needs a fresh local database, such as regenerated migrations, then run `setup` again.
- **`time <username> <days>`** sets paid time in the local backend's database. Negative days put the end of the paid time in the past, to test the grace period or a suspended account. Restart the app afterwards so the engine reads the new state.
- **Drive the app through `op`:**
  - `op "__perf.login('<username>', 'perf-harness-password', true)"`
  - `op "__perf.logout()"`
  - `op "__perf.unlock('perf-harness-password')"`
  - `op "__perf.seed('<walletId>', 1000)"`
  - `op "__perf.router.push('/wallets/<walletId>/records')"`
- **When an operation never settles,** read `__perf.sync().status` with `eval`. `accountInactive: true` means the account has no paid time, and nothing will ever sync.

## Commands and what they cost

- **`cold <n>`:** about 25 s per run. Gives medians of the boot timeline, the queries before the home list, memory and the database's size. After a build that changes what the database stores, leave the first run out of the median, because it does one-off work. `--offline` removes port 4000 for the run.
- **`queries [run.json]`:** groups the SQL before the home list by statement. Use it to find which queries the time goes to.
- **`trace [path]`:** about 30 s, and writes a file of about 90 MB. It prints the busiest events per thread, the CPU self time per function, and how busy the main thread and the worker are per 250 ms. Idle time on both threads means they are waiting on each other or on IndexedDB, not computing. The trace slows the boot by about 20%, so compare timings only with other traces.
- **`net boot|idle <s>|op <js>`:** records HTTP requests and WebSocket frames, sizes as sent on the wire, and inflates deflated messages to count their rows. The `boot` mode waits until the outbox is empty.
- **`nav <path>`:** time to a page's list, and its slowest queries.
- **`eval <js> [--worker]`:** one-off questions to the page or to the worker, such as file sizes from `self.__perf.pg.Module.FS` or a query.

Run files go to `$PERF_RUNS`, by default `naito-perf-runs` in the system's temporary folder. For analysis the harness doesn't print, read the JSON with a short script in the scratchpad rather than adding a command for a one-off question.

## Reading the numbers

- Boots vary by about 5%. Use 5 runs and compare medians, and treat a difference below about 150 ms as noise unless it holds across rounds.
- Compare only runs with the same build mode, the same number of records and the same network mode. A different account changes the data too.
- A phone that heats up during a long session slows down. Run the baseline and the variant in one session, close together.
