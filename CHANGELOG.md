# Changelog

All notable changes to naito Wallet are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versioning follows [Semantic Versioning](https://semver.org/).

Add entries under `## [Unreleased]` as you work, grouped under `### Added`, `### Changed`, `### Fixed`, `### Removed`, `### Deprecated` or `### Security` — only the categories that apply. When cutting a release: rename `[Unreleased]` to the new version and date (`## [0.1.0] - 2026-09-10`), bump `version` in the root `package.json` to match, and start a fresh empty `[Unreleased]` above it. The root `package.json` is the single canonical version for the app — it ships as one Docker image, so neither the backend nor the frontend carries its own.

On push to the `prod` branch, `.github/workflows/build-push-deploy.yml` reads the section matching the current version verbatim and publishes it as the GitHub Release notes — see `scripts/get-release-notes.mjs`. A push that doesn't correspond to a version bump (a hotfix redeploy) is safe: the workflow only creates a release the first time it sees that version's tag, and skips it otherwise.

## [Unreleased]

## [1.0.1] - 2026-12-17

### Fixed

- Typing the code of a currency missing from the list, such as CZK, now picks it, instead of asking to create it as a custom currency and then saying it already exists

## [1.0.0] - 2026-12-15

naito Wallet first public release
