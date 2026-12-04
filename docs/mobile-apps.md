# Mobile apps plan

The Android and iOS apps bundle the frontend with [Capacitor](https://capacitorjs.com). Everything builds and ships from GitHub Actions: Android on Ubuntu runners, iOS on macOS runners, so nobody needs a Mac or a local Android SDK. Once the repo is public, both runners cost nothing.

`NATIVE=true nuxt generate --envName <dev|prod>` builds the files the apps bundle: a plain SPA with nothing prerendered, no service worker, and the API and shared links pointed at that environment's server instead of the origin the files are served from. `frontend/android/` is the native project, which we commit and edit like source; `cap sync` copies the built files into it.

Tasks for **Gandalf** are marked 👤, tasks for **Claude** are marked 🤖.

## Three builds, three ways to pay

| Build                        | Price                        | Without an account           | Payment for an account        |
| ---------------------------- | ---------------------------- | ---------------------------- | ----------------------------- |
| Google Play                  | free                         | works offline, as on the web | Google Play Billing only      |
| App Store                    | 37 CHF a year, auto-renewing | not offered                  | App Store subscription only   |
| Open APK, on GitHub Releases | free                         | works offline, as on the web | the website's payment methods |

The store builds never show or link to the website's payment methods, since both stores forbid steering users to another way to pay. An account paid on the website still logs in to every build.

The App Store can't charge a yearly price for the download itself, since a paid app is a one-time purchase. The iOS app is therefore a free download whose signup ends on a paywall selling an auto-renewing yearly subscription, with no way past it. The signup creates the account first, as on the web, and the purchase carries a random token the server maps to that account. An account that never pays is deleted like any unpaid web signup, and StoreKit hands an interrupted purchase back on the next launch, so the app finishes it then.

The server keeps each store subscription beside the account, takes its expiry date from the store, and learns renewals, cancellations and refunds from the stores' notifications. The account is paid until the later of its web `paidUntil` and its store subscription's expiry.

## Phase 1: first Android build

- [x] 🤖 Add Capacitor 8 with `frontend/capacitor.config.ts` and the Android project, with the app id `one.naito.wallet`.
- [x] 🤖 Add the native build mode: `ssr: false`, no service worker, `appOrigin()` for the API and for greeting links.
- [x] 🤖 Allow the Android origin `https://localhost` in the backend's CORS config.
- [x] 🤖 Add `.github/workflows/build-android.yml`, which builds a debug APK on every push to `dev` or `prod` that touches the frontend, and on demand.
- [ ] 👤 Push to `dev`, so the backend with the new CORS origin deploys and the workflow runs.
- [ ] 👤 Download the APK from the workflow run's artifacts, install it on an Android phone (allow installs from unknown sources), then log in, sync, and use a wallet offline.

## Phase 2: behaving like an app

Must be done before any store release.

- [ ] 🤖 A build flag for the three builds, and a Play product flavour of the Android project beside the open one.
- [ ] 🤖 The login page as the app's home page, with the same choice between logging in, signing up and using the app without an account as on the web, except on iOS.
- [ ] 🤖 The QR scanner and receipt photos. Declare the camera permission in the Android manifest and `Info.plist`, and check that `getUserMedia` works in both WebViews.
- [ ] 🤖 Icons and splash screen, generated from `favicon.svg` like `scripts/icons.mjs` does for the web, and the status bar colour following the theme.
- [ ] 🤖 Safe areas: the notch and the gesture bar, through `env(safe-area-inset-*)`.
- [ ] 🤖 The Android back button closes overlays and goes back, through `useModalHistory`'s history entries. Check it, since Capacitor only goes back in the WebView's history and otherwise exits.
- [ ] 🤖 Links to other sites, such as the naito.one docs, open in the system browser.

## Phase 3: native integrations

- [ ] 🤖 Unlocking with biometrics on a trusted device. The app keeps the account keys' seed in the Android Keystore or the iOS Keychain, behind the fingerprint or face check, so it never stores the password and skips the key derivation. Changing the password replaces it, and logging out deletes it. The security whitepaper gets the new threat: whoever unlocks the phone's biometrics unlocks the wallet.
- [ ] 🤖 Exports. `downloadFile` clicks a blob link, which the Android WebView ignores. In the native build, write the file with `@capacitor/filesystem` and hand it to the share sheet with `@capacitor/share`.

To decide later: opening greeting links in the app (Android App Links and iOS Universal Links, which need `assetlinks.json` and `apple-app-site-association` served by the backend), and a home screen widget.

## Phase 4: store payments

- [ ] 🤖 Server: a table of store subscriptions, verification of a Google purchase token through the Play Developer API and of an Apple signed transaction through Apple's App Store Server Library, and endpoints for Google's real-time developer notifications and Apple's App Store Server Notifications.
- [ ] 🤖 Clients: the Play subscription page buying through Google Play Billing, and the iOS paywall buying through StoreKit, through a Capacitor plugin that wraps both.
- [ ] 🤖 The iOS paywall shows the price, the period, the automatic renewal and links to the terms and privacy policy, as App Store guideline 3.1.2 requires.
- [ ] 👤 Accept Apple's Paid Apps Agreement and Google's payments profile, with bank and tax details. Enrol in Apple's Small Business Program and check Google's subscription rate, both 15%.
- [ ] 👤 Create the yearly subscription product in both stores at 37 CHF.
- [ ] 👤 Update the terms of service and privacy policy: a store subscription is billed, renewed, cancelled and refunded by that store under its terms, and Apple or Google learn that the store account bought Naito Wallet.
- [ ] 👤 Test purchases with Google's license testers and Apple's sandbox accounts.

## Phase 5: Google Play

- [ ] 👤 Create a Google Play developer account ($25, once). A personal account created after November 2023 must run a closed test with at least 12 testers for 14 days before it can publish to production. An organisation account skips that, but needs a D-U-N-S number.
- [ ] 👤 Create the upload key. Keep a copy outside GitHub, since losing it means asking Google to reset it. With Docker and no local Java:

  ```bash
  docker run --rm -it -v "$PWD:/out" eclipse-temurin:21 keytool -genkeypair -v -keystore /out/upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
  ```

- [ ] 👤 Add the GitHub secrets `ANDROID_KEYSTORE_BASE64` (`base64 -w0 upload.jks`), `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`.
- [ ] 👤 In Google Cloud, create a service account, give it access to the app in Play Console, and store its JSON key as the secret `PLAY_SERVICE_ACCOUNT_JSON`.
- [ ] 👤 Create the app in Play Console, upload the first AAB by hand (Play requires it before the API can upload), and fill in the store listing, privacy policy URL, data safety form and content rating.
- [ ] 🤖 Sign release builds from those secrets, take `versionName` from the root `package.json` and `versionCode` from the run number, and build an AAB.
- [ ] 🤖 Upload `dev` builds to the internal testing track and `prod` builds to production, through the Play Developer API.

## Phase 6: iOS

The build runs on GitHub's macOS runners, signing uses an App Store Connect API key, and fastlane uploads to TestFlight. Installing from TestFlight works on iPhone and iPad alike.

- [ ] 👤 Join the Apple Developer Program ($99 a year). As an organisation it needs a D-U-N-S number, and the store shows the organisation's name instead of a personal one.
- [ ] 👤 In App Store Connect, register the bundle id `one.naito.wallet`, create the app, and create an API key with the App Manager role. Store the issuer id, key id and `.p8` file as the secrets `ASC_ISSUER_ID`, `ASC_KEY_ID` and `ASC_KEY_P8`.
- [ ] 👤 Create an empty private repo for fastlane `match`, which stores the signing certificate and profile encrypted, and store its password as `MATCH_PASSWORD` plus a deploy key as `MATCH_DEPLOY_KEY`.
- [ ] 👤 Add the people testing on their own devices as App Store Connect users and internal testers. Internal testers need no Apple review and get each build minutes after the upload.
- [ ] 🤖 Add the iOS project, generated once on a macOS runner and committed, and allow `capacitor://localhost` in the backend's CORS config.
- [ ] 🤖 Add the workflow: build on macOS, sign through `match`, upload to TestFlight.
- [ ] 🤖 Check PGlite early in WKWebView: its worker, the WebAssembly and IndexedDB persistence. This is the riskiest part of the iOS app, so it gets a TestFlight build before Phase 2 is finished.
- [ ] 👤 Store listing, privacy nutrition labels and review notes, including a test account for the reviewer.
