# Frontend builds

What each build of the frontend contains, for the web and for the Android and iOS apps.

## Build environment

`import.meta.appEnv` is `'local' | 'dev' | 'prod'`, declared in `frontend/appEnv.d.ts` and replaced at build time. A build picks its value with `nuxt generate --envName dev` or `--envName prod`, which the `$env` overrides in `frontend/nuxt.config.ts` match; those overrides also set the site's base URL per environment. Anything built without `--envName`, the dev server included, is `'local'`. `.github/workflows/build-push-deploy.yml` passes the branch name, so the `dev` branch deploys a `'dev'` build and the `prod` branch a `'prod'` one.

The workflows build the web files, and those of the Android apps, with `scripts/build-web.sh <commit> <dev|prod> <directory>`. It builds the commit in a pinned container and gives the same files on every machine, so anyone can check what we deploy.

Development-only interface, such as the PGlite REPL and the test data seeder, is shown when `import.meta.appEnv !== 'prod'`. Nuxt's own `import.meta.dev` and `<DevOnly>` can't carry this: `nuxt build` forces `dev` to false whatever the config says, and the `<DevOnly>` markup is stripped out of every template that is not built by the dev server. So a deployed dev build has to check the environment itself.

## Android and iOS apps

`NATIVE=oss`, `NATIVE=play` or `NATIVE=ios` builds the files that app bundles, where `import.meta.native` names the build instead of being false: a plain SPA with nothing prerendered and no service worker, talking to the server of the environment named by `--envName`. `.github/workflows/build-android.yml` builds the OSS APK and the Play AAB from them on GitHub's runners, on every push to `dev` and when a push to `prod` releases a new version; `frontend/android/` is the Capacitor project it builds. A `prod` release gets the OSS APK attached. With `NATIVE=ios`, `frontend/modules/iosStrings.ts` also writes the iOS app's string catalog, `Localizable.xcstrings`, from the `iosShortcuts` section of the locale files, so the native strings are translated like any other; Swift names them by key. The catalog is ignored by Git, so a fresh checkout needs one `NATIVE=ios` build before it opens in Xcode. `.github/workflows/build-ios.yml` runs when a push to `prod` releases a new version, where it signs `frontend/ios/` and uploads it to TestFlight, and builds it for the simulator when run by hand, with the steps in `frontend/ios/App/fastlane/Fastfile`. The signing certificate is kept encrypted in the private `ios-certificates` repo, which the build reaches with the `MATCH_PASSWORD` and `MATCH_DEPLOY_KEY` secrets and creates through the App Store Connect key in `ASC_ISSUER_ID`, `ASC_KEY_ID` and `ASC_KEY_P8`.

`scripts/android.sh` builds the same APK on your machine in Docker, so no local Java or Android SDK is needed, and installs it with `adb` on a phone connected over USB or wireless debugging. Its signing key lives in `~/.cache/naito-wallet-android`, so a phone holding an APK from GitHub has to uninstall it once. With `--live`, the app loads its pages from your dev server, and a saved change shows on the phone at once:

```bash
scripts/android.sh --live    # once, and again after a change under frontend/android/ or to the Capacitor plugins
cd backend && encore run
cd frontend && NATIVE=oss pnpm dev
adb reverse tcp:3000 tcp:3000 && adb reverse tcp:4000 tcp:4000    # each time the phone reconnects
```

`adb reverse` makes the phone's `localhost` reach your machine's, which the WebView treats as a secure context, unlike a LAN address.

## App icons

The web app's manifest icons, `apple-touch-icon.png` and the Android and iOS apps' icons are rendered from `frontend/public/favicon.svg`, and the link preview image `og-card.png` from the wordmark, `frontend/app/assets/wordmark.svg`, and the dark phone captures of the store listing copied into `scripts/og-card/`, after a root `pnpm install`.

```bash
node scripts/icons.mjs
```
