# Releasing

The root `package.json`'s `version` is the app's one version. The app ships as one Docker image, so neither the backend nor the frontend carries its own.

## Cutting a release

On `dev`, with every change committed, run from the repo root:

```bash
pnpm release 1.3.0
```

`scripts/release.mjs` makes the release commit, `Release 1.3.0`, which holds nothing else:

- `CHANGELOG.md`'s `[Unreleased]` section becomes `[1.3.0]` with today's date, under a new empty `[Unreleased]`.
- The root `package.json` takes the new version.
- `frontend/app/db/releaseFixture.sql` is written again, so the next release's migrations are tested against this one's data, as "A migration that fails on a device" in [database.md](database.md) describes. A test fails when the fixture's version isn't the root `package.json`'s, so CI refuses a release whose fixture wasn't written.

Then merge that commit into `prod` and push `prod`.

## What a push to `prod` does

`.github/workflows/build-push-deploy.yml`'s `release` job publishes a GitHub Release tagged `v1.3.0`, with the OSS APK attached. Its notes, written by `scripts/get-release-notes.mjs`, are the version's section of the changelog verbatim, then the date the release's source code becomes Apache 2.0, two years later. It fails if the version was bumped but the changelog has no section for it. The same push uploads the Play bundle to the production track as a draft, the iOS build to TestFlight, and the SDK to npm as a staged version, which a maintainer approves in the package's Staged Packages tab on npmjs.com.

The APK and the Docker image are attested: GitHub signs a statement of which commit and workflow built them, and logs it publicly. `gh attestation verify` checks it:

```bash
gh attestation verify naito-wallet-1.4.0.apk --repo naito-one/one.naito.wallet
gh attestation verify oci://ghcr.io/naito-one/one.naito.wallet:prod --repo naito-one/one.naito.wallet
```

When a release for that version already exists, the Android and iOS builds and the release are all skipped. So redeploying `prod` without a version bump, such as for a hotfix, is safe and creates nothing.
