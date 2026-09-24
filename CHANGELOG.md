# Changelog

All notable changes to Naito Wallet are documented here. The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versioning follows [Semantic Versioning](https://semver.org/).

Add entries under `## [Unreleased]` as you work, grouped under `### Added`, `### Changed`, `### Fixed`, `### Removed`, `### Deprecated` or `### Security` — only the categories that apply. When cutting a release: rename `[Unreleased]` to the new version and date (`## [0.1.0] - 2026-09-10`), bump `version` in `backend/package.json` to match, and start a fresh empty `[Unreleased]` above it. `backend/package.json` is the single canonical version for the app — it ships as one Docker image, so the frontend doesn't carry its own.

On push to the `prod` branch, `.github/workflows/build-push-deploy.yml` reads the section matching the current version verbatim and publishes it as the GitHub Release notes — see `scripts/get-release-notes.mjs`. A push that doesn't correspond to a version bump (a hotfix redeploy) is safe: the workflow only creates a release the first time it sees that version's tag, and skips it otherwise.

## [Unreleased]

### Security

- A device holding a wallet whose owner reissued its grant under new keys, such as after changing their password, uploads nothing to it until the user verifies the owner again, so no change goes up under a key the owner no longer uses.
- Production traffic is now redirected from HTTP to HTTPS at the load balancer, and responses carry HSTS and baseline hardening headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`).
- Authenticated endpoints, the sync stream included, take a session token as `Authorization: Bearer <token>` instead of accepting a bare username.
- Wallet data is now end-to-end encrypted before it reaches the server: every synced row's non-identifying columns are sealed into `payload` under the wallet's domain key, with the row's plaintext columns bound in as associated data, replacing the placeholder `unsealed` payload format. Key encapsulation and signing default to hybrid ML-KEM-1024/P-521 and ML-DSA-87/P-521, alongside bare and classical-only alternatives (`docs/security-whitepaper.md`).
- The column naming the cipher suite a value was produced under is now `cipherSuite` everywhere it appears, instead of `method` on sealed rows and `wallet_grants` grants and `keyMethod` on `users` accounts.
- An account's `cipherSuite` names its KDF as well as its KEM and signer, and a grant's names its KEM, KDF and AEAD, so neither depends on the app's current defaults to be read. Logging in derives keys under the account's own suite, and refuses one whose KDF is unfit for a password.
- Logging out ends the session on the server too, and forgets the account's keys and every wallet key on the device.
- Logging out clears the local database, after warning about changes not uploaded yet. Logging in as someone else over a stored session clears it too.
- The server enforces access levels: a user with read access to a wallet can no longer write to it, or share it with anyone.
- Deleting or leaving a wallet removes its accounts, records and everything else in it from the device.
- Revoking someone's access to a wallet gives it a new key: every row, deleted ones included, is re-encrypted and uploaded again while the server refuses the wallet to every other session, and the key is wrapped again for everyone who keeps access. An interrupted rotation resumes where it stopped.
- Changing your password first gives every wallet you own a new key, since the old password unwraps the old ones.
- Only a wallet's owner can share it.
- A write racing a revocation or the start of a key rotation can no longer land after it: the server checks access and stores a batch in one transaction, holding the caller's grant until the batch is stored, and setting the rotation flag waits for writes already in flight.
- A wallet's owner can no longer downgrade their own access, which would have left nobody able to share, revoke or rotate the wallet.
- Revoking someone's access now asks the owner to confirm the full list of people who keep access, with the version and verification date of each one's verified keys, so a known user the server replayed under an old key is visible before the wallet is rewrapped for them.
- A revoked user can no longer restore their own access: someone holding a grant can drop it, and nothing else. A key rotation rewraps the new key for exactly the people the owner confirmed.
- A grant's signature covers the key it wraps, so the server can no longer hand someone a key of its own choosing. Existing grants stop verifying and need to be issued again.
- A device never goes back to an older key the server replays, and never takes a peer's key for a wallet it created. It keeps the grant each wallet's key came from until logout.
- Values the server adds beside an encrypted row are ignored, a row served as another table's no longer opens, the links between records, planned payments and labels are sealed too, and a row delivered for one wallet that belongs to another is refused.
- Changing your password replaces your keys before giving your wallets new keys, and asks you to confirm who keeps access to each one. The server refuses a change that leaves out a grant or a known user, and a password change ends every other session in the same step.
- Logging out, changing your password or a session expiring now also ends sync connections already open.
- Only a wallet's owner can issue or change grants on it, which the server now enforces.
- The server refuses rows dated more than five minutes ahead of its clock, and malformed rows, as invalid rather than as an internal error. A device whose clock runs ahead keeps such rows and sends them again later.
- Logging in refuses a salt of the wrong length and an account that isn't post-quantum hybrid, and every key now depends on the username too. Existing accounts need to be created again.
- A device that was offline during a key rotation uploads its changes only once it holds the new key.
- Logging out clears the device before forgetting the session, so a failed clear can be retried, and other open tabs forget their keys too.
- A known user whose latest verification was deleted is no longer trusted through an older one.

### Added

- The app can be used without an account: wallets are created, renamed, forked and deleted with no session at all, and the data stays on the device. Creating an account later, or logging into one, claims every wallet made that way and syncs it.

- The login page's language selector lists every language the app is translated into, and switching picks it up right away.

- The app is available in French.

- Logging in or signing up asks the browser to keep the local database, so it isn't evicted when the device runs short of room, along with anything written offline that hasn't been uploaded yet.

- The local database runs in a web worker that every open tab shares through a leader election, so the app can be used in several tabs at once. A tab that is hidden closes its sync streams and its connection to that worker, so the browser can restore the page from its back/forward cache, and opens them again when it does. A session on a device the user didn't trust is still discarded when its tab goes away, which by design limits it to one tab.

- Accounts: `POST /api/users` registers one and logs it in, `GET /api/users/:username/salt` returns the salt and cipher suite to derive the authentication key with, and `POST /api/sessions` and `DELETE /api/sessions/current` log in and out.

- `GET /api/wallets` returns the wallets a newly received access grant names, which the sync stream cannot push.
- Sharing a wallet: the grants a user issued sync on `wallet_grants_issued`, where they can share a wallet they hold, unshare it, or rewrite a grant's key material. The grants a user holds sync on `wallet_grants_held`, where they can claim a new wallet or drop their own access.
- The app syncs by itself: every change made on the device is uploaded as soon as the server is reachable, and each page downloads the data it shows, resuming where it last stopped.
- Greeting links: create a link introducing yourself, and open someone else's to check it against the keys the server publishes for them and add them to your known users, which sync across your devices.
- Share a wallet with a known user, with read or write access. A wallet someone shared with you opens once you have added them to your known users too.
- Change your password. Your keys change with it, along with every grant and known user depending on them, in one request, and every other device is logged out.
- A session that survived a reload unlocks with the password alone, without reaching the server.
- `GET /api/users/:id/keys` returns a user's published keys, and `PUT /api/users/current/keys` replaces the current user's.
- Fork a wallet: copy what your device holds of it into a new wallet you own, shared with no one. Useful when your access was revoked, its owner left, or it is locked by a rotation that can't complete.
- Known users carry a version, shown beside the date they were verified. Opening a greeting link that carries new keys for someone you already know offers to replace their entry with the next version.
- `POST /api/wallets/:id/rotation` and `DELETE /api/wallets/:id/rotation` set and clear a wallet's rotation flag. With `takeOver`, the owner moves the flag to their current session.
- A key rotation whose session ended before it completed, such as by expiring, can be continued from the home page after logging in again on the device that started it.
- The home page says when a wallet was revoked, is being rotated, or can't be read until its owner shares it again.

### Fixed

- A wallet whose owner changed their keys now reads as needing the owner to be verified again, and can't be renamed or shared until then, instead of looking usable.
- A wallet shared by someone not verified yet is listed on the home page under a placeholder name, with a prompt to verify them, instead of not showing at all.
- A device that saw a wallet being rotated by another session no longer keeps it locked until a restart when that rotation is abandoned.
- A row that arrives before the key it is sealed under, such as one re-encrypted during a rotation or a wallet shared by someone not verified yet, is kept and opened once the key arrives, instead of being skipped for good.
- The wallet list no longer flashes wallets as unreadable while unlocking the session.
- The server refuses a batch holding a row without an id, instead of dropping the row silently, and refuses any batch from a user who may only read.
- A newly created wallet uploads from the device that created it, instead of staying queued for want of its domain key.
- A wallet syncs to every device its owner logs in on, and again after logging back in following a reload, instead of only from the device that created it until a reload. Its rows are no longer skipped for good when they arrive before its key.
- Uploading a large batch through the sync engine no longer fails once it exceeds about 200 rows.
- Sync streams on tables with encrypted or key columns no longer hang without sending their initial sync; binary columns now travel as base64.
- Writes sent over a sync stream no longer fail on their timestamps.
- A sync stream that runs into an error, a refused connection included, now tells the client why and closes, instead of going silent.
- A dropped wallet grant stops the sync of the wallet and everything in it, streams already open included.
- A change made offline and uploaded later now reaches devices that synced in the meantime, instead of being skipped by their catch-up sync.
- Renaming or deleting a wallet held by more than one user is no longer silently dropped by the server.
- A read-only wallet you deleted appears again when it is shared with you anew, instead of staying hidden on your device.
- A wallet deleted from another session while this device was offline is deleted here too once it reconnects, instead of reading as revoked.
- A wallet its owner deleted now reads as revoked on the devices of everyone it was shared with, so they can keep or drop their copy, instead of vanishing from a device that was online when it happened.

### Changed

- Sharing a wallet, opening a shared one and creating a greeting link are faster: new grants and greetings derive their keys with HKDF-SHA-512 instead of scrypt. Existing ones still open.
- Logging in and registering are faster: scrypt runs once, on the password, and the keys derived from the master key use HKDF-SHA-512. An account's `cipherSuite` names both, so accounts registered before this change can no longer log in.
- The sync engine's WebSocket connection (`/api/sync`) no longer gets silently dropped by the load balancer after sitting idle — see `docs/deployment.md` §3.
- Static assets are now served with gzip compression and a Cache-Control policy (long-lived immutable caching for Nuxt's hashed build output, no caching for anything that can change between deploys).
- Opening a greeting link from someone you already verified with the same keys says so and links back to your known users, instead of asking you to verify them again.
- Deleting a wallet you own deletes it for everyone you shared it with, and deleting one someone else owns leaves it, whatever your access level.
- A wallet the server no longer has, such as one deleted while your device was offline, shows as revoked instead of retrying forever.
- Looking up an unknown username's salt answers 404 instead of a decoy salt, so deployments no longer need the `DECOY_SALT_KEY` environment variable.
- A malformed id in a request answers 400 instead of an internal error.
- Deleting or leaving a wallet, and continuing a key rotation an ended session left behind, now ask for confirmation in the app and spell out what happens, instead of the browser's own dialog.
- Copying a wallet shows the copy being made, and the button stays disabled until it is stored.
