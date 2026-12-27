# Secrets

Every secret the app, its builds and its deployment use: where it is set, and where to get or how to make it.

Keep a copy of each one in the password manager, under the name used here. GitHub and Coolify don't show a secret again once it is saved.

## Server

The backend reads these as Encore secrets. Locally they go in `backend/.secrets.local.cue` under the Encore name, as [setup.md](setup.md#local-secrets-and-settings) shows. On a deployed server they are environment variables of the app in Coolify, one app for `dev` and one for `prod`, which `backend/infra.<branch>.json` maps to the Encore names.

| Encore name           | Coolify variable        |
| --------------------- | ----------------------- |
| —                     | `DB_PASSWORD`           |
| `AdminToken`          | `ADMIN_TOKEN`           |
| `PayrexxInstance`     | `PAYREXX_INSTANCE`      |
| `PayrexxApiKey`       | `PAYREXX_API_KEY`       |
| `PayrexxWebhookKey`   | `PAYREXX_WEBHOOK_KEY`   |
| `BTCPayUrl`           | `BTCPAY_URL`            |
| `BTCPayStoreId`       | `BTCPAY_STORE_ID`       |
| `BTCPayApiKey`        | `BTCPAY_API_KEY`        |
| `BTCPayWebhookSecret` | `BTCPAY_WEBHOOK_SECRET` |
| `StoreAccountKey`     | `STORE_ACCOUNT_KEY`     |
| `PlayServiceAccount`  | `PLAY_SERVICE_ACCOUNT`  |
| `AppStoreIssuerId`    | `APP_STORE_ISSUER_ID`   |
| `AppStoreKeyId`       | `APP_STORE_KEY_ID`      |
| `AppStorePrivateKey`  | `APP_STORE_PRIVATE_KEY` |

### Database

`DB_PASSWORD` is the password of the environment's Postgres resource in Coolify, shown on that resource's page. The database host is written in `backend/infra.<branch>.json`. Locally, Encore provisions the database itself and needs no password.

### Admin token

`AdminToken` is what admin requests send in `X-Admin-Token`. Generate one with `npm run admin-token:generate` from `backend/`. A request that reads it while it is missing fails with a 500.

### Payrexx

The three Payrexx secrets come from a Payrexx instance: one whose payment providers are in test mode locally and on `dev`, the live one on `prod`. Without all three, the app offers no card, TWINT, Alipay or WeChat Pay, and a server with neither Payrexx nor BTCPay takes no payments and lets every account sync for free.

1. `PayrexxInstance` is the instance's name, which is the subdomain of its `payrexx.com` address.
2. Create an API key. That is `PayrexxApiKey`.
3. Activate each method the app offers in one payment provider: Visa, Mastercard, American Express, TWINT, Alipay and WeChat Pay.
4. Add a webhook pointing at `https://<domain>/api/deposits/payrexx`, with the domain of the environment that uses the instance, of type JSON, in the newest version, for transactions, with "Retry on failure" on. Its signing key is `PayrexxWebhookKey`.
5. Enable English, German, French and Spanish as languages of the payment page. The app opens the page in the user's language, or in English when Payrexx doesn't have it.

Use one instance per environment. An instance sends every payment to each of its webhooks, and an environment refunds a payment that matches none of its deposits, so two environments on one instance would refund each other's payments. As a safeguard, production ignores test payments and every other environment ignores real ones.

### BTCPay

The BTCPay secrets let the server take Bitcoin through a BTCPay Server store. Without the first three, the app offers no Bitcoin.

1. `BTCPayUrl` is the BTCPay Server's address, without a trailing slash. `BTCPayStoreId` is in the store's settings.
2. Create an API key for the store with the permissions to create invoices, view invoices and manage invoice status (`btcpay.store.cancreateinvoice`, `btcpay.store.canviewinvoices`, `btcpay.store.canmanageinvoicestatus`). That is `BTCPayApiKey`.
3. Add a store webhook pointing at `https://<domain>/api/deposits/btcpay`, with automatic redelivery on, a secret, and every event whose name starts with "Invoice". That secret is `BTCPayWebhookSecret`.

### App stores

These let the server sell the subscription through Google Play and the App Store. A store sells nothing without `StoreAccountKey` and its own secrets.

- **`StoreAccountKey`** is any random string, such as `openssl rand -base64 32`. Every purchase carries an id for the account, which the server derives from it, so the stores can't tell which account bought. Changing it stops purchases made before the change from being restored on a new device.
- **`PlayServiceAccount`** is a JSON key of the Google Cloud service account `naito-wallet`, which is invited to the Play Console with permission to view financial data and manage orders. Create a key in Google Cloud under IAM → Service accounts → naito-wallet → Keys.
- **`AppStoreIssuerId`, `AppStoreKeyId` and `AppStorePrivateKey`** are an In-App Purchase key, created in App Store Connect under Users and Access → Integrations → In-App Purchase. Apple names the downloaded file `SubscriptionKey_<key id>.p8`, and `AppStorePrivateKey` is its PEM text. The issuer id is shown above the list of keys. This is a different key from the App Store Connect API key the iOS build uses.

## GitHub Actions

Repository secrets, under Settings → Secrets and variables → Actions. `GITHUB_TOKEN` is provided by GitHub and needs nothing.

### Deployment

- **`COOLIFY_TOKEN`** is a Coolify API token with permission to deploy, created in Coolify under Keys & Tokens → API tokens. `build-push-deploy.yml` sends it to start a deploy after pushing the image.
- **`PAT_WWW_TOKEN`** is a GitHub personal access token that can dispatch workflows on `naito-one/one.naito.www`. `build-push-deploy.yml` uses it to rebuild naito.one after a release. Create a fine-grained token in GitHub under Settings → Developer settings → Personal access tokens, for that repository only, with read and write access to its contents.

### WEBCAT

- **`WEBCAT_KEY`** signs the web files of `dev`, and lives in the environment `signing-dev`. [WEBCAT](../living/webcat.md#setting-up-a-domain) tells how to create it.

### Android

- **`ANDROID_KEYSTORE_BASE64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS` and `ANDROID_KEY_PASSWORD`** sign the APK and the AAB. They are the upload keystore in base64 (`base64 -w0 upload.jks`), its password, the name of the key inside it and that key's password. A PKCS12 keystore, the default since Java 9, uses the keystore password for the key too. `keytool -list -keystore upload.jks` shows the alias. The keystore was made with:

  ```bash
  docker run --rm -it -v "$PWD:/out" eclipse-temurin:21 keytool -genkeypair -v -keystore /out/upload.jks -alias upload -keyalg RSA -keysize 4096 -validity 10000
  ```

  A new upload key has to be registered in the Play Console under Test and release → App integrity before Play accepts builds signed with it, and phones holding the OSS APK have to uninstall it once. Its fingerprint also goes in `frontend/public/.well-known/assetlinks.json` and in the documentation, under [Checking the APK](https://naito.one/wallet/docs/security-and-privacy#checking-the-apk).

- **`PLAY_SERVICE_ACCOUNT_JSON`** is a JSON key of a Google Cloud service account that can release to the internal testing and production tracks in the Play Console. `build-android.yml` uses it to upload `dev` and `prod` builds, and skips the upload while it is missing. Create a key the same way as `PlayServiceAccount`.

### iOS

- **`ASC_ISSUER_ID`, `ASC_KEY_ID` and `ASC_KEY_P8`** are an App Store Connect API key with the App Manager role, created in App Store Connect under Users and Access → Integrations → App Store Connect API. Apple names the downloaded file `AuthKey_<key id>.p8`, and `ASC_KEY_P8` is its text. fastlane uses it to create the signing certificate and upload to TestFlight.
- **`MATCH_PASSWORD`** encrypts the signing certificate and profiles that fastlane `match` keeps in the private `ios-certificates` repo. To replace it, empty that repo, revoke the distribution certificate in the Apple Developer portal, set a new password and run the iOS build, which creates a new certificate.
- **`MATCH_DEPLOY_KEY`** is an SSH private key, made with `ssh-keygen -t ed25519`. Its public half is a deploy key with write access on `ios-certificates`, under that repo's Settings → Deploy keys.

## Coolify

Settings of the server rather than of the app.

- **The `read:packages` token** is a GitHub personal access token (classic) with only the `read:packages` scope. Coolify logs in to `ghcr.io` with it to pull the app's image, as the registry credentials of the server. Create it in GitHub under Settings → Developer settings → Personal access tokens.
- **`SERVICE_PASSWORD_GRAFANA`** is Grafana's `admin` password. Coolify generates it and shows it on the service.
- **`SMTP_PASSWORD`** is the password of the support@naito.one mailbox, through which Grafana sends alerts. It is set on the Grafana service.
- **The `grafana` database roles' passwords** are generated by `grafana/setup.sh` and live only in `/data/naito-grafana/provisioning/datasources/naito.yaml` on the server.
