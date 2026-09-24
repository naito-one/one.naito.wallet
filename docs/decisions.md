# Design decisions

A living record of the choices behind the design, the alternatives that were weighed and rejected, and the questions still open. `security-whitepaper.md` and `architecture.md` describe the system as it stands; this document explains why it stands that way, so those two never have to.

Entries move between sections as things get settled. Nothing here is a spec — if a statement here contradicts the whitepaper, the whitepaper is the design and this entry needs updating.

---

## Decided

### Long-term keys are derived from the password, not stored wrapped

**Decision.** The encryption and signing keypairs are derived deterministically from `PBKDF(password, salt)`. No wrapped key blob exists server-side.

**Rejected: random keypairs stored encrypted under a password-derived key** (CryptPad's approach, and Filen's). Under password compromise both designs leak exactly the same thing — the long-term keys — so the indirection buys nothing against the primary threat, while adding a stored ciphertext that an attacker with a database dump can grind offline.

Its one genuine difference is that it permits changing a password without rotating keys. That is not the feature it appears to be. If the old password was ever exposed, the keys it unwraps must be treated as compromised no matter what the current password is, because an attacker holding an old database copy can crack the old password later and recover keys that were never rotated. Offering a "change password" button that does not change the keys reproduces a control from server-authenticated systems, where it does revoke something, in a setting where it revokes nothing.

**Cost accepted.** A forgotten password is unrecoverable. This is not a cost relative to the alternative, which loses the keys in exactly the same way.

### No password recovery

**Decision.** None. No reset, no recovery codes, no administrator.

The reference architecture this design borrows from had an administrator who mediated recovery using pre-established shared secrets. That role does not survive translation: it exists in a closed-membership organisation where an admin is already trusted and reachable out of band. Naito Wallet is self-service and peer-to-peer, and introducing a privileged role capable of restoring access would create precisely the high-value target the architecture exists to eliminate.

**Considered: recovery codes** — a high-entropy secret generated at registration that wraps a copy of the master key. This does work, and it is a real option if support load ever demands it, but it converts the security of every account into the security of wherever users put that code, which in practice is worse than a password manager. Revisit only with evidence that lost passwords are a significant real-world problem.

### No second-factor authentication

**Decision.** None.

2FA protects a login endpoint. The adversary in this threat model controls the server and does not need to log in — it already holds every byte the endpoint would return, and a password alone decrypts a database copy without authenticating at all. The protection would be nominal, and the cost is concrete: TOTP requires no identifying data, but SMS requires a phone number and WebAuthn binds a device, and both cut against holding no data that links a user account to a person.

Revisit only if the threat model is ever relaxed — for a deployment where the server is trusted, 2FA becomes meaningful again.

### The username is random, system-assigned, and stored in plaintext

**Decision.** The server generates a random human-readable username and the client asks for one. Users cannot choose it. The server stores it as-is.

The server generates it to avoid loading a huge word list in the frontend, and because only it can see which usernames are taken. It draws two words from a curated English wordlist, joined by a dash, and hands back one no account holds. Nothing reserves the name, so a registration can still lose the unique constraint to a concurrent one and has to ask again.

The username is a unique handle, not a security parameter. Anonymity comes from it being meaningless, not from it being hidden. The design already requires a strong password kept in a password manager, and the username is expected to live beside it.

**Rejected: hashing the username server-side.** This would give CryptPad's "plausible deniability for accounts" — the server could not say whether a given username is registered. Against random usernames the property is close to vacuous, since guessing one is infeasible regardless, and it complicates the salt lookup at login for no practical gain.

**Rejected: user-chosen usernames.** A handle someone picks for themselves is the identifying link the design is trying not to hold. Offering it with a warning would mean most users defeat the property by accident.

### Sessions are opaque tokens, stored hashed

**Decision.** Logging in issues 32 random bytes as a bearer token. The server stores only its SHA-256 hash, in a `sessions` row, looks it up on every authenticated request, and deletes the row on logout. A session expires after 30 days without use; each use pushes that back, at most once a day so an active client does not write on every request. Expired rows are cleared when their user next logs in.

A fast hash is enough because the token is high-entropy, so there is nothing to grind. Hashing it at all keeps to the rule that a database dump yields nothing replayable.

**Rejected: signed tokens (JWT).** They save the lookup, but cannot be revoked before they expire without reintroducing a server-side list, so logout would mean nothing. One indexed lookup per request, and per WebSocket connection for sync, is not a cost worth avoiding.

**Rejected: an HttpOnly cookie.** It keeps the token from page scripts, but a script that can run in the page can already call the API from there, and the client keeps `MK` within its reach anyway. Encore's generated client carries headers on WebSocket connections too, so one header covers both transports and there is no CSRF to defend against.

### The authentication key is hashed with one fixed Argon2id configuration

**Decision.** `sHASH` is Argon2id through the native `@node-rs/argon2` package, at RFC 9106's second recommended option — 64 MiB, 3 passes, 4 lanes — with no method identifier beside it. The parameters are set explicitly, since the package's defaults are lower. `AK` is hashed as its canonical base64 text rather than its raw bytes, because the package's `verify` only accepts a password that is valid UTF-8; the encoding is one-to-one, so nothing is lost.

This is the one stored value outside crypto-agility, and a mild exception: the PHC string it is stored as already names the algorithm and its parameters, so raising the cost later only means hashing new values differently. Only moving off Argon2id would need more.

Its memory-hardness adds little. `AK` is 64 bytes of scrypt output, not a password, and an attacker grinding a weak password from a database dump can test each guess against the stored public keys instead, at the cost of one scrypt derivation and one key generation, never touching `sHASH`. The scrypt parameters are what protect a weak password. Argon2id is kept because the whitepaper specifies it and the cost of one hash per login is acceptable.

**Rejected: a WebAssembly or pure-JavaScript Argon2.** A native binding hashes off the event loop rather than blocking it, and several times faster.

**Rejected: the `argon2` package.** Also native, but slower than the Rust implementation, and it needs an install script to build or fetch its binding, where `@node-rs/argon2` ships one prebuilt package per platform.

### One symmetric key per wallet, not per record

**Decision.** A single `DOM_KEY` encrypts every record in a wallet.

**Rejected: a per-record key wrapped under the domain key** (which is what the encryption proof of concept implemented). It was motivated by a limit on the number of messages safely encryptable under one key — a real concern with 96-bit nonces, where random-nonce collision becomes non-negligible well before 2^32 messages. XChaCha20-Poly1305's 192-bit nonce removes that constraint entirely at any volume a personal finance wallet will ever reach, so the per-record key was defending against a problem the chosen primitive does not have, at the cost of an extra wrapped key on every row.

### Revocation re-encrypts the whole wallet

**Decision.** Revoking a user rotates the wallet's domain key _and_ re-encrypts every existing row under the new key, under a rotation lock.

**Rejected: rotate forward only, leave existing ciphertext under the old key.** This is cheaper and satisfies the literal requirement that future writes be unreadable. The argument for it is strong at first glance: a revoked user is a local-first client who already holds a fully decrypted copy of everything they could read, so re-encrypting the server's ciphertext un-shares nothing they do not already have.

It was rejected because the revoked user is not the only party who benefits from the old key. Leaving the history under a superseded key means any database dump obtained _later_ — by anyone who ever held that key, or by an adversary who obtains it — still yields the wallet's entire history. Re-encryption removes the old ciphertext from the server, so a dump taken after rotation is worth nothing to a holder of the old key. That is the same argument that rules out master key chaining below, applied to the domain key.

**Rejected: rotate now, re-encrypt lazily in the background.** Reaches the same end state eventually, but leaves a long-lived state in which rows are encrypted under two different keys at once, which every client must handle, and which the rotation lock cannot sensibly cover.

**Cost accepted.** Revocation is O(wallet size) work on the owner's device, held under a lock that blocks other clients' writes. See the open question on large wallets below.

**Side benefit.** Full re-encryption neutralises replaying a revoked grant to the revoked user. Reinstating their access row hands them a wrapped copy of a key that no longer decrypts anything stored. Replaying an old grant to a remaining holder is the other case, which re-encryption doesn't cover: see A grant's signed issue date orders it, below.

### Read/write access levels are enforced by the server, not cryptographically

**Decision.** The access grant carries a plaintext `access_level`; the synchronisation engine discards writes from read-only users.

**Rejected: cryptographic enforcement** (CryptPad's model — writers hold an additional signing key, the server verifies a signature before accepting a row, so even a malicious client cannot write). It is the only version that survives a compromised server, and it costs a second keypair per wallet, a signature on every row, and verification in the sync path.

It was rejected because it defends a property the system does not otherwise have. An adversary controlling the server can already delete, roll back, or refuse any row it likes; write integrity is not among the guarantees, and buying it for one narrow case while it fails generally is not worth the complexity. Confidentiality is unaffected either way — a read-only user is by definition someone who has been handed the ability to read.

Documented in the whitepaper as a product feature with an explicit note that it is not a security boundary. Revisit if write integrity ever becomes a goal in its own right, in which case it should be solved generally rather than for access levels alone.

### The known-users list syncs through the server, encrypted

**Decision.** Verified peers are held server-side as ordinary synchronised rows, encrypted under a key derived from the owner's master key, with the row id and owner id bound in as associated data. Each client keeps a decrypted copy in its local database, like any other synchronised table.

**Rejected: local-only storage.** Nothing to tamper with server-side, but every verified relationship would be lost with the device and would have to be re-established out of band on each new one. Multi-device is a core property of a local-first application; this is not an acceptable trade.

**Refinement to the original plan.** The intent was to _sign_ each entry with the owner's signing key so they could verify integrity when fetching it back. On inspection this is redundant: an AEAD tag under a key nobody else holds already provides exactly that tamper-evidence — a modified entry simply fails to decrypt. The signature is therefore not used, and the binding it was meant to provide (which entry belongs to whom) is achieved with associated data instead. Neither approach prevents rollback to an older genuinely-authored version, which remains a general limitation.

### Encrypted columns are sealed as one payload, not field by field

**Decision.** All encrypted columns of a row are serialised together and sealed as a single ciphertext.

**Rejected: one ciphertext per column** (what the proof of concept did). XChaCha20-Poly1305 adds 24 bytes of nonce and 16 of tag per operation; on a transaction record with roughly ten encrypted fields that is 400 bytes of overhead versus 40. Per-column encryption also leaks each field's length and reveals which optional fields are null, and buys nothing in exchange, since the server cannot act on individual columns it cannot read.

The consequence is that a server-side table keeps its identifier columns and its synchronisation metadata, and collapses every user-supplied value into one `payload` column.

### Foreign keys stay in plaintext

**Decision.** Identifiers — primary keys and foreign keys alike — are plaintext. Only user-supplied values are sealed.

The alternative was to encrypt foreign keys along with everything else, hiding the relational graph so the server would know only that a wallet contains some number of rows per table. That is genuinely more private, and it was the reading the first draft of the whitepaper was written against.

It was rejected because the privacy gained is small and the integrity lost is not. The server already learns row counts per table and the timing of every change from the routing metadata it cannot function without, so concealing the edges between rows hides less than it first appears. Meanwhile encrypting foreign keys would strip the server of foreign key constraints and cascading deletes, making referential integrity something every client has to maintain by itself — across devices that may be offline, disagreeing, and applying last-write-wins to rows whose parents another device has deleted.

The exposure is bounded by binding every plaintext column into the payload's associated data: the server can observe the graph but cannot rewrite it without the row failing to decrypt.

**Accepted cost.** An observer with database access can count a user's accounts and records, see the distribution of records across accounts and categories, and watch it change over time. No content, no amounts, no dates.

### Read-aloud fingerprints are not used

**Decision.** Identity verification is the greeting link itself, conveyed over a channel the two people already trust. There is no separate step in which they compare a rendered fingerprint.

The encryption proof of concept implemented two renderings for that purpose: decimal groups computed as in Signal's safety numbers (`displayableFingerprint.ts`) and an emoji sequence over the same bytes (`emojiFingerprint.ts`). Both work, and the code is still in `synced-pg`.

They were dropped because they solve a problem the greeting link does not have. Signal needs read-aloud fingerprints because its users are already in a conversation and want to check that the channel they are in has not been tampered with. Here the trusted channel is what carries the fingerprint in the first place, so a link that arrives intact has already established what a comparison would establish. Adding a comparison afterwards asks users to do manual work for no additional assurance.

Worth reconsidering if a flow appears where two people must verify each other without being able to send anything — reading values over a phone call, say, where a link cannot be pasted.

### A grant's signed issue date orders it

**Decision.** A grant's `granted_at` is when that grant was issued, and it is signed. Every time the owner issues a grant for a user on a wallet, rewrapping included, it is set later than that grant's previous value. A client never replaces a wallet's key with one from a grant older than the grant the current key came from, when both are from the same issuer and verify under the same key (see Each wallet's key follows the grant it came from). This works as a generation counter per grant, without a new field.

A grant's `op_time` and `deleted` aren't signed, since the grantee has to be able to drop a grant. So the server can serve any old grant again as if it were current. Re-encryption makes that harmless for the revoked user, whose replayed grant opens a key nothing is sealed under any more. It doesn't for a remaining holder: replaying their own pre-rotation grant rolls them back to the retired key, which the revoked user still holds, and everything the holder writes from then on is readable by the revoked user.

**Rejected: no generation counter at all.** An earlier version of the design had none, on the reasoning that re-encryption makes a replayed grant inert. That holds only for the revoked user, as above, which the security audit of 2026-09-21 showed with a working replay.

**Rejected: a counter on the wallet**, bound into each signed grant. It needs another field kept consistent across every grant on every rotation, where the issue date is already there and only has to be made to increase.

The floor applies whatever key signed the grant. An issuer who changed their password issues every grant again later, so an older grant under their new key can only be a replay, such as of a grant their password change re-signed before the rotation that followed it.

**Rejected: applying the floor only under the same signing key.** It let such a replay roll a holder back to the retired key, which the old password unwraps.

**Cost accepted.** Someone holding a granter's old password, with the server's help, can sign a grant dated far ahead before the granter changes it. Every genuine grant after it is then refused as older, and the wallet stays unreadable until the holder logs out, which is visible where a rollback wasn't. A device that missed the newest grant, such as one logged out during a password change, can still be kept on an older one by the server withholding the newest, like any other row it withholds.

### Plaintext metadata is bound into the AEAD as associated data

**Decision.** Every plaintext column — `id`, the foreign keys, `cipherSuite`, `op_time` and `deleted` — is passed as associated data when sealing the payload.

Costs nothing, and it is what makes leaving foreign keys readable defensible. The server can observe the relational graph but cannot alter it silently: re-parenting a record onto another account, moving a row to another wallet, relabelling a payload with a different suite, backdating `op_time` to manipulate last-write-wins, or flipping the deletion flag all produce a row that fails to decrypt. Detection, not prevention — but the alternative is that these manipulations are invisible.

### Row identifiers are UUIDv4, not UUIDv7

**Decision.** `uuidv4()`.

UUIDv7 embeds a creation timestamp, which would leak activity timing in plaintext that the encryption is otherwise concealing. The ordering benefit v7 offers is irrelevant here, since ordering is carried by `op_time`.

### Hybrid post-quantum primitives from v1, not deferred

**Decision.** ML-KEM-1024/P-521 for key encapsulation and hybrid ML-DSA-87/P-521 for signatures ship as the v1 default rather than as a later upgrade.

Financial history has a long confidentiality lifetime, so "harvest now, decrypt later" is a live threat rather than a theoretical one. Retrofitting would mean re-encrypting every wallet and re-verifying every identity after the fact. The proof of concept measured a P-384 variant of the chosen suite at roughly 800 ms for a full round-trip, which is acceptable for operations that happen at login and at sharing time rather than per record.

Hybrid rather than pure post-quantum because the post-quantum constructions are young; a break in either component alone leaves the other standing.

### The classical partner in both hybrids is P-521, not P-384

**Decision.** Both `KGenE` and `KGenS` pair their post-quantum component with NIST P-521. `KGenE` is built directly from `@noble/post-quantum`'s `QSF` combiner instead of its own `QSF_ml_kem1024_p384` preset, and `KGenS` — for which the library ships no ready-made construction — is built from its generic `combineSigners`, pairing ML-DSA-87 with an `ecSigner(p521, true)` wrapper the same way `QSF` wraps `ecdhKem(p521, true)` for the KEM. See `frontend/app/lib/crypto/publicKey.ts`.

ML-KEM-1024 and ML-DSA-87 are both NIST Category 5, roughly AES-256-equivalent. P-384 is Category 3, roughly AES-192-equivalent — noticeably weaker than either post-quantum component it would be paired with, so a hybrid built from ML-KEM-1024/P-384 is only as classically strong as its weaker half. P-521 is the closest NIST curve at the matching Category 5 security level, so it is used for both hybrids instead, keeping the classical and post-quantum halves of each at comparable strength.

**Rejected: P-384** — the library's own preset for `KGenE`, and the natural "symmetry with the KEM" choice for `KGenS` — for the security-level mismatch above. Symmetry with a mismatched KEM is not a reason to repeat the mismatch in the signature.

**Rejected: Ed448**, this entry's other candidate for `KGenS`. It is roughly 224-bit, still short of both P-521 and ML-DSA-87's own Category 5, and mixing curve families between `KGenE` (NIST Weierstrass) and `KGenS` (Edwards) buys nothing once P-521 is available for both at matched strength.

**Combiner.** `combineSigners` performs no domain-separated combination of its own — each component signature is independently produced and verified, concatenated rather than hashed together — unlike `QSF`, which hashes both KEM shares under a labelled combiner. `KGenS` is therefore a coarser guarantee than `KGenE`: forging it still requires breaking both components, but there is no single combiner output tying the two together the way `QSF`'s does for the KEM.

### A table reaches its domain by a join, not by a denormalised column

**Decision.** `defineSyncTable` keeps a single `domain` column, but that column may live on another table, and the registration supplies a `joinDomain` function adding the joins that reach it. `records` and `planned` join through `accounts`; `planned_entries`, `planned_labels` and `record_labels` join through `planned` or `records` and then `accounts`.

**Rejected: denormalising `wallet_id` onto every synchronised table.** It would have left the engine untouched, at the cost of a redundant column on nine tables and the standing risk of it drifting out of agreement with the relation it duplicates. Since clients write rows, the engine would have had to overwrite that column from the connection's domain on every write anyway, so the simplicity was partly illusory.

The join costs less than it first appeared. `joinDomain` is applied in one place — the store's base query — and the permission check, the initial sync query and the change-notification lookup all go through it. The one real constraint it imposes is that those queries must select the registered table's own columns explicitly, since a join on an unqualified select nests the result under table names and the engine reads rows flat.

What the join does not solve is write protection. A client that leaves the domain column alone can still relocate a row by pointing one of its foreign keys into a wallet it does not hold, so every registered table supplies a `protect` function that validates each foreign key against the connection's domain, silently restoring the previous value where there is one and rejecting the write where there is not.

### The sync domain can be a user, not only a wallet

**Decision.** A domain is whatever the table's `domain` column holds, so a table scoped to its owner names a user column and syncs with the connecting user's own id as the domain. `known_users` is registered this way, `wallet_grants` twice (see the next entry), and `wallets` already was, through `wallet_grants.user_id`.

No per-user domain concept had to be added, and no second mechanism outside the general engine: connecting to a user-scoped table with your own user id is the same operation as connecting to a wallet-scoped one with a wallet id, and `canAccess` reduces to comparing the two.

`wallet_grants` needed an `id` primary key and the `op_time`/`deleted` pair to be registrable at all, since the engine addresses rows by a single identifier. The composite key it had before survives as a unique constraint.

### A grant is managed by whoever issued it

**Decision.** `wallet_grants` is registered twice. `wallet_grants_held` has the grantee as its domain: it delivers the grants a user holds, their own wallets and the ones shared with them alike, and accepts only a grant to themselves on a wallet that has never had one, which is how creating a wallet claims it, and the dropping of a grant they hold. `wallet_grants_issued` has the grantor as its domain: it delivers the grants a user issued, and accepts any write to them, new ones included, as long as the user owns the wallet the grant names, always recording them as its grantor. A rewrite keeps the grant's wallet and grantee. Sharing, unsharing and rotating a wallet's key are all writes there. On `wallet_grants_held`, a grantee can drop a grant someone else issued them and nothing more. They can't restore one that was dropped, which would undo their revocation, and they can't change its `op_time` without dropping it, which would let them outrank the owner's drop.

`granted_by` therefore plays the part of an owner, per grant rather than per wallet: whoever issued a grant is the one who can change it. `wallets` carries no owner column: its owner is the user whose own grant on it they issued themselves (see Only the wallet's owner shares it). A wallet has to be claimed before it can be shared, since issuing a grant needs a grant of your own.

Registrations are named explicitly, and the name is what the client gives in its handshake. **Rejected: deriving the name** from the table and the domain column, as `${table}-${column}`. It would stop the same pair being registered twice, but two domain columns on different tables can share a name, so it is not unique either.

**Rejected: a dedicated sharing endpoint.** The grantor's stream already batches, acknowledges and stores the grant, and the grantee's stream already delivers it live; an endpoint would repeat the same checks outside the engine.

### A grant you issued yourself is rewritten on `wallet_grants_held`

**Decision.** `wallet_grants_held` accepts a rewrite of a grant the user issued to themselves. A grant someone else issued can still only be dropped there. The rewrite is refused only while another session holds the wallet's rotation flag, since the user's own grant always lets them write (see An owner's own grant always lets them write).

The user's own grant is in both domains, and the client uploads it on `wallet_grants_held`, the lower level, since that is the only stream that accepts a claim. A rotation rewrapping the owner's own grant therefore goes up there too. Keeping only `op_time` and `deleted` from it, as for any other grant, would silently discard the new key material and acknowledge the write.

**Rejected: routing the rewrite to `wallet_grants_issued`.** The client would have to tell a claim from a rewrite, which it can't from the local row alone, since both are local writes of the same grant.

### An owner's own grant always lets them write

**Decision.** Both grant registrations store a grant whose `userId` is its `grantedBy` with `accessLevel` set to `write`, whatever the client sent. An owner can't downgrade their own access.

A downgraded owner could no longer share, revoke or rotate their wallet, and nobody else could either, since only the owner issues grants. The check on rewriting a self-issued grant on `wallet_grants_held` could then only be reached by an owner who had locked themselves out.

**Rejected: keeping the write check on that rewrite.** It refused an owner who downgraded themselves from upgrading back, which protects nothing: they were the one who downgraded, and they own the wallet.

### A newly granted wallet is fetched, not pushed

**Decision.** The `wallets` stream is not told about new grants. A client that receives one on its `wallet_grants_held` stream fetches the wallet from `GET /api/wallets`, which scopes its query through the `wallets` table's sync registration and so returns exactly what the stream would.

It is the only such case. Every other table that reaches its domain through a join does so along foreign keys `protect` keeps inside one wallet, so its rows cannot enter a domain without changing themselves and being pushed as usual.

**Rejected: making the stream follow its join.** The `wallets` stream would listen on `wallet_grants_changes` beside its own channel, and its incremental sync would compare the grant's `op_time` as well as the wallet's. Both are special cases in the generic engine for one table, where the fetch costs one request per connection that brings new grants.

**Rejected: the grantor rewriting the wallet when sharing**, so its `op_time` moves and the stream pushes it. `op_time` is bound into the payload's associated data, so this means re-sealing the wallet, which turns sharing into an edit that last-write-wins lets overwrite a concurrent real one, and pushes it to every holder for a change that is not one.

### A dropped grant is filtered beside the join, not in it

**Decision.** A registration may give a `visible` condition, which the store adds to every read in the domain: the initial sync, the lookup behind a live push, and the lookup of the rows an incoming write replaces. `wallets` uses it to leave out a wallet whose grant to the connecting user was dropped. Every stream also checks `canAccess` again before a live push, so one opened before its grant was dropped ends instead of delivering.

**Rejected: filtering in `joinDomain`.** The join only says how a table reaches its domain column, and every store query reuses it, the check for rows in other domains included, which has to see every domain a row is in.

Neither is a security boundary. A dropped grant forgets its key on the client, and a revocation rotates it. They only stop the server routing ciphertext to someone who no longer holds the wallet.

### A row that can't be opened yet is kept, and the cursor moves past it

**Decision.** The sync engine unwraps held grants itself: those already stored when it starts, since their stream never delivers them again, and those `wallet_grants_held` delivers. Streams open without waiting for any key. A row that can't be opened, such as one sealed under a key whose grant hasn't arrived, is kept in the local-only `sync_undecoded` table in the server's form, with the domain of the stream that delivered it. The stream's cursor still moves past it. Whenever the keys change, the engine opens every kept row again and stores those that open, under last-write-wins.

A kept row is replaced only by a newer version, whether that version opens or not. An older version that opens is stored but leaves the newer kept one in place.

This covers every case where rows arrive before their key: a rotation completed while the device was away, a row re-encrypted during a rotation that reaches the device before its rewrapped grant, and a wallet row from a peer the user hasn't verified yet. Nothing has to be fetched again, and nothing waits for a key before opening a stream.

**Cost accepted.** A row that never opens, such as one the server tampered with, stays in `sync_undecoded` for good and is tried again on every key change. It is removed with its wallet, and on logout.

**Rejected: opening a stream only once its key is held.** A wallet-scoped stream waited for its domain key and for the held grants' initial sync, and a stream refused while another session rotated its wallet stayed closed until a different key arrived. That needed the engine to track key availability and the key held when each wallet was refused, and to fetch a rotated wallet's row again from `GET /api/wallets`, since the `wallets` stream spans every wallet and couldn't wait for one. An abandoned rotation never changes the key, so a device refused during one kept the wallet closed until it restarted.

**Rejected: holding the cursor back behind an unreadable row**, and reopening the stream once its key arrives. One wallet row from an unverified peer would pin the `wallets` cursor, so every reconnection would download from that row again, and an open stream would still have to close to stop later messages moving its cursor.

**Rejected: re-requesting the failed rows by id**, through a new handshake field. It changes the protocol, and every key change has to reconnect the streams concerned, where keeping the row needs neither.

**Rejected: a live query on `wallet_grants` in the app**, calling `unwrapHeldGrants` on every change. It needs nothing from the engine, but nothing orders it before the wallet fetch that needs its keys.

### A grant is verified against the known-users entry of whoever issued it

**Decision.** A grant the user issued to themselves is verified against the signing key derived from their own password. Any other is verified against the signing key the user's known-users entry for its granter recorded, and without such an entry it is refused, its wallet unreadable, until the user verifies the granter. The engine unwraps the grants of a peer again whenever their entry changes, so verifying someone opens what they already shared.

Sharing therefore needs both people to have verified each other: a greeting link runs one way, so they exchange one each.

**Rejected: verifying against the granter's published keys.** A key fetched from the server is only its word until checked against a known-users entry, and proves nothing against the one adversary the signature is there to stop.

**Rejected: a greeting link carrying a return proof**, such as a MAC keyed from `salt_g` on the grant, so the grantee accepts a grant from whoever received their link and one link is enough. It saves one exchange, but the grantee has to remember the salt of every link they sent, and every grant carries a field only its first use needs.

### A known-users entry records the verified key, not the fingerprint

**Decision.** An entry holds the peer's `PK_S` and account `cipherSuite` as they were verified. Re-verification compares both byte for byte with what the server publishes, and a grant is verified against the recorded `PK_S` without fetching anything.

The fingerprint `h` is derived from the link's `salt_g` and the nickname `x`, neither of which an entry kept, so it could not be recomputed from a re-fetched key; and the nickname is the user's to rename. Recording the key needs neither, costs no scrypt derivation per peer, and is exactly as tamper-evident, since the entry is sealed either way. `h` only exists inside the link, where its 30 bytes stand in for a key of 2.7 KB.

Recording the suite catches a server naming other suites for the same key bytes.

**Rejected: keeping `h`, with `salt_g`, `x` and the KDF's name stored beside it.** Every re-check would repeat a memory-hard derivation to reach a comparison the key gives directly.

### A known-users entry carries a version

**Decision.** An entry's sealed payload carries a version. The first entry for a peer is version 1. When the user verifies a new key for a peer they already know, the new entry takes the old one's version plus one, and the old one is soft deleted. Where two entries for the same peer are present, the client uses the higher version.

A verification date alone doesn't reveal a replayed old entry. If the attacker waits a few months after the re-verification, both entries read as verified some months ago, and nobody remembers the exact day. A version is a small number the user can remember. The AEAD covers it, so a replayed first entry still reads version 1.

It is not foolproof, since it relies on the user remembering the version.

**Rejected: linking the new entry to the one it replaces.** The server may one day hard delete soft deleted rows to free space, and the link would then point at nothing. It adds no security either, since the user still has to remember something to notice a replayed entry.

A replayed grant is ordered by its signed issue date (see A grant's signed issue date orders it). A replayed known-users entry holds a key the peer genuinely published and signed, and nothing in it is dated by anyone but the user, so the user noticing is the only defence.

**Deleted entries count.** The client uses the entry with the highest version, deleted ones included, so a peer whose highest version is deleted counts as not verified rather than known through an older live entry the server still serves. A new entry takes its version only once `known_users` is settled, so an entry the server withheld can't later outrank it.

**Trusted sessions don't rely on the user.** A device keeps every entry it has received until logout, the server can't remove one from it, and an older payload doesn't open under a newer entry's row identity. So a trusted session that has seen the newer entry never uses a replayed older one. The user remembering the version protects only a device without that history: a new device, one that logged out, or an untrusted session. No design closes that gap without state the server can't roll back, since a device holding only the password acts on whatever the server serves, and a replay of genuinely authored data is indistinguishable from the current state.

**Rejected: changing the user's password whenever they re-verify a peer.** A new password derives a new known-user key, so every older entry stops opening, on new devices too. It is sound, and the peer doesn't have to change theirs in turn, since the server replaying the user's retired keys gives nothing to anyone. But each re-verification would cost a password change, every peer verifying the user again, and a rotation of every wallet they own.

**Rejected: a hash chain over the whole list.** It forces the server to roll back the whole list or nothing, but a new device still can't tell. It only reduces what the user remembers to one number for the list.

**Rejected: asking the peer for a fresh signature before sharing.** The attacker holds the peer's old signing key and can sign too.

**Rejected: key transparency or gossip between peers.** Both need an authority this architecture doesn't have.

### Issuing a grant needs ownership

**Decision.** `wallet_grants_issued` accepts a new grant, or a change to one, only from the wallet's owner, and not while another session holds the wallet's rotation flag. Dropping a grant you issued is the exception.

**Rejected: needing write access only.** It stopped a reader handing out access, but let any writer issue a grant. The owner couldn't drop it, since only its issuer can change a grant, so a writer the owner revoked kept a second account's grant, and with it routing and server-side write access, for good. The only way out was a fork.

Every registration supplies `canWrite`, checked on each incoming batch since an access level can change while a stream is open. A wallet-scoped table needs a `write` grant on the connection's wallet; `wallets` checks write access to the wallet each row names in `protect`, and `wallet_grants_issued` checks ownership there. A refused write ends the stream with `permission_denied`, and the client drops the row from its outbox.

**Dropping a grant you issued needs neither.** When the owner leaves a wallet, their client drops their own grant and the ones they issued in one go. Their own goes up first, on `wallet_grants_held`, so by the time the others arrive on `wallet_grants_issued` the owner no longer holds the wallet. Dropping a grant gives nobody access, so the exception costs nothing.

### Only the wallet's owner shares it

**Decision.** The owner is the user who claimed the wallet, and they issue every grant on it. The client shares a wallet only if the current user's own grant on it is one they issued themselves. A user with write access writes to the wallet's data but doesn't share it further.

A rotation rewraps the new domain key in every remaining grant, and a user can only rewrite the grants they issued. With one issuer, one user can always rotate the wallet.

The server enforces it too, see Issuing a grant needs ownership.

**Rejected: every holder with write access is an owner at the same level.** A writer already holds the domain key and could hand it on outside the app, so letting them share looks free. But nobody could rotate a wallet that several holders shared, so revocation and password changes would stop working for it.

### A password change is one request

**Decision.** `PUT /api/users/current/keys` replaces the account's salt, `AK` hash and published keys, stores every grant the user issued, rewritten, and their known-users list, re-sealed, and ends every other session of the user, in one transaction. The current `AK` is checked inside it, with the account row locked, so of two concurrent changes made with the same password only one passes. The rows go through the `wallet_grants_issued` and `known_users` registrations, write checks and `protect` included, and the request fails as a whole if last-write-wins would keep any stored row over its rewrite. It also fails if it leaves out a grant the user issued that isn't dropped, or any entry of their known-users list, deleted ones included: the client skipping one would leave a wallet wrapped, or a peer sealed, under keys the user no longer has. The client sends grants to peers as they are stored, and refuses to start when it holds no key for a wallet the user owns.

Split in two, a failure between replacing the account and uploading the grants leaves the user's wallets wrapped for keys they can no longer derive, since the old salt is gone, and the other order fails the same way. Nothing on the server could recover either.

The request carries the current `AK` beside the token, so a session token alone is not enough to replace what logs the account in.

**Rejected: an endpoint replacing the account only**, with the rows following through sync. Simpler, but the window above is unrecoverable.

**It also rotates the domain key of every wallet the user owns.** A password change means the old password may be compromised. With it, an attacker derives the old `SK_E` and unwraps every domain key the user held. The rotations run after the request, under the new keys, for the users the owner confirmed keep access (see A password change replaces the keys before it rotates, below).

**Rejected: rewrapping the domain keys only**, and leaving rotation to the user after a suspected breach. It is cheaper, but it revokes nothing, for the same reason as in Long-term keys are derived from the password: an attacker holding the old password still opens everything the old keys wrapped (as long as they have a database backup, which we assume they do in our threat model). A user who suspects a breach would also have to remember a second step.

**Cost accepted.** A grant the user holds on a wallet someone else owns can't be rewritten by them, since its signature covers their old `PK_S` and only the owner can sign again. Those wallets stay unreadable until each owner verifies the new key and shares again.

### A rotation uploads through the sync streams and survives going offline

**Decision.** The owner sets and clears a wallet's rotation flag through a REST endpoint. The flag names the session doing the rotation, not the user. The server refuses writes into the wallet from every other session, the owner's other devices included. The rotating session keeps syncing as usual, so the re-encrypted rows go up through the wallet's ordinary sync streams, which already batch and acknowledge writes. The client keeps the rotation's progress and the new domain key in the local database until the rotation completes. The local database already holds the wallet in plaintext, so storing the key there exposes nothing new.

The owner's device can lose its connection or restart halfway. The flag stays set and keeps blocking every other client's writes, and the rotation resumes once the device is back online.

If the device loses its local database first, nothing can finish the rotation, and the wallet stays locked for good. This is in line with losing a password. Anyone who holds the wallet, the owner on another device included, can still recover its contents by forking it (see A user can fork any wallet they hold). So a rotation needs a trusted session, since an untrusted one clears the local database when its tab closes. Clearing the browser's data in the middle of a rotation loses the wallet the same way.

**The flag can be taken over from a session that ended.** A session can expire before the device comes back online, or lose its token from local storage. The device still holds the rotation's progress and new key, so it can finish once the owner logs in again, as long as the flag moves to the new session. `POST /api/wallets/:id/rotation` does so with `takeOver`, for the owner only. The client offers it only on a device holding an unfinished rotation whose flag another session holds, after warning to continue only if this device started the rotation. Taking the flag from a session still rotating on another device would stall that rotation, since the server refuses its writes from then on.

**Rejected: a foreign key from the flag to its session**, cascading the session's deletion. An expired session would clear the flag of a wallet whose rows are half re-encrypted, and let every other session write under the old key again.

A password change first sends the one request that replaces the account's keys, along with the new grants and known users, then rotates every wallet the user owns this way under the new keys (see A password change replaces the keys before it rotates).

**The flag also stops the server delivering the wallet's contents to other sessions.** Their streams of the wallet end with `unavailable`, and reconnect with the usual backoff until the rotation ends, whether it completes or is abandoned. A row re-encrypted under the new key that reaches a device before its rewrapped grant is kept until the grant arrives (see A row that can't be opened yet is kept, and the cursor moves past it).

**Refused rows are kept.** `unavailable` is the lock's own error code. The engine keeps a batch refused under it in the outbox as it is and sends it again once the stream reconnects, where a batch refused under any other code is resent row by row and the refused row dropped for good. Splitting an `unavailable` batch would find nothing, since every row of the wallet is refused until the rotation ends.

**Setting the flag waits for writes in flight.** A write reads the caller's grant `FOR SHARE`, and stores its batch in the same transaction. `POST /api/wallets/:id/rotation` locks every grant of the wallet `FOR UPDATE` before setting the flag, so it waits for a write already past its check to be stored, and a write arriving meanwhile waits for the flag and is refused. Otherwise a write checked just before the flag could land under the old key after the rotating device downloaded the row, and win over its re-encrypted version. The waits last as long as one batch's transaction, and nothing is retried.

**The re-encrypted rows take their stored `op_time` plus one millisecond**, the least last-write-wins accepts. Another device may have edited a row offline after its stored version, and upload the edit once the rotation completed. The edit is later than the rotation's version, so it still wins. Stamped with the current time, the rotation would silently overwrite it.

**The rotating client downloads the whole wallet again first, deleted rows included.** A first sync leaves deleted rows out, so a device holds only those deleted after it first synced. The server keeps the others under the old key, which a database dump taken after the rotation would still open.

**The lock lets the owner leave.** The owner deleting the wallet row, and anyone dropping a grant, pass whatever the flag. So can the owner leave a wallet whose rotation is stuck.

**Rejected: a lock per user.** The owner's other devices could then keep writing under the superseded key during the rotation.

**Rejected: the re-encrypted rows in the password change request.** A wallet with years of history may be too large for one transaction, and the request would repeat the batching the streams already do.

### Logging out clears the local database

**Decision.** Logging out deletes every synced row, cursor, queued change and unfinished key rotation from the device, whether the session is trusted or not. So does logging in as someone else over a stored session. The logout button asks first, and the confirmation names what the device loses: the changes not uploaded yet, and the wallet a deleted rotation locks for good (see A rotation uploads through the sync streams and survives going offline).

The local database holds the user's data in plaintext, so leaving it behind a logout would hand it to whoever uses the device next. Trust decides what closing the tab does, not what logging out does.

The keys are forgotten first. Ending the session on the server and clearing the database then start at once, and the stored session is removed only once both settled. A failed clear keeps it, so logging out, or logging in as someone else, clears the database later. Other tabs follow the stored session's removal through the `storage` event and forget their keys.

A session the user did not mark as trusted is logged out when its tab closes, asking the same way from `beforeunload`. An unload cannot wait for a logout, so `pagehide` starts it and the next start finishes it: an untrusted session still stored at startup outlived its tab.

A trusted session keeps its local database when its tab closes, and holds an unfinished rotation until the user is back. Opening a tab again unlocks the session with the password, and the rotation resumes. A session that expired meanwhile is logged into again, and the rotation continues once the flag moves to the new session.

An untrusted session is one tab, by design. Closing that tab discards the session and the data for every tab open on it, and opening another tab finds the stored untrusted session and discards it the same way. Nothing counts how many tabs are open, and nothing needs to: a session the user did not trust the device with leaves nothing behind either way. A trusted session has no such limit, and several tabs share one database through the worker below.

### The database runs in a worker, and a hidden tab hands it on

**Decision.** PGlite runs in a web worker. Every tab connects to it with `PGliteWorker`, the tabs elect one leader, and the leader holds IndexedDB and answers the queries of all of them. On `pagehide`, a tab holding a trusted session closes its sync streams and its connection to the worker, and opens both again on `pageshow` when the page comes back from the back/forward cache.

One database per browser rather than one per tab is what makes several tabs safe. PGlite is single-writer, so two tabs opening the same IndexedDB database collide.

Closing the connection when the tab is hidden is what makes the back/forward cache work. A page holding a Web Lock is not eligible for it, and the leader holds one for as long as it leads; an open WebSocket keeps some browsers from caching the page as well. Closing both also passes the lock on, so a frozen tab never stalls the tabs still in use.

A restored tab opens a new connection and joins the election again. `frontend/app/db/database.ts` therefore hands out the database as a binding it replaces on each reconnection rather than as one fixed value, the sync engine and the key rotation read `db` through an accessor for the same reason, and `liveIncrementalQuery` subscribes again whenever that binding changes.

**Rejected: holding the connection open while the tab is frozen.** It saves reconnecting, but the leader's lock would stay held by a page that cannot answer, so every other tab would wait on a database that is asleep.

**Rejected: `@electric-sql/pglite-vue`'s `useLiveIncrementalQuery`.** It resolves the database once, when the component sets up, and never again, so every live query in a restored tab would stay bound to the connection that tab closed.

**Rejected: the pre-populated filesystem**, `@electric-sql/pglite-prepopulatedfs`. It ships a 4.3 MB data directory that PGlite loads instead of running `initdb`, which its benchmark puts at 263 ms against 886 ms. That saving happens once per browser: `initdb` runs only when the data directory is empty, and every boot after the first reuses the copy in IndexedDB. Downloading 4.3 MB costs more than the 620 ms it saves on a slow connection, and the image we host carries it for every user forever. `loadDataDir` also refuses a directory that already holds a database rather than ignoring it, so the worker would have to probe IndexedDB to choose how to start, and the package pins one exact PGlite version, which has to be bumped in step or it fails at runtime.

### Persistent storage is asked for at login, not on load

**Decision.** A successful login or signup calls `navigator.storage.persist()`. Without it the browser may evict the local database when the device runs short of room, which takes every change written offline and not uploaded yet with it.

The request is made from the submit handler rather than from startup code. Chrome decides from how much the site is used, Firefox asks the user, and a request made during a click is the one a browser weighs best and a user understands. A refusal is silent and costs nothing, and the next login asks again.

**Rejected: asking when the app starts.** That is the moment the browser is least inclined to grant it, and the device holds nothing of the user's yet to protect.

### A session that survived a reload unlocks offline

**Decision.** Beside the token, the client stores the account's salt, `cipherSuite` and `PK_S`. `unlock` derives the keys from the password and those, and keeps them only if they reproduce `PK_S`.

None of the three is secret: the salt lookup answers the first two for any username, and the third is published. Storing them lets the app open without the server, and catches a wrong password before it derives keys that silently open nothing.

### Grants and known users are stored in the local database

**Decision.** `wallet_grants` and `known_users` are ordinary tables in the client schema, synchronised into PGlite like everything else, with `known_users` held decrypted.

Neither needs to be available offline for its own sake: everything that acts on them — sealing an upload under a domain key, sharing, unsharing — needs the server anyway, and while connected the live stream keeps them current. What they need is somewhere to live between arriving and being used, and the local database already is that place. The `replace_if_newer` trigger resolves conflicts on them like on any other table, and looking up a grant by wallet or a peer by user id is an ordinary query.

Nothing is exposed that the local database did not already hold: the wallet data beside them is plaintext, and the domain key stays wrapped.

**Rejected: keeping them out of the local database**, in memory for the session and fetched again on each login. It avoids persisting rows the client only uses while online, but it rebuilds, as hand-maintained maps, the conflict resolution and lookups the database already provides, for data that has to be searched and updated live as changes arrive.

### A wallet nobody has access to is deleted

**Decision.** A scheduled task deletes every wallet with no rows in `wallet_grants`, along with everything under it. The foreign keys already cascade from `wallets`, so removing that one row removes the whole tree.

This covers a wallet that was created and never claimed, since creating a wallet is two writes — the `wallets` row, then the grant the creator issues to themselves — and a client that stops between them leaves an orphan behind.

The data is already unreachable, not merely unclaimed. The domain key exists only wrapped inside the grants, so with no grant at all there is no copy of it anywhere the server can see, and nothing under the wallet can be decrypted by anyone — a new user or the server itself. Deleting it removes ciphertext that nobody will ever read again rather than destroying anything recoverable.

It is a hard delete rather than the usual `deleted` flag, since there is no client left to converge with.

Open: how much margin the task leaves before collecting a wallet, which has to be more than the gap between the two writes of a normal creation so it cannot race a client that is part-way through one.

A wallet whose grants have all been dropped has lost its owner's grant too, so it is deleted when its owner leaves (see A wallet is deleted when its owner leaves).

### A wallet is deleted when its owner leaves

**Decision.** When the owner leaves a wallet, the wallet and every grant on it are soft deleted. The change reaches every holder's devices through the sync streams like any other. A user deleting their account soft deletes their data the same way, so every wallet they own goes as if they had left it.

For every other holder, this is the same as having their access revoked. Their device still holds a decrypted copy. The client offers to delete it, or to fork it (see A user can fork any wallet they hold).

Ownership is not transferred. A holder who wants to keep the wallet forks it and shares it again from there.

A shared wallet whose owner lost their password stays on the server, since the owner never leaves it. The other holders keep reading and writing it, but nobody can share it further or rotate it. They can still fork it.

Later, a server task will likely hard delete soft deleted rows six months after their `op_time`. A device that was offline all that time misses the soft delete, and still holds the grant and the wallet locally. The server refuses its streams of the wallet with `not_found`, and the client drops its grant on the device as if the server had delivered it dropped, which reads as revoked access. This tells a prober whether a wallet id exists, which says nothing, since wallet ids are random and meaningless.

### A user can fork any wallet they hold

**Decision.** At any time, a user can fork a wallet they hold, their own included. Forking uploads their local copy as a new wallet, under new ids and a new domain key, with the user as its owner and shared with no one. The ids have to be new, since the original rows may still exist on the server.

The client offers it in particular when the user's access is revoked, when the owner leaves, when the wallet is locked for rotation, and when the user changed their password and waits for the owner to issue them a new grant.

A wallet locked for good, because the device rotating it lost its local database, can be recovered this way by anyone it was shared with. So can a wallet whose owner lost their password. The new owner can then share the fork back with the original owner, so forking also serves as a recovery path.

Forking your own wallet makes a copy. It also recovers your own wallet when its rotation is stuck. Your other devices can't upload into it, since the lock belongs to the session doing the rotation, but they can fork it.

The owner can drop their own grant while the wallet is locked. That is the owner leaving, so the wallet is deleted (see A wallet is deleted when its owner leaves). If a rotation is actually running, the session doing it receives the dropped grant and stops. If the rotation was stuck, this removes the stuck wallet from the owner's wallets, usually after forking it.

A fork holds what the user's device held when they forked it. Changes that never reached that device are not in it. Deleted rows are left out, and so is a row whose required reference the device doesn't hold.

### Which accounts exist is not hidden

**Decision.** A salt lookup for an unknown username, and a published-keys lookup for an unknown user id, answer 404. A login for an unknown username skips `sHASH`, so it is answered faster, and no other endpoint equalises its timing either. Section 2.3 of the whitepaper states it.

Usernames and user ids are random and meaningless (see The username is random, system-assigned, and stored in plaintext), so learning that one exists reveals only that some random handle exists, as `not_found` already does for wallet ids (see A wallet is deleted when its owner leaves). The adversary this design is built against holds the database anyway.

**Rejected: decoy answers with equalised timing** don't serve the threat model described, made the backend slower, and required duplicating some crypto libraries to reproduce deterministic keys the frontend would generate. It could however technically be implemented so that every endpoint returns plausible, deterministic decoys, which sounds fun, but again, doesn't serve our threat model.

### The client schema has no constraints, and uploads go by dependency level

**Decision.** The client schema declares nothing beyond primary keys: no foreign keys and no unique constraints. Downloads are stored as they arrive, in any order. Uploads go by dependency level within each wallet, each level acknowledged before the next starts, because the server keeps its foreign keys. The levels are in `architecture.md`.

The two directions differ in who controls the order. A client decides what it sends and when, so it can order its uploads to satisfy the server's constraints, which the protocol supports with an `initial` flag on the reply to the handshake and an `ack` returning a batch's identifier once it is stored. It cannot order its downloads: each table travels on its own stream, streams open and close as pages come and go, and one opened for one page may deliver records whose accounts travel on a stream no page has opened yet. A local constraint turns that into a refused message, and a refused message cannot move its stream's cursor, so the stream would fail on the same rows at every reconnection.

**Rejected: local foreign keys, with downloads ordered by level too.** Every stream of a wallet would have to open and complete its initial sync in order before a page could show anything, which defeats opening streams per page, and two live changes on separate streams would still be free to arrive in either order.

**Rejected: `DEFERRABLE` local constraints**, applying each incoming batch in a transaction. Only covers rows in the same batch, which a parent and child on different streams never are.

**Rejected: holding back a row the local database refuses**, and retrying it once its parent arrives. Needs somewhere outside the database to keep it, for the benefit of a constraint that then protects nothing.

**Cost accepted.** The local database no longer guarantees integrity. Nothing cascades on a physical local deletion, so forgetting a wallet has to delete its tables' rows itself, and queries have to tolerate a row whose parent is not stored, as they already did for a parent category or a transfer link. Uniqueness is the application's to keep, including one category per `key` in a wallet, which the server could not enforce either; see Default categories and duplicate keys.

### A write is checked and stored in one transaction

**Decision.** `acceptWrites` runs a batch's `canWrite`, every row's `protect` and the upsert in one transaction, and every access check reads through it. `heldGrant` reads the caller's grant `FOR SHARE`, so the grant can't be dropped or downgraded, nor the wallet's rotation flag set, between the check and the rows being stored. The rotation flag is read in a statement of its own after the grant: a statement that waited on the grant's lock still reads from the snapshot it started with, and would miss a flag set while it waited.

A drop or downgrade of the grant waits for the batch to commit, and a batch arriving during one waits for it and then sees the dropped grant. Two batches that each hold a grant `FOR SHARE` and then update it can deadlock. Postgres aborts one of them, and the client reconnects and sends it again, as after any error.

**Rejected: one transaction without row locks.** Under read committed, a grant dropped after the check still commits before the rows do, so the transaction alone narrows the window without closing it. A write landing just after its grant was dropped matters little, but one landing under the old key after a rotation started loses data.

### The server pushes a client's own writes back to it

**Decision.** A stream pushes every change in its domain, the client's own writes included. The client ignores an echo by itself: its `replace_if_newer` trigger keeps the stored row when the received `op_time` is not newer, and an acknowledgement only clears an outbox entry whose `op_time` still matches.

**Rejected: an echo map on the server**, recording each row a stream wrote so the change it caused wasn't pushed back. A write dropped by last-write-wins never fires a notification, so its entry stayed for the life of the stream. Two writes at the same `op_time` from different connections suppressed the wrong one. An echo costs one message and changes nothing.

### Local writes are queued by trigger, not found by timestamp

**Decision.** Every local insert or update of a synced table adds the row to `sync_outbox` by trigger, and the engine takes it off once the server acknowledges that version. A transaction applying received rows sets `nt1.remote`, which the triggers read to leave those rows out.

**Rejected: a last-upload timestamp per stream**, uploading every row whose `op_time` is later. Received rows carry other devices' clocks, so rows just downloaded look like local changes and need an in-memory echo map to be told apart, which a reload loses. A row from a clock running ahead looks new until the local clock passes it. A write landing between the query and the timestamp being moved forward is never sent, and moving it back after a failure means uploading everything again. The outbox records exactly the local writes, survives a reload, and clears only the version that was acknowledged.

The same triggers stamp `op_time`, so the application writes ordinary rows and never sets it.

### The incremental sync compares the server's receive time, not `op_time`

**Decision.** Every server row carries `synced_at`, stamped by trigger with the server's clock whenever the row is stored, and the handshake's `lastOnline` is compared against it. The client's cursor, one per stream, is the latest `synced_at` it received.

`op_time` is the author's clock at the time of the edit. An edit made offline in the morning and uploaded in the afternoon carries a morning `op_time`, so a device that synced at noon would never be sent it by an incremental sync comparing `op_time`: it reaches the server after the cursor but is dated before it. Only a live push would deliver it, and only to devices connected at that moment.

The comparison starts a minute before `lastOnline`. A row is stamped when it is written but visible only once its transaction commits, and the live listener starts only after the initial sync, so a row committed around a disconnection could otherwise fall between the two. Rows sent twice are discarded by last-write-wins.

**Rejected: a server-side sequence** in place of a timestamp. It has the same gap between numbering and commit, so it needs the same margin, in a unit that is harder to reason about.

### Pages declare the streams they need

**Decision.** A page declares the tables it shows in its route meta, and wallet tables follow the route's `walletId` parameter. On every navigation the router replaces its demand with the new route's, and the engine diffs the two: streams both routes need stay open, the others close, and missing ones open. Only `wallet_grants_held` and `known_users` are always open, since together they decide which wallets can be reached and bring in newly shared ones. Uploads are not tied to pages: the outbox opens whatever streams it needs.

Demands are held per source, the router being one, so something other than navigation can hold streams open beside it.

This is `wallet-spa`'s `importantChanges`, which listed the document types a view reloaded on, moved down a layer: here it decides what is synced at all, and the view follows the local database through live queries.

**Rejected: every stream open all the time.** Thirteen registrations for every wallet held is a lot of idle WebSockets and `LISTEN` subscriptions for a user who looks at one wallet at a time. Since cursors are per stream, a stream opened later catches up from where it stopped.

**Rejected: each component holding streams while it is mounted**, released when it unmounts. The outgoing page unmounts before the incoming one mounts, so streams both need would close and reopen on every navigation, unless held open for a grace period that keeps unneeded ones open too.

**Open: going offline.** A stream no page has opened lately is behind, so a device about to go offline may lack changes to pages the user has not visited. The planned "go offline" button sets a demand of its own, beside the router's, for every table of every wallet the user holds a grant for, waits for each stream's initial sync and an empty outbox, then clears it. The engine already supports this for a given set: `settle` holds a demand for any tables of any number of wallets until each stream has completed its initial sync and uploaded its queue. What is missing is the button itself, and deciding what the interface shows meanwhile.

### References within a table are not foreign keys

**Decision.** `records.transfer_id` and `categories.category_id` are plain columns in both schemas: no constraint, and the sync engine does not check them against the domain on write.

The two halves of a transfer name each other, so neither can be stored first and no ordering of writes satisfies a constraint on both. A category hierarchy is a tree and could be ordered, by uploading each depth in its own acknowledged batch, but that burdens the client for nothing the constraint would protect. Unconstrained, related rows of one table travel in the same batch in any order.

**Cost accepted.** A client with write access to a wallet can point a transfer link or a parent category at a row that does not exist, or at the identifier of a row in another wallet. Neither reveals anything. The sync engine scopes each stream to its domain, so the row a link names is never delivered to anyone who could not already read it; and with no constraint, the write succeeds whether or not the target exists, so it cannot be used to probe for identifiers either. The damage is a misleading link inside a wallet the attacker could already fill with garbage. Clients treat a link whose target they do not hold as absent.

Nothing is lost on deletion either. Ordinary deletion is soft and never cascaded, so the client already marks both halves of a transfer, or a category's children, itself; and the one physical deletion, of a whole wallet, reaches every row through `wallet_id` or `account_id` regardless.

**Rejected: writing one half, then linking both with a second write.** Needs two round-trips, and leaves a window in which other devices see a half-linked transfer.

**Rejected: protecting a batch as one unit**, accepting a reference to a sibling in the same batch. The only way to keep the check, but it makes `protect` depend on the batch around a row and the order rows are applied in, to guard a link that protects nothing confidential.

### Large batches are written in chunks, not notified in chunks

**Decision.** The server's store splits an incoming batch into INSERT statements of at most 100 rows, in one transaction. The notification trigger stays one `pg_notify` per statement, carrying every identifier the statement touched.

A `NOTIFY` payload is capped at 8000 bytes and each UUID costs 39 bytes of it, so a single statement over roughly 200 rows made the insert fail outright. Chunking the write keeps each payload well under the cap and, as a side effect, splits the live push to other clients into messages of the same size. It also bounds the bind parameters per statement, which Postgres caps at 65535. The client needs no change and may send batches of any size.

**Rejected: splitting inside the trigger**, looping over the identifiers and calling `pg_notify` once per slice. Would also cover writers outside the sync engine, but the store is the only writer to synced tables, and it leaves a single unbounded statement.

**Rejected: notifying without identifiers**, and having listeners re-query by `op_time`. Every listener would pay a query per notification to rediscover what the writer already knew.

The client chunks its own uploads too, into batches of 200 rows, so each acknowledgement clears a bounded part of the outbox and a refused batch has few rows to retry one by one.

### Crypto-agility is carried in the data, not just the code

**Decision.** Every stored ciphertext and key record carries a `cipherSuite` identifier naming the primitives used.

Means a suite can be replaced without a flag day: new records use the new suite, old ones remain readable, and migration is incremental. The proof of concept already threaded a suite parameter through every operation; this makes it durable rather than a testing convenience.

### The stored suite identifier is `cipherSuite`, everywhere

**Decision.** Every column that names the suite a value was produced under is called `cipherSuite`: a sealed row's, a `wallet_grants` grant's, and a `users` account's — previously `method` on the first two and `keyMethod` on the third.

The two existing names disagreed with each other for no reason: `method` and `keyMethod` named the same kind of thing on different tables, and neither read as anything more specific than "how", which a column full of values like `xchacha20poly1305` or `ml-kem1024-p521-qsf` badly needs. `cipherSuite` says on the column what the value actually is — a named bundle of cryptographic algorithms, the sense TLS uses the term in — and reads the same wherever it appears.

**Rejected: keeping `method` on the row-payload and grant columns, `keyMethod` only on `users`.** That was the status quo, and it's the inconsistency this fixes; nothing favoured it beyond already being there.

### Crypto-agility means keeping every suite reachable, not just naming the current one

**Decision.** `frontend/app/lib/crypto/` restores every alternative the encryption proof of concept offered for each primitive, except Argon2id. `KDF` restores scrypt and adds HKDF-SHA-512 in place of the PoC's SHA option, for an input that is already high-entropy and needs no memory-hardness. `KGenE`/`KGenS` restore bare ML-KEM-1024 paired with bare ML-DSA-87 (the PoC's "kyber") and bare P-521 (the PoC's "p521"), alongside the hybrid pairing of Section 4. `SymEnc`/`SymDec` restore AES-256-GCM-SIV alongside XChaCha20-Poly1305.

Argon2id is left out of `KDF` for the same reason it stays out of client-side use generally: it needs a native binding to be fast, which exists only server-side (`sHASH`, `@node-rs/argon2`); a WebAssembly or pure-JS Argon2id in the browser is too slow to ask of a derivation that runs on every login and every KEM operation, not once at rest like `sHASH`.

Each primitive is a registry: a name to a suite, in `frontend/app/lib/crypto/publicKey.ts` and `primitives.ts`, every suite carrying its own `cipherSuite` name. A `CURRENT_*_SUITE` constant is the one new writes use; nothing else changes when it does, and a suite already in a registry stays readable for as long as it's there. Deleting an entry is what actually retires a suite — a decision of its own, made when there's a reason to, not a side effect of adding a new default.

Naming each hybrid precisely, rather than reusing the proof of concept's single generic "hybrid" for both the KEM and the signer, is what makes this safe: `ml-kem1024-p521-qsf` and `ml-dsa87-p521-concat` each name one specific construction, so a future, differently-built pairing of the same two algorithms gets its own name instead of silently replacing this one under a shared label. See "The classical partner in both hybrids is P-521, not P-384" above for how those two are built.

**`KemSuite` and `SignerSuite` are the interface this is built on**, in `publicKey.ts`. Both wrap the shape `@noble/post-quantum/hybrid.js` already builds every KEM and signer to, under the whitepaper's names: `KGenE`/`Encap`/`Decap` and `KGenS`/`Sign`/`Verify`. A bare post-quantum algorithm, a classical curve wrapped with the library's `ecdhKem`/`ecSigner`, and a hybrid combiner built from `combineKEMS`/`combineSigners` all satisfy it identically, so nothing that calls into a suite — `deriveAccountKeys`, `wrapDomainKey` and `unwrapDomainKey` today, the sign/verify paths sharing and rotation will need — has to know which kind it was given.

### A `cipherSuite` names everything needed to reverse it, joined in order

**Decision.** Each `cipherSuite` names every suite needed to open, unwrap or re-derive what it labels, joined with `_` in the order they are applied: `SymEnc` on a sealed row, `PBKDF_KDF_KGenE_KGenS` on a `users` account, `KGenE_KDF_SymEnc` on a `wallet_grants` grant. Section 4 of the whitepaper specifies them. Each component resolves in its own registry, so any combination of registered suites can be read, and `registerSuites` refuses a name containing `_` so a composite is never ambiguous.

An account's used to name only its KEM and signer, and a grant's only a KEM, so the KDF of both and the AEAD of a grant were whatever the code's current default happened to be — the dependency crypto-agility exists to remove. Login also derived under the current suite rather than the account's own, because nothing returned it.

**The grant carries its KEM, although the grantee's account names one too.** A password rotation (whitepaper Section 5.4) changes the account's suite before every grant has been rewrapped, and a grant should be openable on what it carries.

**The grant does not carry its signer.** Which suite the signing key belongs to is a fact about the granter's account, published beside `PK_S`. A copy on the grant could only disagree with it.

**The account's PBKDF resolves in its own registry.** The server supplies the account's `cipherSuite` before login, so it chooses what the client stretches the password with. `pbkdfSuites` holds only suites fit for a password, so the most a server can do is name another of those.

**Rejected: one column per primitive.** Would undo the single `cipherSuite` column decided above for a structure only the client ever parses, and a sealed row's `cipherSuite`, bound into its associated data, would become several.

**Rejected: registering every combination as a named suite**, as account suites used to be. A grant's KEM is dictated by whoever receives it, so the combinations a client must read cannot be listed in advance, and such a list grows multiplicatively with every new component.

---

### Base64 goes through the `buffer` package

**Decision.** Both sides convert base64 with `Buffer`. The frontend imports it from the `buffer` package, since browsers have no global `Buffer`, and wraps it in `toBase64` and `fromBase64`.

**Rejected: `btoa` and `atob`.** They are deprecated.

**Rejected: the native `Uint8Array.prototype.toBase64` and `Uint8Array.fromBase64`.** They only became baseline in browsers in 2025, which is too recent. The pinned Node 22 lacks them, so they needed a type declaration and a Vitest polyfill. A small, well-established dependency costs less. Worth revisiting once browser support is broader and the pinned Node ships them.

### Each wallet's key follows the grant it came from

**Decision.** The local-only `key_sources` table keeps, per wallet, a copy of the grant its domain key came from. The recorded grant is a candidate beside the stored rows. The client accepts another grant for the wallet only if it comes from the same issuer and is newer (see A grant's signed issue date orders it). A grant to ourselves replaces one from a peer, never the other way around, and without a record a peer's grant is refused for a wallet we hold a grant to ourselves on. So a verified peer, or the server with their grant, can't install their key for a wallet the user created. A grant refused this way leaves the key as it is. The recorded grant arriving dropped, or no longer opening, such as once its issuer is removed from the known users, forgets the key but keeps the record, and only logging out clears the table. A grant the device writes to itself, claiming or rotating a wallet, records its source in the same transaction.

**Rejected: keeping only the issuer and `granted_at`.** Last-write-wins lets a replayed grant with a newer `op_time` overwrite the accepted one in `wallet_grants`. At the next start, the replay would be refused and nothing left to unwrap the key from, so the wallet would lock for good after one reload. The copy keeps it readable.

**Rejected: holding the record in memory.** Every start unwraps the grants again from the local database, where the replay already replaced the good row, and would accept it.

**Rejected: clearing the record when the grant is dropped, or the wallet forgotten.** The server could deliver the grant dropped, which clears the record, then replay the old grant, which would meet no record and be accepted.

**Rejected: recording our own grants through a live query**, the way `known_users` is followed. The server could withhold the echo of a rotated grant and replay the grant it replaced, with the same `granted_at` as the record, before the live query ran.

**Cost accepted.** On a device that holds nothing for a wallet yet, the first grant that verifies sets the record. A server delivering a verified peer's grant for someone else's wallet id first gets its key installed, but every row of the real wallet then fails to open, and the wallet appears empty, which a covert adversary avoids.

### A grant's signature covers its wrapped key

**Decision.** `sig` covers every field of the grant but its row `id`, `op_time` and `deleted`, each prefixed with its length: the wallet, the grantee and their `PK_S`, the granter, the access level, the issue date, `cipherSuite`, `cipher` and `ENC_DOM_KEY`.

**Rejected: signing only who may reach which wallet.** `Encap` needs only the grantee's public `PK_E`, so the server could wrap a key of its own choosing for them and keep the genuine signature. The grantee would install it, and everything they wrote from then on would be readable by the server.

**Rejected: signing `deleted` too.** The grantee drops a grant to leave the wallet, and couldn't sign that.

### A rotation rewraps the users the owner confirmed

**Decision.** Revoking, sharing again with a peer who changed their password, and changing the password each show who keeps access and ask the owner to confirm. The rotation stores that list with itself, as the id, user and access level of each grant the owner was shown, and rewraps the new key for exactly those users, whatever the stored rows say by then. Every other grant the owner issued on the wallet is dropped when the rotation starts and again when it rewraps.

**Rejected: rewrapping every grant stored locally.** A revoked user could restore their dropped grant, the owner's device would store it through last-write-wins, and the next rotation would carry them into the new key.

**Rejected: keeping grant ids only.** A grant row isn't sealed and its id isn't signed, so the server could serve a confirmed grant with the revoked user as its grantee, and the rotation would wrap the new key for them.

### A password change replaces the keys before it rotates

**Decision.** The client stores each owned wallet's rotation under the new account keys, sends the request that replaces the keys, then rotates every wallet under the new keys. A rotation stored for keys the session doesn't hold waits. A device that stops after the request resumes the rotations once unlocked with the new password, and a refused request discards them.

**Rejected: rotating first.** Every rotation wrapped the new domain key for the old `PK_E`, and the request rewrapped it for the new one only afterwards. Someone holding the old password, the reason for the change, could take the intermediate grant from the server's copy and unwrap the new key.

**Rejected: rotating first but wrapping the owner's grant for the new `PK_E`.** The device would have to verify and unwrap grants under keys the server doesn't publish yet, and hold them across a reload between the rotations and the request.

**Grants to peers are sent as stored, not signed again.** Their `cipher` and `ENC_DOM_KEY` come from the server, so signing them with the new key would vouch for a key the server could have wrapped for them, and a re-signed grant for the old domain key could later be replayed to a peer who verified the new key. The rotations issue them again under the new keys right after.

**A rotation stored before takes the new list.** A rotation that hasn't set its flag yet takes the list and the account key of a later `prepare` or `rotate` in place of its own, so a revocation made while it waits, or a password change tried again after a tab closed, isn't lost. One past setting the flag refuses another list, since its grants may already be rewrapped. Rotating one stored for keys the session doesn't hold throws instead of returning as if it had run.

### A stream re-checks its session

**Decision.** A stream checks that the session it was opened with still exists and hasn't expired before each live push, and inside the transaction that stores each incoming batch, reading the session `FOR SHARE`, so a session ended meanwhile can't have a batch stored after it. It ends with `unauthenticated` otherwise. The client then stops reconnecting, until the same user logs in again.

**Rejected: a `NOTIFY` when a session is deleted.** It needs a second listener, and misses expiry.

**Cost accepted.** One primary-key lookup per batch and per push, the same order as the `canAccess` check each push already makes.

### The server bounds `op_time`

**Decision.** The server refuses a row whose `op_time` is more than five minutes ahead of its clock, with `out_of_range`, and the client keeps the row queued and sends it again later.

A year-9999 `op_time` wins last-write-wins against every later write: a grantee could make their grant impossible to drop, and a writer could stop a rotation re-encrypting a row.

**Rejected: clamping the value.** `op_time` is in the associated data, so the row would no longer open.

**Rejected: `invalid_argument`.** The client drops a row refused as invalid, so a device whose clock runs ahead would lose its writes.

**Cost accepted.** A device whose clock runs ahead stalls its uploads until real time catches up with its stamps.

### Every wallet table is sealed, and the associated data names the table

**Decision.** `planned_labels` and `record_labels` seal an empty payload, so their foreign keys are in the associated data like every other table's. The associated data also carries the table's name. Opening a row takes only the plaintext columns from the wire, and every other value from the payload.

Without a payload, the server could add, remove or rewire labels with no key. Without the table name, `accounts`, `labels` and `debts` build the same associated data, so an account served on the `labels` stream opened as a label. Without the last rule, any sealed column the server added beside the payload decrypted cleanly and won, which let it point a known-users entry at its own keys.

### A row delivered for another wallet is refused

**Decision.** The client refuses a row a wallet's stream delivers when its stored version, its own wallet column, or the stored parent it reaches its wallet through names another wallet. A row whose parent isn't stored yet is kept.

Someone holding wallet A's key could reseal a row of the victim's private wallet B under it, with the server delivering it on A's stream. The row would move into A on the victim's device, and the victim would seal their later writes to it under A's key.

**Rejected: resolving the parent through a column of its own in the registry.** It repeats the first join of `joinDomain`. Inserting in a savepoint and resolving through `joinDomain` covers every table with one check.

**Cost accepted.** On a device that holds neither row yet, the first to arrive wins. The row then shows up in the wrong wallet, which is visible.

### Every salt includes the username, and a login only accepts hybrid suites

**Decision.** Every key derives from the password and `username || salt`. A login refuses a salt that isn't 32 bytes, and an account suite whose `KGenE` or `KGenS` isn't hybrid.

The server supplies the salt at login. Handing every account the same one, it would receive `AK` values that one `PBKDF` run per guess tests all at once. With the username in the salt, each guess costs a run per account. A classical-only suite would have the client derive keys a quantum adversary can break.

### The wallet row still reaches other sessions during a rotation

**Decision.** The rotation flag refuses the wallet's own streams to other sessions, but its row on the `wallets` stream, which spans every wallet the user holds, still reaches them. The client keeps it unopened until the new key arrives, like any row it can't open yet.

**Rejected: filtering it per session.** A session whose `wallets` stream stays connected through the rotation would never be sent the re-encrypted row again, since its cursor moves on with the other wallets' rows.

### Uploads under a domain key wait for the grants

**Decision.** The engine uploads nothing sealed under a domain key while `wallet_grants_held` and `known_users` aren't live on the current connection. The new grant of a rotation only opens once its issuer's current known-users entry is stored, which may arrive after the grant.

A device that was offline during a rotation otherwise uploaded its queue under the retired key: the revoked user could read those rows, and the other holders couldn't.

### Uploads wait for a reissued grant's issuer to be verified

**Decision.** When the owner reissues a grant under keys the grantee hasn't verified, such as after changing their password, the grantee keeps the key of the older grant but uploads nothing sealed under it. The home page tells them to verify the owner again. Once they do, the new grant opens and the queued rows are sealed under the new key.

**Rejected: only disabling editing in the interface.** A write already queued before the new grant arrived would still go up under the retired key, which the owner no longer holds. The other holders still on the old key could read it, and the owner couldn't.

**Cost accepted.** The server can mark a wallet this way by serving a grant dated after the current one with a broken signature. Verifying the owner again then changes nothing, and the wallet stays read-only until the server stops. The server can already withhold a wallet's streams, so this adds no new denial of service. The server can also clear the mark, by serving the older grant again as the newest row, after which uploads resume under the retired key. It could already get the same result by withholding the reissued grant, so the grantee never learns of it.

### A wallet nobody holds can be created, not overwritten

**Decision.** A `wallets` row nobody holds a grant on is accepted from anyone only if it isn't stored yet. Once stored, only its claim makes it writable.

**Cost accepted.** Renaming a brand-new wallet between its upload and its claim is refused, and the rename is dropped. The server can still let someone else claim it first, which denies the creator the wallet but reads nothing, since its row is sealed under the creator's key.

### Grants and greetings use HKDF, not scrypt

**Decision.** `CURRENT_KDF_SUITE` is HKDF-SHA-512. A new grant derives `K_wrap` with it, and a new greeting derives its fingerprint `h` with it. Account keys stay on scrypt, through `CURRENT_ACCOUNT_SUITE`.

A grant's input is a KEM's shared secret, which is already high-entropy. A fingerprint's inputs are public, and a forger has to find a second preimage of a 30-byte output, so a memory-hard KDF adds nothing an attacker would notice. scrypt cost about 300 ms per call, and every grant wrap, grant unwrap and greeting paid it.

Grants and greetings made under scrypt keep naming `scrypt` in their `cipherSuite` or link, and still open, since `kdfSuites` keeps it.

### The password KDF and the key KDF have separate names

**Decision.** The whitepaper names two primitives. `PBKDF` stretches a password and is scrypt. `KDF` derives from an input that needs no stretching and is HKDF-SHA-512. Every derivation in the whitepaper names the one it uses, so a reader can check each against the code. The code follows: `PbkdfSuite` has a `PBKDF` method, `KdfSuite` a `KDF` method, and an account's `cipherSuite` is `PBKDF_KDF_KGenE_KGenS`. `SCRYPT` implements both, since `kdfSuites` keeps it for grants and greetings made under it.

**Rejected: one `KDF` whose default depends on the input.** A reader couldn't tell from a formula which algorithm runs, and a server naming HKDF for an account was only refused by a registry, not by the type.

### Keys derived from the master key use `KDF`, not `PBKDF`

**Decision.** `PBKDF` runs once per login, on the password, and gives `MK` and `AK`. The two keypair seeds and the known-user key are derived from `MK` with `KDF`. An account's `cipherSuite` names both, as `PBKDF_KDF_KGenE_KGenS`.

`MK` is 64 bytes of scrypt output, so stretching it again adds nothing an attacker would notice: a guess at the password already pays the scrypt run that produces `MK`. Running scrypt on `MK` cost three of the four scrypt runs at each login and registration.

**Rejected: naming only the `PBKDF` and deriving from `MK` with a fixed HKDF.** The `KDF` could then not change without breaking every account, which is the dependency crypto-agility exists to remove.

## Open questions

### Default categories and duplicate keys

A category's `key` is sealed inside the payload like any other value, so the server cannot enforce one `transfers` or `adjustments` category per wallet, and the client schema has no constraints (see The client schema has no constraints). Two devices creating a wallet's defaults independently, or a buggy client, leave duplicates that every device then holds.

Open: deriving the default categories' identifiers deterministically, as `uuidv5(wallet.id, "category:" + key)`, the same way planned occurrences are. A duplicate would then collide on the primary key and resolve by last-write-wins rather than exist as a second row.

The same would help `planned_labels` and `record_labels`, whose pairs the server does keep unique. Two offline devices attaching the same label to the same record create two rows, and the server refuses whichever arrives second, which its device then drops from its outbox. With `uuidv5(record.id, "label:" + label.id)` both would be the same row.

### Rotation cost on large wallets

Revocation re-encrypts an entire wallet on the owner's device while holding a lock that blocks every other client's writes. For a wallet with years of history this may take long enough to matter. Resuming after the owner's device goes offline is settled (see A rotation uploads through the sync streams and survives going offline), and so is progress: the rows go up in batches of 200, and the count of changes waiting to upload is the progress.

**Measured on the client**, with PGlite in Node on an Intel i7-9750H: queueing every record again, reading them back in batches and sealing them takes about 2 seconds for 10,000 records, and 11 seconds for 50,000. They make 5.5 and 28 MiB to upload. The rotating client first downloads the whole wallet again, so the transfer is about twice that. The client's own work is small next to the transfer.

Open: the server's share, which isn't measured. `protect` checks each foreign key of an incoming record with its own query, up to four per record, so the server likely dominates for a large wallet. Checking a batch's references in one query per table would fix it (see the TODO in `backend/sync/tables/access.ts`). Also open: what other users should see during the lock, beyond the home page saying its owner is rotating it.

### Payment processors, and matching payments to claims

The subscription protocol itself is now specified in the whitepaper: a client-generated UUID carried as payment metadata, a claim row the server stores and deletes on redemption, and a 90-day expiry on unredeemed claims.

What is still open is which payment methods to accept, and how incoming payments get matched against claims in practice. By hand to begin with, presumably, which does not scale and needs a plan before it has to.

Posting cash is the only method that closes the linkability window completely, since it involves no third party who knows both the UUID and the payer. It should therefore be offered properly rather than treated as a curiosity, which means deciding where post is accepted and how a slip inside an envelope is matched to a claim.

### Whether `plannedEntry.approved` is needed at all

If a `records` row's existence, matched by its deterministic identifier, is itself proof that a planned occurrence was approved, then `plannedEntry` may only ever need to record dismissals. Left for whoever implements materialisation. See `architecture.md`.

### How backups work at all

**Ongoing.** The obvious approach — regular server-side backups of the ciphertext — quietly undermines key rotation, and this only became clear while writing the whitepaper.

Rotating keys after a suspected compromise is meant to leave an attacker holding a superseded key and nothing it opens. But if the server keeps backups, a copy of the database from before the rotation is sitting right there, and the old password opens it. Rotation defends against an attacker who must obtain a fresh copy; it does nothing against one who can reach for last week's backup. Bounded forward secrecy through frequent rotation, in the Deferred section below, has exactly the same hole.

Two candidate answers, neither adopted:

- **No regular backups at all.** Run several instances on physically separate servers, kept in sync, so durability comes from replication rather than from stored snapshots — there is then no historical copy to steal. Costly, considerably more complex to deploy, and it makes self-hosting harder.
- **Backups encrypted under an admin secret that never touches the server.** Backup and restore become manual, and there is one person who can be coerced into surrendering the key. That is a real weakness but a bounded one: the threat model already grants the adversary the server from the start, so they can take their own copies whenever they like. What this buys is protection in the narrower case where the only copy an attacker can obtain is one taken too late to be useful — which is precisely the case rotation is supposed to cover.

Dependent on the answer, and also unresolved: the retention period, which must be chosen and published for the privacy policy, and what deleting a user account means in the presence of whatever backups end up existing. Backups are deliberately not described in the whitepaper until this is settled.

---

## Deferred

### Bounded forward secrecy through frequent rotation

Forward secrecy is unachievable in general here, because full offline history reconstruction requires that old keys stay derivable. A bounded approximation is possible: rotate keys often, and an attacker must hold a database copy that is fresh relative to when they obtain a password. It turns compromise into a race rather than a certainty.

Not a v1 default — the cost is a full wallet re-encryption per rotation, for a guarantee that is real but partial. Worth revisiting for a higher-risk deployment, where it could be offered as an opt-in setting.

This will likely be told to the user as a personnal mitigation method they can choose to use. There won't be any features/automation for something like this.

### Protobuf for the sync transport

The encryption proof of concept used protobuf for its message payloads. For the streaming sync protocol the gain is marginal: the bulk of every message is already an opaque ciphertext blob, which no schema-aware encoding can compress, and the surrounding envelope is a handful of fields. Deferred in favour of JSON until there is a measurement showing it matters.

### Double-entry bookkeeping data model

A unified double-entry model would subsume transfers, planned payments, savings goals, categories and debts into a single concept. It is a better model. It is also a data-model-wide change, and doing it before v1 ships would mean migrating the data model twice. Deferred to v2 deliberately; see `architecture.md`.

### Showing the changelog in the UI

`CHANGELOG.md` (Keep a Changelog format) is the single source of truth for what shipped in each version, and it stays that way even once this happens — no separate structured file maintained by hand alongside it, since that would just be two sources that can drift.

The planned shape: generalise `scripts/get-release-notes.mjs` (which currently extracts one version's section, for the release workflow) into a real parser that returns every version's heading, date and body as structured data, then expose that either as a build-time generated JSON file bundled into the frontend, or as a small Encore endpoint that parses `CHANGELOG.md` on request. Not decided which, and not needed until there's an actual UI surface (a "what's new" panel, a settings-page link) to put it behind.
