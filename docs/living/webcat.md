# WEBCAT

The design for supporting [WEBCAT](https://webcat.tech) on `dev.wallet.naito.one`, then on `wallet.naito.one`. `dev` is signed on every deploy and enrolled on WEBCAT's chain, and waits for the tests in Firefox. `prod` has no signing yet. We use version 1.0.1 of WEBCAT's CLI. What this page says about the extension comes from its source and from tests with version 3.3.0 in Firefox 153.

With WEBCAT's Firefox extension, the browser only runs our web app if every file matches a manifest we signed. Our signing keys are enrolled for the domain in WEBCAT's public list. A user without the extension notices nothing.

## Blockers to clear first

Both come from reading the extension's code, and still need the tests in Firefox.

**Every response needs the Content-Security-Policy, API errors included.** The extension replaces the whole page with an error when a response lacks the header, and Encore sends errors without it, such as the 401 of an expired session. So Traefik sets the policy on every response, with a `customResponseHeaders` label on the app in Coolify, which replaces the one Encore sends. `dev` has it. `prod` needs it before its enrollment, and a change to the policy in `backend/lib/headers.ts` has to reach the label too. WebSocket handshakes don't get the header, and the extension doesn't check them.

**After a deploy, open tabs reload without asking.** The user then loses a form they were filling in. It happens in two ways:

- **When another tab opens the app**, as seen on `dev`. The extension notices the new version and removes the site's service workers. The new tab installs the new service worker, which takes over the other tabs, and `useServiceWorker` reloads them. We keep that reload, because two versions must never share the local database.
- **When an open tab downloads a file the deploy changed.** According to its source, the extension fetches the new manifest and reloads that tab. The app shouldn't do that: the service worker already stored every hashed file in the HTTP cache, we don't ask for a new `sw.js` under the extension, and `nuxt.config.ts` turns off Nuxt's hourly request for `builds/latest.json`. The browser may still evict a file from its cache.

## What we sign

| What        | Key                        | Where the proof goes                                     |
| ----------- | -------------------------- | -------------------------------------------------------- |
| The web app | WEBCAT key, one per domain | `/.well-known/webcat/bundle.json`, served with the app   |
| The APK     | release key                | `naito-wallet-<version>.apk.proof` on the GitHub release |

The APK needs a separate key. Auditors treat everything signed with a WEBCAT key as a manifest the site must publish, so [WEBCAT's spec](https://github.com/freedomofpress/webcat-spec/blob/main/server.md) reserves the key for manifests.

A user checks the APK with `sigsum-verify`, our public key and the proof. We publish the public key and the command under [Verifying the app you run](https://naito.one/wallet/docs/security-and-privacy#verifying-the-app-you-run).

## Keys and enrollment

- **`prod`** has one WEBCAT key and one release key, both plain ed25519 keys kept in a KeePass database on a USB stick. KeePassXC hands them to the SSH agent while the database is unlocked, and `sigsum-submit` signs through the agent, so neither key is ever a file on the disk.
- **The backup** is a copy of that database, kept elsewhere. Enrolling a second key instead would protect nothing more, since either key alone could sign. A lost or stolen WEBCAT key means a new enrollment and its cooldown.
- **`dev`** has a separate WEBCAT key, stored as a GitHub secret, so its deploys stay automatic. It protects nobody and only proves the setup.
- **The log** is Sigsum's production log for both. It limits submissions per domain, so each domain gets a `_sigsum_v1` TXT record with a public key. The WEBCAT key signs that proof of ownership too, which adds nothing to the log.
- **`max_age`** is 180 days. After that long without a deploy, the extension blocks the app until we sign again. Running the deploy again is enough.

## The deploy on `prod`

`build-push-deploy.yml` deploys in three jobs:

1. **`build`** runs the tests and generates the web files. The Android build runs in parallel.
2. **`sign`** runs in the GitHub environment `signing-prod`, which waits until a maintainer approves it. It then checks that the signature is valid for the enrollment and that the manifest lists exactly the files `build` made.
3. **`deploy`** adds the signatures to the files, builds the Docker image and deploys it.

While `sign` waits, the maintainer runs `pnpm sign` from the repo root. `scripts/sign.mjs`:

1. finds the waiting run and downloads its web files, and the APK when the run is a release;
2. builds the web app again from the commit at the head of `prod`, without the tests, and stops if any file differs, listing which;
3. on a release, checks the APK's attestation and does the same for the web files inside it;
4. asks the maintainer to unlock the keys, then creates and signs the manifest, and signs the APK;
5. pushes the proofs to the `webcat` branch, then approves the run.

The keys are unlocked only after the build, because the build runs the code of our dependencies. That code only ever runs in a container without a network, which can't reach the SSH agent.

On `dev`, `sign` signs with the key in the environment `signing-dev`, without waiting.

Every deploy to `prod` waits for a signature, hotfixes included. A run that is never signed holds back the next one, until it is rejected on GitHub.

A self-hosted copy skips all of this: `sign` does nothing unless the repository variable `WEBCAT_ORIGINS` names a domain for the branch.

### What the signature protects against

Someone who takes over the server can't change the app for users of the extension. Someone who takes over the repository's CI, or an action it uses, can't either: their files would differ from the maintainer's build, and `pnpm sign` would stop.

Three things stay out of reach. A malicious commit pushed to `prod` is built the same everywhere, so `pnpm sign` lists the commits since the last signed deploy for the maintainer to recognise. A malicious dependency also reaches both builds. And the second build only covers the web files, so the native code of the APK rests on the attestation.

## A build that gives the same files twice

`scripts/build-web.sh` builds the web files of a commit, in CI and on a maintainer's machine. Five things could otherwise differ between two builds:

- **The build id** is random. Nuxt's `buildId` is the commit instead.
- **The folder** changes the names of about 150 scripts. The build runs in a container, pinned by digest, always at the same path.
- **The versions** of Node and of every package come from `frontend/pnpm-lock.yaml`. pnpm links the packages from its store on the machine, without running their scripts, and only downloads the missing ones.
- **The time of the build** is written in the generated pages and in `_nuxt/builds/`. `frontend/modules/buildTime.ts` replaces it with the time of the commit, before `sw.js` is written, since `sw.js` holds the hash of every page.
- **The deposit details** come from repository variables, which `scripts/sign.mjs` reads with `gh`. The app shows them to everyone, so they are no secret.

CI and a maintainer's machine gave the same files for the first `dev` build made this way, commit `56d720a`. The manifest can therefore also name our repository as its `source`, so that anyone can rebuild and compare. WEBCAT then wants a git tag for each version we deploy.

## Versions and history

- **Version:** `<package.json version>.<run number>.<run attempt>`, such as `1.4.0.812.1`. The extension refuses a version lower than the last one it saw, or the same version with other files, and a hotfix on `prod` keeps the version in `package.json`. A rollback is therefore a new deploy of old code, never an old image.
- **History:** every manifest and enrollment we ever sign has to stay available under `/.well-known/webcat/`. The `webcat` branch holds them, in one folder per domain, and `deploy` copies the domain's folder into the web files.

## Changes in the app

- **The service worker** has a separate mode for the extension, described [below](#offline-with-the-extension).
- **`scripts/webcat/wasm.json`** lists the WebAssembly code that PGlite compiles from elsewhere than a `.wasm` file. The extension blocks any code missing from the manifest, and the database then never opens. `frontend/app/db/webcat.test.ts` fails when an upgrade of PGlite changes the list.
- **The database's worker** gets PGlite's files through the page (`frontend/app/db/files.ts`), because its own downloads never end. Before it hands over a file of the manifest, the extension waits for Firefox to report the request as completed (`onCompleted`). For a request of a worker, Firefox only does so once the extension has handed over the file. The extension skips the wait for service workers, which have the same problem, but not for the workers of a page.
- **`200.html`** is the manifest's only fallback, the page accepted at any address. WEBCAT wants it at `/.well-known/webcat/hashes/<hash>`. Encore doesn't serve files without an extension, but answers unknown paths with `200.html`, which is the right content.
- **Leaving WEBCAT** needs `/.well-known/webcat/enrollment.json` to answer 404, and today a missing file answers with `200.html`. We add that endpoint if we ever leave.
- **The policy** needs no change: `webcat csp check` accepts it.

## Offline with the extension

The extension receives the right content of a file that a service worker answers with, but empties it. It waits for a marker that it writes when the response headers arrive (`onHeadersReceived`), and Firefox never sends that event for these files. Files from the browser's HTTP cache do send it.

So `useServiceWorker` installs `/sw.js?webcat` when `window.hasWebcat` is set, and in that mode `sw.js` only answers page loads while the browser is offline. The scripts, the styles and the database's files come from the HTTP cache, which the install fills. Online, every file reaches the extension as if there were no service worker. The app then opens offline with its database.

The offline use of these users has limits that other users don't have:

- **After a restart of the browser**, the app needs the network once, because the extension keeps the manifest for the browser session only.
- **When the server is down** but the device is online, the app doesn't open.
- **When the browser evicts a file** from its HTTP cache, the app can't open offline until it has been online again.
- **Offline, the extension doesn't check the page itself**, because Firefox gives it no access to a page that a service worker answers with. `sw.js` is signed, and only stores a page whose hash it knows.

## What we ask the WEBCAT team

- Accept a file without a marker when its whole content matches the manifest. The service worker could then answer with every file.
- Keep the verified manifest across restarts of the browser.
- Skip the wait for `onCompleted` for the workers of a page too. We could then drop the detour through the page while online.

## Order of work

1. On `dev`, set up the key, the domain's TXT record, the enrollment and `WEBCAT_ORIGINS`, as [below](#setting-up-a-domain).
2. Gandalf submits the enrollment of `dev.wallet.naito.one`.
3. In Firefox with the extension, Gandalf tries: first visit, login, an expired session, sync, offline, scanning a QR code, at least two deploys with a tab left open, and a page on another site that calls our API through the SDK, since the extension checks those responses too.
4. Write `scripts/sign.mjs`, and use it on `prod` for the web app and the APK. The enrollment of `prod` waits.
5. Enroll `wallet.naito.one` once `dev` has gone through several updates without an error and WEBCAT has left its test network. The docs say "coming soon" until then.

## Setting up a domain

These steps are for `dev`, whose key is a file only until it is a GitHub secret. They need Go, for the [Sigsum tools](https://www.sigsum.org/getting-started/).

1. Install the tools and create the key, outside the repo:

   ```bash
   go install sigsum.org/sigsum-go/cmd/sigsum-{key,submit,policy,token}@v1.0.0
   sigsum-key generate -o ~/webcat-dev
   sigsum-token record -k ~/webcat-dev.pub
   ```

2. Add the TXT record that the last command prints, at `_sigsum_v1.dev.wallet.naito.one`.
3. On GitHub, create the environment `signing-dev`, limited to the branch `dev`, then store the key in it:

   ```bash
   gh secret set WEBCAT_KEY --env signing-dev < ~/webcat-dev
   ```

4. Create the `webcat` branch with the enrollment. The worktree keeps the current checkout as it is:

   ```bash
   pnpm install
   git worktree add --orphan -b webcat ../webcat-signatures
   mkdir ../webcat-signatures/dev.wallet.naito.one
   node scripts/webcat/webcat.mjs enroll ../webcat-signatures/dev.wallet.naito.one ~/webcat-dev.pub
   cd ../webcat-signatures && git add . && git commit -m 'Enroll dev.wallet.naito.one' && git push -u origin webcat
   ```

5. Set the repository variable, then push `dev`:

   ```bash
   gh variable set WEBCAT_ORIGINS --body '{"dev": "dev.wallet.naito.one"}'
   ```

6. Once it is deployed, check the site, then ask WEBCAT to enroll it. Before the enrollment, the check ends with `NOT OK` because the chain records nothing. The bundle has to be `VERIFIED` and no path may have a problem:

   ```bash
   pnpm exec webcat site check dev.wallet.naito.one
   pnpm exec webcat enrollment submit dev.wallet.naito.one
   ```
