# Naito Wallet Security Whitepaper

Status: living document, merged from the original wallet notes and adapted from a related zero-knowledge architecture written for a different (admin-mediated, closed-membership) system. Sections below are marked **(adapted)** where they were reframed from that source rather than written fresh for the wallet's peer-to-peer, self-service context. Cross-reference: Trello card "Security Whitepaper [6h]", currently In Progress.

## Introduction

### Execution environments

Primarily a browser (desktop and mobile web), with a native mobile wrapper planned (see roadmap). All cryptographic operations run client-side; the server never sees plaintext data or key material.

### Threat model

The server is assumed **honest-but-curious and potentially fully compromised**: an attacker may obtain full read access to the database, and may be able to modify backend code without immediate detection. Under this model:

- The server must never be able to derive plaintext data from what it stores, even with full database access.
- A MITM attack by the server operator is not possible in the crypto layer, because clients never send decryption keys to the server.
- The server _can_ still delete or corrupt data (see "Tamper-proof" limitations in `access-control.md`), and _can_ serve a modified frontend to a specific target (see "Malicious frontend" below) — these are accepted, documented residual risks, not solved by the encryption layer itself.

### Desired properties

Verified, Anonymous, Shared, Revocable, Tamper-proof (see `access-control.md` for the full definitions and how each is achieved) — plus Post-Compromise Security (PCS) on password/key compromise. Forward Secrecy (FS) is explicitly **not** a property this architecture provides in general (see below); a bounded, opt-in form of FS is possible via frequent key rotation.

## Notation

Crypto-agility — the ability to substitute libraries/algorithms for each primitive — is a first-class design goal, for portability, for trading off performance against the target execution environment, and to allow tightening or relaxing specific properties without a full redesign.

- `PRG(L)`: the platform-provided cryptographically-secure pseudo-random generator, returning `L` bytes.
- `KDF(pwd, salt)`: key derivation function. **v1 default: scrypt** (per [RFC 7914](https://datatracker.ietf.org/doc/html/rfc7914)); argon2id (memory-hard, per [RFC 9106](https://datatracker.ietf.org/doc/html/rfc9106)) remains available for crypto-agility.
- `SymEnc(K, m, ad)`: authenticated symmetric encryption. **v1 default: XChaCha20-Poly1305** ([RFC 8439](https://datatracker.ietf.org/doc/html/rfc8439), [draft-irtf-cfrg-xchacha](https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha-03)); AES-256-GCM-SIV remains available for crypto-agility.
- Key agreement / signatures: **v1 ships hybrid post-quantum + classical from day one** (locked decision): `ML-KEM1024-P384` ([draft-irtf-cfrg-concrete-hybrid-kems](https://cfrg.github.io/draft-irtf-cfrg-concrete-hybrid-kems/draft-irtf-cfrg-concrete-hybrid-kems.html#name-mlkem1024-p384)) for key encapsulation, and `ML-DSA-87` for signatures (ML-KEM is a KEM only and gives no sender-authentication guarantee on its own, so it is paired with ML-DSA for signing). `KGen(seed)` derives a keypair `PK, SK`. `Encap(PK_b, SK_b, PK_a)` derives a shared secret and ciphertext between Bob and Alice from Bob's keypair and Alice's public key; `Decap(SK_a, cipher_ba)` derives the same shared secret from Alice's private key and that ciphertext.
- `sHASH` (identity/password hashing): **argon2id**. `cHASH` (general-purpose hashing, e.g. of public keys for the known-users flow): acts like `KDF` above, kept notationally distinct from `sHASH` since they're used for different domains.
- `x||y` denotes concatenation. `x[i..j]` denotes bytes `i` through `j` inclusive.

## Key derivation: why keys are derived from the password, not stored wrapped **(adapted)**

Two designs exist for a user's long-term keypair:

1. **Random generation + password-wrapped storage** (CryptPad's approach): the keypair is generated randomly and stored server-side, encrypted under a key derived from the password.
2. **Password-derived keys** (this architecture): the keypair is derived deterministically from `KDF(password, salt)`. No wrapped blob is stored server-side.

Under password compromise, both designs leak the same thing — the long-term keys — so the indirection through a stored blob buys no security against the primary threat. Its only real difference is that it lets a user "change their password" without rotating the keys, which is not the safety feature it appears to be: if the old password was ever exposed, the keys it derived (or unwraps) must be considered compromised regardless of what the current password is, since an attacker who captured an old database copy can still brute-force the old password offline and recover keys that were never rotated. We therefore reject that pattern as, in effect, a UI element that no longer performs its original function once the server can't hold plaintext keys.

Password-derived keys also: remove a category of stored server-side secret (nothing to target for offline brute-force beyond the auth verifier itself), collapse trust onto the one secret the user already has to protect, and avoid a server round-trip to fetch key material.

The accepted tradeoff: if a user forgets their password, their keys are irrecoverably lost, identically to the wrapped-key design (which also has no recovery path). See "Registration & login" for how the wallet's self-service, no-admin context handles this differently from the source design this reasoning was adapted from (which relied on an admin to mediate recovery).

`getMasterAndAuthKeys`: `KDF(password, salt)` produces a 128-byte output; the first 64 bytes are the master key (seed for the asymmetric keypairs), the last 64 are the authentication key (hashed again server-side and used purely for login, never for decryption).

## Registration & login

- **No password reset.** Consistent with the key-derivation argument above: if the password is lost, the derived keys are lost with it, and there is no admin in this peer-to-peer architecture to mediate recovery. This is documented as an explicit, permanent user-facing limitation, not a gap to close later.
- **Password rotation while logged in is supported.** Since the user still knows their current password, rotation derives a fresh keypair from the new password and re-encrypts everything under it (see "Key rotation" below) — this is a genuine security operation, not the "security theater" rejected above, because it actually replaces the key material.
- Registration: user picks a username (a random one is provided by default for privacy) and password; a random 32-byte salt is generated; `KDF` derives the master/auth key split; the asymmetric keypair is derived deterministically from the master key; the salt, username (see "Username privacy"), and public key are sent to the server; the auth key is hashed again server-side (argon2) before storage, so the server never stores anything that alone lets it derive the master key.
- Login: client requests the salt for a username (server returns a random-looking salt for unknown usernames too, to avoid username enumeration by response shape); client re-derives master/auth keys locally; the hashed auth key is sent for verification.

## Key rotation & Post-Compromise Security **(adapted)**

Two related questions, both resolved the same way: **rotate fully, don't chain.**

**Why not master-key chaining** (Filen's approach: keep the old master key recoverable, wrapped under the new one, so old data stays readable without bulk re-encryption): it protects _new_ data after a password change but leaves the entire pre-change history permanently decryptable by anyone who has the old password — including from a database dump obtained long after the change. In a system where data can be shared, one user's old leaked password leaves shared data exposed indefinitely, even though the UI implies the breach was remediated. We reject this: password rotation re-encrypts everything under the new key, so a database dump obtained after rotation is useless to someone who only has the old password.

**Domain-level rotation on revoke** is specified in `access-control.md` and is the wallet-specific instance of the same principle: revoking a share must rotate the domain key and re-encrypt, not just delete an access row, for the same reason (a copy of old ciphertext plus a remembered key is still a working decryption).

Because there is no admin in this architecture, key rotation triggered by _suspected_ (not just actual) password compromise is the user's own responsibility, initiated the same way as a normal password rotation. This is a genuine usability gap relative to an org-mediated design (a user who doesn't realize their password leaked won't rotate), accepted as a tradeoff of the peer-to-peer, no-admin model. It's worth revisiting if the wallet ever needs a shared/organizational tier.

## Forward secrecy: not generally achievable **(adapted)**

By design, this architecture lacks Forward Secrecy (FS): full history sync is a core requirement (a client needs to reconstruct all past transactions offline), so there is no ratcheting of per-message/per-row keys the way Signal does. A database dump plus a subsequently-compromised password can decrypt historical data.

A **bounded, opt-in FS** is possible by rotating keys frequently: each rotation makes the previously-encrypted data unreadable under the new key (the old ciphertext still exists until superseded, but a _freshly obtained_ dump after rotation won't decrypt with a subsequently-compromised old password). This turns compromise into a race — an attacker needs a database copy that is fresh relative to when they obtain the password — but is not a substitute for real FS and is not planned as a default v1 behavior; it remains an option to revisit if threat modeling for a specific deployment (e.g. a higher-risk shared/organizational use case) calls for it.

## Wallet sharing & identity validation

The full protocol — how a wallet owner grants another registered user access without the server ever learning who is connected to whom beyond public keys — is specified in `access-control.md` ("Sharing flow" and the sections around it). In brief: the two users establish a verified identity link directly with each other (never via the server), which is then reusable to wrap any wallet's symmetric key for the other person using standard key-agreement (`Encap`/`Decap`, see Notation). This is also the mechanism that resolves the original open question of validating a public key's fingerprint through a secure channel — validation happens once, at identity-link time, not per share.

## Data encryption

All recods in a wallet are encrypted with a single random key (with the crypto primitives chosen, it is safe to encrypt many rows using the same key. This heavily reduces the the encryption roundtrips and the complexity of the app. The use of random nonces avoids deterministic-encryption leakage across rows).

Column names and the routing metadata needed by the sync engine (`id`, `op_time`, `deleted`, the domain/wallet identifier) are **not** encrypted — the server needs them to route and order sync operations and enforce access at the collection level (see `architecture.md`). Everything else in a row's payload is encrypted.

## Known threats & mitigations

- **Nickname spoofing in the sharing flow**: see `access-control.md` — mitigated by binding the nickname into the hash/signature domain rather than hashing/signing the raw key alone.
- **Malicious/modified frontend**: since the server is assumed potentially compromised, a targeted attacker who can serve a modified frontend to one user can capture their password directly, bypassing the encryption layer entirely. No fully satisfying mitigation exists client-side (a self-signature-checking frontend can have the check itself removed); the only meaningful mitigations are operational — a reproducible, auditable build; monitoring for unexpected frontend changes; and accepting this as a residual risk of any web-delivered E2EE app that isn't shipped as a signed native binary.
- **Chosen-plaintext attacks against a known public key**: mitigated by the random per-operation nonces described under "Data encryption" — the wallet key itself is never directly exposed to attacker-chosen plaintext in a way that would let a CPA distinguish it, since every encryption under it is freshly nonce-randomized.
- **Credential compromise catalog** (adapted from the source whitepaper's incident-response section; kept here as user-facing guidance since there is no admin to run an incident response process): unattended unlocked devices, unencrypted credential storage, weak/reused passwords, coercion, and phishing are all password-access vectors with no cryptographic mitigation — only operational ones (device locking, reputable password managers, full-disk encryption, unique strong passwords, user education). Coercion and phishing remain the most likely vectors even under best practices; there is no technical fix for either.

## Username privacy

The username is not required to be an email or otherwise identifying; it is used only to look up a salt at login. Personal data beyond the username is stored encrypted under the row/domain scheme above, not the username itself. (Open question, not yet decided: whether to hash the username server-side, as the adapted source design does, to avoid it ever appearing in plaintext in the database — currently not required to look up salts, but changes the enumeration-resistance properties of "unknown username" responses.). Probably we give the user a random username, and we store it in plaintext. Possibly with the option for a custom username.

## Deterministic encryption

Not a concern despite one symmetric key being shared across every record in a wallet (see "Data encryption"): each encryption operation uses a fresh random nonce, so two records with identical plaintext still produce different ciphertext. XChaCha20-Poly1305's extended 192-bit nonce is large enough that random-nonce collision risk stays negligible even across a wallet's realistic transaction volume, all encrypted under the same key — unlike constructions with a 96-bit nonce (plain ChaCha20-Poly1305, AES-GCM), where collision risk from random nonce generation alone becomes meaningful well before 2^32 messages under one key. This is also the real justification behind "one key per wallet" in "Data encryption": nonce-space exhaustion, not key reuse itself, is the constraint that actually matters here, and XChaCha20's nonce space comfortably clears it.

## Right to be forgotten & backups

Deleting a user's data removes it from the live database; it may still exist in backups for the backup retention window. The wallet does not currently have (and, absent an admin/org structure, has less need for) the "export a backup blob under a known throwaway credential" procedure used in the adapted source design — regular encrypted server-side backups for disaster recovery are sufficient here, since restoring them doesn't require reconstructing any specific user's session, only the ciphertext and metadata as they were. This should be revisited once a concrete backup/retention policy is decided (tracked as part of the "Web app Dev & Prod envs" and "Documentation" Trello cards).

## Open items

- Nickname-spoofing mitigation (above) needs to land before the sharing flow ships — not a later hardening pass.
- Username hashing: decide and document (see "Username privacy").
- 2FA: the honest-but-curious/full-compromise threat model this whitepaper assumes means 2FA adds little against an attacker who already has the password and server access (they don't need to log in to have the ciphertext); it may still be worth adding as a UX-layer safeguard against simple credential-stuffing/phishing on the auth endpoint specifically — not yet decided for v1.
- Payment validation section: intentionally left for the "Payment system [18h]" Trello card, since it depends on which payment processor is chosen.
