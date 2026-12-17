# Mobile apps plan

The Android and iOS apps bundle the frontend with [Capacitor](https://capacitorjs.com). Everything builds and ships from GitHub Actions: Android on Ubuntu runners, iOS on macOS runners, so nobody needs a Mac or a local Android SDK. Once the repo is public, both runners cost nothing.

`NATIVE=<oss|play|ios> nuxt generate --envName <dev|prod>` builds the files each app bundles: a plain SPA with nothing prerendered, no service worker, and the API and shared links pointed at that environment's server instead of the origin the files are served from. `frontend/android/` is the native project, which we commit and edit like source; `cap sync` copies the built files into it.

Tasks for **Gandalf** are marked 👤, tasks for **Claude** are marked 🤖, investigations 🔬 and open questions ❓.

## Three builds, three ways to pay

| Build                       | App id                  | Without an account           | Payment for an account                                                               |
| --------------------------- | ----------------------- | ---------------------------- | ------------------------------------------------------------------------------------ |
| Google Play                 | `one.naito.wallet.play` | 3 days after the first start | a Google Play subscription, renewing every 3 months at 9 CHF or every year at 36 CHF |
| App Store                   | `one.naito.wallet`      | 3 days after the first start | a yearly App Store subscription, 37 CHF                                              |
| OSS APK, on GitHub Releases | `one.naito.wallet.oss`  | works offline, as on the web | the website's payment methods                                                        |

All three are free downloads. The store builds never show or link to the website's payment methods, since both stores forbid steering users to another way to pay. An account paid on the website still logs in to every build.

The store apps work without an account for 3 days after their first start, counted on the device, so reinstalling the app starts them again. After that, they open on login and signup only, and the wallets made without an account move to the account. Both pages and the paywall let the user export every wallet on the device instead, so not paying never keeps them from their data. Logging in ends those 3 days for good, the store apps never offer to switch to offline, and a signup ends on the paywall. The subscription starts with the store's 3-day free trial, which each store offers once per store account. The trial is the subscription's first period, so the server treats it like any paid one. Store time has no grace period: it counts a day past its end, a margin for a renewal that reaches the server late, and the app never shows a grace notice for it. Once an account can't read its data any more, the store app opens on the paywall again, which sells only the store's subscription and still offers to delete the account. A read window opened by support lets the user past the paywall to export their data. The subscription page of a store app shows the account's status and opens the store's page to manage or cancel its subscription, says when it is cancelled, and sells nothing. StoreKit hands an interrupted purchase back on the next launch, so the app finishes it then.

Both stores sell the subscription `naito_wallet`, which on Google Play has two base plans, `quarterly` and `yearly`, and the user picks one. A purchase carries an account token, Apple's `appAccountToken` and Google's `obfuscatedAccountId`, which the server derives from the user id and never stores. The server keeps each store subscription beside the account and takes its expiry date from the store, at the claim the app sends after a purchase and at each start, and when a store notification names it. The account is paid until the later of its web `paidUntil` and its store subscriptions' expiry plus a day. Deleting an account cancels its Google Play subscriptions; Apple lets no one but the user cancel, so the delete dialog tells them to.

## Phase 1: first Android build

- [x] 🤖 Add Capacitor 8 with `frontend/capacitor.config.ts` and the Android project, with the app id `one.naito.wallet`.
- [x] 🤖 Add the native build mode: `ssr: false`, no service worker, `appOrigin()` for the API and for greeting links.
- [x] 🤖 Allow the Android origin `https://localhost` in the backend's CORS config.
- [x] 🤖 Add `.github/workflows/build-android.yml`, which builds the OSS APK and the Play AAB on every push to `dev` or `prod`, and on demand.
- [x] 👤 Push to `dev`, so the backend with the new CORS origin deploys and the workflow runs.
- [x] 👤 Download the APK from the workflow run's artifacts, install it on an Android phone (allow installs from unknown sources), then log in, sync, and use a wallet offline.

## Phase 2: behaving like an app

The apps add no feature the web app lacks. They integrate what is already there with the phone. Must be done before any store release.

- [x] 🤖 An `open` and a `play` product flavour of the Android project. The workflow builds `open`.
- [x] 🤖 Draw under the status bar and the navigation bar (`viewport-fit=cover`), keep the fixed and sticky elements clear of them with `--safe-top` and `--safe-bottom`, which read the insets Capacitor sets and fall back to `env(safe-area-inset-*)`, and switch the bars' icons with the app's colour mode.
- [x] 🤖 Hide the keyboard from the WebView's own insets, since Capacitor already shrinks the WebView above it.
- [x] 🤖 The back button goes back in the WebView's history, through `@capacitor/app`, so it closes the overlays `useModalHistory` tracks before leaving pages.
- [x] 🤖 Declare the camera permission for the QR scanner, and start the camera again when the app comes back from the background.
- [x] 🤖 Every Android build takes its `versionName` from the root `package.json` and its `versionCode` from the workflow's run number.
- [x] 🤖 App icons and splash screens, rendered by `scripts/icons.mjs` from `favicon.svg`: the icons on the primary gradient, like the web app's install icons, and the splash screens on the dark background.
- [x] 🤖 Refuse to start on an Android WebView older than Chrome 111, which Tailwind 4 needs, through Capacitor's `minWebViewVersion`.
- [x] 🤖 A device running the app is always trusted, and keeps every wallet offline. Neither is offered as a choice.
- [x] 🤖 No warning about leaving the page, since opening a link to another site leaves the app running.
- [x] 🤖 Opt-in Android backups. Android copies the app's data, the plaintext local database included, to the user's Google Drive and to a new phone, encrypted with the phone's screen lock. A device preference turns it on, and `OptInBackupAgent` skips the backup while it is off.
- [x] 🤖 Flush the local database when the app goes to the background, since Android kills background apps without warning. The WebView fires `visibilitychange` there, so the existing flush already runs.

## Phase 3: native integrations

- [x] 🤖 No unlock step. The apps keep `masterKey` and `authKey` in the phone's secure storage, the Android Keystore or the iOS Keychain, through `@aparajita/capacitor-secure-storage`, and unlock with them at start. They keep a copy of the stored session there too, which brings it back when the system cleared the WebView's storage. The user types their password only at login, or when the phone can't read them back, such as after a backup was restored on another phone. Logging out deletes both.
- [x] 🤖 Exports. The WebView ignores download links, so `saveFiles` writes the files to the app's cache with `@capacitor/filesystem` and hands them to the share sheet with `@capacitor/share`, where the user saves them or sends them anywhere.
- [x] 🤖 On phones, the sidebar is `BottomSheet`, a bottom sheet on the web too, which moves by its own touch handling rather than the WebView's scrolling. A swipe down anywhere on it closes it, and the menu inside never scrolls separately from the sheet.
- [x] 🤖 Imports from other apps. The Android app is a target for CSV, spreadsheet and JSON files, so "Open with" or "Share" from a bank app or the file manager hands the file to `IncomingFilePlugin`. The app then asks which wallet to import it into, or offers a new wallet for a wallet export, and opens the importer with the file.
- [x] 🤖 Sharing greeting links through the system share sheet, with `@capacitor/share`, since the Android WebView has no `navigator.share`. Phone browsers get the same button through their own `navigator.share`.
- [x] 🤖 Native date pickers. Every date field is an `<input type="date">` or `datetime-local`, which opens the system's own picker.
- [x] 🤖 Opening greeting and invite links in the app. The Android app claims `/greeting` and `/signup` on the host of its server as App Links, and opens them on the same page. Android only hands them to the app once it verified `.well-known/assetlinks.json`, which lists the fingerprints of the keys signing the APKs.
- [x] 🤖 Update notices. At start the apps ask their server for the version it runs, through `/api/health`. When that version is newer, the OSS APK shows a toast linking to the latest GitHub release. The store apps first ask the store whether it offers an update, through `@capawesome/capacitor-app-update`, since the server runs a release before the store has reviewed or rolled it out, and only then show a toast opening the app's store page.
- [x] 🔬 A faster local database. The apps keep PGlite on IndexedDB, like the web app, which keeps the whole database in memory. Two changes made its flushes cheaper. A flush reads the list of files in IndexedDB once and keeps it in memory, reads again only the files Postgres changed since the last flush instead of all 3000, and does nothing when Postgres wrote no file (`app/db/idbfs.ts`). A new database gets 1 MB WAL files instead of 16 MB, since every flush rewrites the current one whole. A database created before keeps its 16 MB files. Measured on a Pixel 6a with 80,000 records, through the dev server:

  |                                          | Before              | Now          |
  | ---------------------------------------- | ------------------- | ------------ |
  | Flushing at start and on the wallet page | about 7.8 s         | 1.6 s, 32 MB |
  | Flushing after adding 100 records        | 5.1 s, about 630 MB | 2.7 s, 65 MB |

  OPFS was measured too, see `decisions.md`.

## Phase 4: store payments

- [x] 🤖 A build flag telling the web app which of the three builds it runs in, for the payment pages and the iOS-only rules: `import.meta.native` is `oss`, `play` or `ios`.
- [x] 🤖 Server: a table of store subscriptions, read from the Play Developer API and the App Store Server API, and endpoints for Google's real-time developer notifications and Apple's App Store Server Notifications.
- [x] 🤖 Clients: a paywall in both store apps, buying through Google Play Billing and StoreKit with `@capgo/native-purchases`, and starting with the store's free trial.
- [x] 🤖 The paywall shows the price, the period, the automatic renewal and links to the terms and privacy policy, as App Store guideline 3.1.2 requires.
- [x] 👤 Accept Apple's Paid Apps Agreement and Google's payments profile, with bank and tax details. Enrol in Apple's Small Business Program and check Google's subscription rate, both 15%.
- [x] 👤 Create the subscription `naito_wallet` in both stores: yearly at 37 CHF in the App Store, and on Google Play two auto-renewing base plans, `quarterly` at 9 CHF and `yearly` at 36 CHF. Give each a 3-day free trial for new subscribers: an introductory offer in the App Store, and on Google Play a free trial offer on each base plan.
- [x] 👤 Set the store secrets on the server, as the README describes. In Google Cloud, point a Pub/Sub push subscription at `https://<domain>/api/stores/google` and pick its topic for real-time developer notifications in the Play Console. In App Store Connect, set the V2 server notification URL to `https://<domain>/api/stores/apple`, for production and sandbox.
- [x] 👤 Update the terms of service and privacy policy: a store subscription is billed, renewed, cancelled and refunded by that store under its terms, and Apple or Google learn that the store account bought naito Wallet.
- [-] 👤 Test purchases with Google's license testers and Apple's sandbox accounts.

## Phase 5: Google Play

- [x] 👤 Create a Google Play developer account ($25, once). A personal account created after November 2023 must run a closed test with at least 12 testers for 14 days before it can publish to production. An organisation account skips that, but needs a D-U-N-S number.
- [x] 👤 Create the upload key. Keep a copy outside GitHub, since losing it means asking Google to reset it. With Docker and no local Java:

  ```bash
  docker run --rm -it -v "$PWD:/out" eclipse-temurin:21 keytool -genkeypair -v -keystore /out/upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
  ```

- [x] 👤 Add the GitHub secrets `ANDROID_KEYSTORE_BASE64` (`base64 -w0 upload.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.
- [x] 👤 In Google Cloud, create a service account, and store its JSON key as the secret `PLAY_SERVICE_ACCOUNT_JSON`.
- [x] 👤 Create the app in Play Console, upload the first AAB by hand (Play requires it before the API can upload), and fill in the store listing, privacy policy URL, data safety form and content rating.
- [x] 👤 Give the service account access to the app in Play Console.
- [x] 👤 Fill in `sha256_cert_fingerprints` in `frontend/public/.well-known/assetlinks.json`: the upload key's fingerprint for `one.naito.wallet.oss` (`keytool -list -v -keystore upload.jks`), and the app signing key's from Play Console (Test and release, App integrity) for `one.naito.wallet.play`. Then check that `https://dev.wallet.naito.one/.well-known/assetlinks.json` answers with it.
- [x] 🤖 Sign release builds from those secrets, and build an AAB. Until the secrets exist, release builds are signed with a debug key.
- [x] 🤖 Attach the signed OSS APK to the GitHub Release of each `prod` version, where the update notice links.
- [x] 🤖 Upload `prod` builds to the internal testing track as a draft release, through the Play Developer API. `dev` builds stay off Play. Skipped until `PLAY_SERVICE_ACCOUNT_JSON` exists.
- [ ] 🤖 Once the app passed its first review, upload `dev` builds to internal testing and `prod` builds to production, as completed releases.

## Phase 6: iOS

The build runs on GitHub's macOS runners, signing uses an App Store Connect API key, and fastlane uploads to TestFlight. Installing from TestFlight works on iPhone and iPad alike.

- [x] 👤 Join the Apple Developer Program ($99 a year). As an organisation it needs a D-U-N-S number, and the store shows the organisation's name instead of a personal one.
- [x] 👤 In App Store Connect, register the bundle id `one.naito.wallet`, create the app, and create an API key with the App Manager role. Store the issuer id, key id and `.p8` file as the secrets `ASC_ISSUER_ID`, `ASC_KEY_ID` and `ASC_KEY_P8`.
- [x] 👤 Create an empty private repo for fastlane `match`, which stores the signing certificate and profile encrypted, and store its password as `MATCH_PASSWORD` plus a deploy key as `MATCH_DEPLOY_KEY`.
- [x] 👤 Add the people testing on their own devices as App Store Connect users and internal testers. Internal testers need no Apple review and get each build minutes after the upload.
- [x] 🤖 Add the iOS project, generated with `cap add ios` and committed, and allow `capacitor://localhost` in the backend's CORS config. `.github/workflows/build-ios.yml` builds it for the simulator, without signing.
- [x] 🤖 Sign the iOS build through `match` and upload it to TestFlight, in `build-ios.yml`, on every push to `prod`.
- [x] 🤖 Build with Xcode 27, on GitHub's `xcode-27` runner. App Store Connect stops taking uploads built with the iOS 26 SDK in April 2027. Not run yet.
- [x] 🤖 Fill in `APP_STORE_ID` in `frontend/app/lib/store.ts` with the app's Apple ID, which the update toast needs to open the App Store page.
- [x] 🤖 PGlite runs in WKWebView, with its worker, the WebAssembly and IndexedDB persistence, as checked on a TestFlight build. iOS may clear IndexedDB and `localStorage` when the phone runs low on space. The session comes back from the Keychain, but changes not uploaded yet are lost.
- [-] 🤖 Opt-in iCloud backups. iOS backs app data up by default, so `AppDelegate` excludes the web view's data, under `Library/WebKit`, at start and each time the app goes to the background, until the same device preference as on Android turns it on. Not tried on a device yet.
- [-] 🤖 Universal Links for greeting and invite links, as on Android. `App.entitlements` names `wallet.naito.one`, and the backend's `spa` service answers `/.well-known/apple-app-site-association` itself, because Encore's static files skip a file without an extension. Not tried on a device yet.
- [x] 🤖 Imports from other apps, as on Android. `Info.plist` declares the file types, iOS copies a file opened with the app into its storage and hands its URL to `@capacitor/app`, and the app gives it to the same chooser.
- [x] 👤 Store listing, privacy nutrition labels and review notes, including a test account for the reviewer.
- [-] 👤 Declare the app's encryption to ANSSI, and upload its attestation as the App Encryption Documentation. Until then, France stays out of the app's availability, which needs no documentation.
- [ ] 🤖 Once Apple has approved the attestation and given its key value, set `ITSAppUsesNonExemptEncryption` to true in `Info.plist` and add `ITSEncryptionExportComplianceCode`. The key is false until then, so an upload doesn't ask about encryption.
