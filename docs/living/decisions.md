# Design decisions

The alternatives that were weighed and rejected, the gaps the design knowingly leaves, and the questions still open. `security-whitepaper.md` and `architecture.md` describe the system as it stands, and the code is the other record of what was decided; this document only keeps what neither of them can say — why a tempting simpler design is not the one we built.

Read it before proposing a design change. If an entry contradicts the whitepaper, the whitepaper is the design and the entry needs updating.

---

## Rejected alternatives

Each entry names a design someone could reasonably reach for again, and says what breaks if they do.

### Accounts, passwords and sessions

**Random keypairs stored wrapped under a password-derived key**, as CryptPad and Filen do, instead of deriving them from the password. Under password compromise both leak the same keys, so the indirection buys nothing while adding a stored ciphertext an attacker with a database dump can grind offline. Its one real difference is changing a password without changing keys, which revokes nothing here: an attacker with an old dump can crack the old password later and recover keys that were never rotated.

**Password recovery, through an administrator or recovery codes.** An administrator who can restore access is the high-value target the architecture exists to remove. Recovery codes do work, and remain an option if support load ever demands them, but they convert every account's security into the security of wherever the user put the code. Revisit only with evidence that lost passwords are a real problem.

**Second-factor authentication.** 2FA protects a login endpoint, and the adversary here controls the server: it already holds what the endpoint would return, and a password alone decrypts a dump without logging in. SMS needs a phone number and WebAuthn binds a device, both against holding nothing that links an account to a person. Revisit only for a deployment where the server is trusted.

**User-chosen usernames.** A handle someone picks is the identifying link the design is trying not to hold, and offering it with a warning means most users defeat the property by accident.

**Hashing the username server-side**, for CryptPad's "plausible deniability for accounts". Against random usernames the property is vacuous, and it complicates the salt lookup at login.

**Decoy answers with equalised timing** for unknown usernames and user ids. Usernames, user ids and wallet ids are random and meaningless, so learning one exists reveals nothing, and the adversary holds the database anyway. It made the backend slower and needed crypto libraries duplicated server-side to reproduce deterministic keys.

**A proof of work at signup.** The server can't check that the client derived its keys from a password, since that needs the password, and proving it holds both keypairs costs a bot about 50 ms, since keypairs from random seeds are cheap. A scrypt hashcash on a one-time challenge from the server was built and measured: at 32 tries it takes a browser about half a second, and let one laptop create about 44,000 accounts an hour, at about a quarter of a CPU-second each. A difficulty a slow phone still tolerates doesn't change that order of magnitude, and a free account offers no feature worth abusing. The per-address rate limits are the brake on bulk signups.

**Rate limit counters in Postgres**, keyed by an HMAC of the address under a server secret. Whoever gets into the server holds the secret too, and hashing all 2^32 IPv4 addresses under it reverses every stored address, which breaks SP 2 and the privacy policy. Counters in memory hold an address only until its window ends. They need every request in one process, so Encore's worker pooling is off: it ran one JavaScript worker per core, each with its own memory, which multiplied every limit by the number of cores. Argon2 and scrypt run on native threads, so one JavaScript thread is enough.

**Counting an IPv6 client per /64 only, or per /56.** A /48 is free from a tunnel broker, so a bot would get the limit 65,536 times over per /64, or 256 times per /56. **Counting per /48 only** stops that, but a mobile carrier hands /64s to many devices out of one /48, and they would all share one client's limit. Each /64 gets the full limit and each /48 a share of 16 times it, which caps a free /48 at 16 clients' worth and still leaves room for a carrier's users.

**Signed tokens (JWT)** instead of opaque tokens looked up per request. They cannot be revoked before expiry without reintroducing a server-side list, so logout would mean nothing. One indexed lookup per request is not a cost worth avoiding.

**An HttpOnly cookie** for the session token. It keeps the token from page scripts, but a script running in the page can call the API from there anyway, and the client keeps `MK` within its reach. One header covers HTTP and WebSocket alike, and there is no CSRF to defend against.

**A WebAssembly or pure-JavaScript Argon2** for `sHASH`. A native binding hashes off the event loop and several times faster. The `argon2` package is native too, but slower than `@node-rs/argon2` and needs an install script to build or fetch its binding.

**An endpoint that replaces the account keys only**, with the grants and known users following through sync. A failure between the two leaves every wallet wrapped for keys the user can no longer derive, since the old salt is gone, and no order of the two requests avoids it. Nothing on the server could recover.

**Rewrapping the domain keys on a password change instead of rotating them.** It is cheaper and revokes nothing: an attacker holding the old password and a database backup still opens everything the old keys wrapped.

**Rotating the wallets before replacing the account keys.** Every rotation would wrap the new domain key for the old `PK_E`, and someone holding the old password — the reason for the change — could take that intermediate grant from the server and unwrap the new key. Wrapping the owner's grant for the new `PK_E` instead makes the device verify and unwrap grants under keys the server doesn't publish yet, held across a reload.

### Cryptography

**A per-record key wrapped under the domain key**, which the encryption proof of concept implemented. It defends against nonce collision under 96-bit nonces; XChaCha20-Poly1305's 192-bit nonce removes that concern at any volume this app reaches, so it costs an extra wrapped key per row for nothing.

**One ciphertext per encrypted column.** XChaCha20-Poly1305 costs 24 bytes of nonce and 16 of tag per operation, so ten fields cost 400 bytes instead of 40. It also leaks each field's length and which optional fields are null, and the server can't act on columns it can't read anyway.

**Encrypting foreign keys too**, to hide the relational graph. The server already learns row counts and change timing from routing metadata, so it hides less than it appears, while stripping the server of foreign keys and cascades and making referential integrity every offline client's job under last-write-wins. Binding the plaintext columns into the AEAD's associated data bounds the exposure instead: the server can observe the graph but not rewrite it silently.

**UUIDv7 row identifiers.** They embed a creation timestamp, leaking activity timing in plaintext. Ordering is carried by `op_time`.

**Deferring post-quantum primitives to a later upgrade.** Financial history has a long confidentiality lifetime, so harvest-now-decrypt-later is live, and retrofitting means re-encrypting every wallet and re-verifying every identity. Hybrid rather than pure post-quantum, because the post-quantum constructions are young.

### The classical partner in both hybrids is P-521, not P-384

**Rejected: P-384**, which is `@noble/post-quantum`'s own preset for `KGenE` and the natural symmetry choice for `KGenS`. ML-KEM-1024 and ML-DSA-87 are NIST Category 5; P-384 is Category 3, so the hybrid is only as classically strong as its weaker half. P-521 is the closest NIST curve at matching strength. Symmetry with a mismatched KEM is not a reason to repeat the mismatch.

**Rejected: Ed448** for `KGenS`. Roughly 224-bit, short of both P-521 and ML-DSA-87's Category 5, and mixing curve families buys nothing once P-521 serves both.

**Gotcha.** `combineSigners` concatenates its components' signatures rather than hashing them together the way `QSF` does for the KEM, so `KGenS` is a coarser guarantee than `KGenE`: forging still requires breaking both components, but no single combiner output ties them together.

### Crypto-agility is carried in the data, not just the code

**Rejected: naming only the current suite in the code.** Every stored ciphertext and key record carries a `cipherSuite`, so a suite can be replaced without a flag day and migration is incremental. Deleting an entry from a registry is what retires a suite, a decision made on its own rather than as a side effect of adding a new default.

**Rejected: registering ML-KEM-1024, ML-DSA-87 or P-521 alone**, as the proof of concept offered. Every registered KEM and signer is hybrid, so no suite the server names, for a login or for a peer, resolves to keys that aren't post-quantum. ECDH over P-521 alone isn't a secure KEM either: its secret is the raw shared x coordinate, so the negated point is a second ciphertext for the same secret. And each half of a `combineSigners` signature verifies alone under its own algorithm, with the matching part of `PK_S`, so a registered `ml-dsa87` or `p521` signer would let the server present a hybrid account as a single-algorithm one.

**Rejected: reusing one generic "hybrid" name** for both the KEM and the signer, as the proof of concept did. `ml-kem1024-p521-qsf` and `ml-dsa87-p521-concat` each name one construction, so a future differently-built pairing of the same algorithms gets its own name instead of silently replacing this one.

**Rejected: one column per primitive**, or registering every combination as a named suite. A `cipherSuite` joins its components with `_` in the order they are applied, each resolving in its own registry. One column per primitive would multiply a sealed row's associated data; a list of combinations grows multiplicatively and can't be written in advance, since a grant's KEM is dictated by whoever receives it.

**Rejected: one `KDF` whose algorithm depends on its input.** A reader couldn't tell from a formula which algorithm runs, and a server naming HKDF for an account would be refused only by a registry, not by the type. `PBKDF` (scrypt) stretches passwords; `KDF` (HKDF-SHA-512) derives from high-entropy inputs — grants, greetings, and everything derived from `MK`. Deriving from `MK` with a fixed HKDF instead of a named one would make the `KDF` unchangeable without breaking every account.

**Rejected: Argon2id in `KDF`.** It needs a native binding to be fast, which exists only server-side. In the browser it is too slow for a derivation that runs on every login and every KEM operation.

**Gotcha.** Argon2id's memory-hardness adds little even where it is used. `AK` is 64 bytes of scrypt output, and an attacker grinding a weak password from a dump tests each guess against the stored public keys instead, never touching `sHASH`. The scrypt parameters are what protect a weak password.

**Rejected: `btoa`/`atob`** (deprecated) and **the native `Uint8Array` base64 methods** (baseline only since 2025). The pinned Node 26 ships them, so only browser support holds them back. Worth revisiting once it is broader.

**Rejected: signing each known-users entry** with the owner's signing key, as the original plan had it. An AEAD tag under a key nobody else holds is already exactly that tamper-evidence, and associated data binds the entry to its owner. Neither stops rollback to an older genuine version.

**Rejected: keeping known users local-only.** Every verified relationship would be lost with the device, which multi-device rules out.

**Rejected: read-aloud fingerprints (safety numbers)**, decimal or emoji, as the proof of concept implemented. We instead offer the full hash, with no manual comparison, through a link that can be either shared remotly or scanned in person. This is safer and simpler for users. Signal also stopped using the safety numbers since then.

**Rejected: leaving the account suite out of `h`**, on the reasoning that the client fetches it from the server anyway. The server's answer is only its word until the link authenticates it, and the suite decides which scheme verifies the peer's signatures for as long as the known-users entry lasts. **Registering only hybrid signers** was rejected as the only defence, since it holds only while no registered signer accepts another one's key bytes.

**Rejected: storing a peer's fingerprint `h`** instead of their `PK_S`. `h` derives from the link's `salt_g` and a nickname the user can rename, so it can't be recomputed from a re-fetched key, and every re-check would repeat a memory-hard derivation to reach a comparison the key gives directly.

### Sharing, grants and revocation

**Cryptographic read/write enforcement**, as CryptPad does it: writers hold an extra signing key and the server verifies every row. It is the only version that survives a compromised server, but an adversary controlling the server can already delete, roll back or refuse any row, so write integrity is not a guarantee the system has. Buying it for one narrow case, at a keypair per wallet and a signature per row, is not worth it. Revisit only if write integrity becomes a goal in its own right, solved generally.

**Rotating forward only, leaving existing ciphertext under the old key.** Cheaper, and it looks free because a revoked user already holds a decrypted copy of everything they could read. But anyone who ever held the old key still opens the wallet's whole history in any dump taken later. Re-encryption makes a post-rotation dump worthless to them. Rotating now and re-encrypting lazily reaches the same end state but leaves rows under two keys at once, which every client must handle and the rotation lock cannot sensibly cover.

**No generation counter on grants**, on the reasoning that re-encryption makes a replayed grant inert. That holds only for the revoked user; replaying a remaining holder's pre-rotation grant rolls them back to the retired key, which the revoked user still holds. The security audit of 2026-09-21 demonstrated it. A signed `granted_at` that always increases serves as the counter, so **a counter field on the wallet** was rejected as another field to keep consistent across every grant on every rotation. **Applying the floor only under the same signing key** was rejected too: it let a replay of a grant re-signed by a password change roll a holder back to the retired key. The floor is bounded by `MAX_CLOCK_SKEW`, the margin the server already applies to `op_time`, so a grant signed with a stolen old password can hold a wallet shut for minutes instead of for good. **Checking the date on the server only** was rejected, since the server is the party that helps the attacker; it runs the check as well, so an owner's device whose clock runs ahead keeps its grant queued rather than spreading it. **Clamping a grant's date to the bound instead of refusing it** was rejected because the signature covers `granted_at`, so a clamped grant no longer verifies.

**Signing only who may reach which wallet**, not the wrapped key. `Encap` needs only the grantee's public `PK_E`, so the server could wrap a key of its own and keep the genuine signature, and everything the grantee wrote would be readable by it. `deleted` stays unsigned, since the grantee drops a grant to leave the wallet and couldn't sign that.

**Verifying a grant against the granter's published keys.** A key fetched from the server is only its word, and proves nothing against the one adversary the signature exists to stop. **A greeting link carrying a return proof**, so one link suffices, was rejected because the grantee would have to remember the salt of every link they sent, and every grant would carry a field only its first use needs.

**Letting any writer share or issue grants.** A writer holds the domain key and could pass it on outside the app, so it looks free. But nobody could rotate a wallet several holders had shared, so revocation and password changes would stop working. Server-side, needing write access rather than ownership let a revoked writer keep a second account's grant for good, since only a grant's issuer can change it, and the only way out was a fork.

**Rewrapping every grant stored locally on a rotation.** A revoked user could restore their dropped grant, last-write-wins would store it on the owner's device, and the next rotation would carry them into the new key. **Keeping only the confirmed grant ids** fails too: a grant row isn't sealed and its id isn't signed, so the server could serve a confirmed grant with the revoked user as its grantee.

**Forgetting a wallet's contents when its access came back**, so a device that wrote while revoked took the server's version instead of uploading its fork. Seeing the access loss meant receiving the grant row stored `deleted`, and `wallet_grants` is unique on `(user_id, wallet_id)`, so a revocation and a regrant are two writes to one row and a stream carries current state. A device offline between the two never saw the drop, and an online one saw it only when they landed in different batches, which a rotation writes them too close together to rely on. When it did fire it destroyed rows written while revoked that the server never held, and left behind rows it could not trace to their wallet. **Refusing every row dated before its grant's `granted_at`** was rejected in its place: `granted_at` rises on every reissue, so a rotation that took nobody's access away would discard legitimate offline writes, and telling a revocation apart from a rotation needs a second signed date carried across rotations, which is a new grant field for a rule only an honest client follows, since `op_time` is stamped by whoever wrote the row.

**Re-signing a peer's grant during a password change.** Their `cipher` and `ENC_DOM_KEY` come from the server, so signing them with the new key would vouch for a key the server could have wrapped, and a re-signed grant for the old domain key could later be replayed to a peer who verified the new key.

**A dedicated sharing endpoint.** The grantor's stream already batches, acknowledges and stores grants and the grantee's already delivers them live; an endpoint would repeat the same checks outside the engine.

**Deriving a sync registration's name** from its table and domain column. Two domain columns on different tables can share a name, so it isn't unique either.

**Routing a self-issued grant's rewrite to `wallet_grants_issued`.** The client can't tell a claim from a rewrite from the local row alone, since both are local writes of the same grant. Keeping a write check on that rewrite was rejected too: it refused an owner who downgraded themselves from upgrading back, which protects nothing.

**Linking a new known-users entry to the one it replaces**, instead of a version number. The server may one day hard delete soft deleted rows, leaving the link pointing at nothing, and the user still has to remember something to notice a replay. **A hash chain over the whole list** only reduces what they remember to one number, and a new device still can't tell. **Asking the peer for a fresh signature before sharing** fails because the attacker holds the peer's old signing key. **Key transparency or gossip between peers** needs an authority this architecture doesn't have. **Changing the user's password on every re-verification** is sound — a new password derives a new user key, so older entries stop opening even on new devices — but costs a password change, every peer verifying the user again, and a rotation of every wallet they own, per re-verification.

**Escrowing the new domain key on the server**, sealed for the owner's account keys, so another device of theirs could finish a rotation a lost device started, with the lost device's edits included. It puts a second path to the wallet's content on the server for every rotation, for a case any device that stores the wallet already covers. Taking over from the local copy loses only what the lost device held alone, and the owner is told so before.

**Detecting a takeover from the owner's own grant**, by noticing it wraps another key than the rotation's. The lost device's rewrapped grant can arrive in the middle of a takeover and stop it for nothing. Reading the flag says it directly. **Stopping a rotation at the first refused stream** was rejected for the same kind of reason: a refusal sent before the flag moved back to this session is stale, so the rotation reads the flag before giving up.

**Holding back uploads on the client** until a resumed rotation has confirmed it still holds the flag, instead of the server refusing a batch that names a rotation the session doesn't hold. The flag can move between the check and the upload, so a row sealed under a dead key can still be stored. **Taking the flag again to confirm a resumed rotation** was rejected too: a flag nobody holds would be taken by a rotation that is about to abandon, opening a window where its rows are stored under its key before it releases the flag.

**A lock per user rather than per session** during a rotation. The owner's other devices could keep writing under the superseded key.

**A foreign key from the rotation flag to its session**, cascading on deletion. An expired session would clear the flag of a half-re-encrypted wallet and let every other session write under the old key again.

**Sharing again under the old key, then rotating**, for a peer whose keys changed. The grant went up before the rotation was stored, so a tab closed in between left the peer reading the wallet under the old key, which their old password still opens, with nothing left to resume. The rotation issues the peer's grant instead, so they never receive the old key. That makes the rotation issue a confirmed grant again even if it was dropped. **Skipping a confirmed grant that was dropped**, so a holder who leaves while a rotation runs stays out, would skip the re-shared peer too. Telling the two apart by the drop's `op_time` rests on the leaving holder's clock. Such a holder is added back and can leave again.

**Only flagging a grant issued for a peer's old keys in the share modal**, after the owner verified the new keys. Until the owner noticed and shared again, everything they wrote stayed under the key the peer's old password opens. The greeting page sends the owner to the rekey modal instead.

**Issuing an API key again**, replacing it with a new key reaching the same wallets, such as after one of them was rotated. Replacing the key deleted the old one without rotating its wallets, so a copy of the old key kept every domain key it had unwrapped and could read every row added afterwards. Only revoking deletes a key, and revoking rotates, so the user revokes the old key and creates a new one.

**Keeping API keys across a password change**, with their records sealed again under the new `K_U`. Whoever had the old password could have created a key, which would keep reaching the wallets others shared with the user, since only their owners can rotate them. The user creates their keys again instead.

**Putting the re-encrypted rows in the password-change request.** A wallet with years of history may exceed one transaction, and it would repeat the batching the streams already do.

**A new endpoint the wallet list queries** for rotation state. It answers once, so the wallet stays stale until something asks again. **Making `wallet_rotations` a synced table** was rejected too: its rows carry the session id holding the lock, which never leaves the server today, and clearing the flag is a hard delete, which no notification or incremental sync carries.

### Sync engine

**Denormalising `wallet_id` onto every synchronised table**, instead of a `joinDomain` function. It leaves the engine untouched, at a redundant column on nine tables that can drift from the relation it duplicates — and since clients write rows, the engine would have to overwrite it from the connection's domain on every write anyway, so the simplicity is partly illusory.

**Gotcha.** Queries through `joinDomain` must select the registered table's own columns explicitly. A join on an unqualified select nests the result under table names, and the engine reads rows flat.

**Filtering a dropped grant inside `joinDomain`.** The join only says how a table reaches its domain, and every store query reuses it, including the check for rows in other domains, which has to see every domain a row is in. A `visible` condition sits beside it instead.

**Making the `wallets` stream follow its join**, so a newly granted wallet is pushed rather than fetched. It would listen on `wallet_grants_changes` beside its own channel and compare the grant's `op_time` as well — two special cases in the generic engine for one table, where the fetch costs one request per connection that brings new grants. **Having the grantor rewrite the wallet row when sharing**, so its `op_time` moves, was rejected because `op_time` is in the associated data: re-sealing turns sharing into an edit that last-write-wins can overwrite, pushed to every holder for a change that isn't one.

**Opening a stream only once its key is held.** It needs the engine to track key availability and the key held when each wallet was refused, and to re-fetch a rotated wallet's row, since the `wallets` stream spans every wallet and can't wait for one. An abandoned rotation never changes the key, so a device refused during one stayed closed until it restarted. **Holding the cursor back behind an unreadable row** pins the whole stream — one wallet row from an unverified peer would make every reconnection re-download from there. **Re-requesting failed rows by id** changes the protocol and forces a reconnection on every key change. **A live query on `wallet_grants` in the app** needs nothing from the engine, but nothing orders it before the wallet fetch that needs its keys. Keeping the row in `sync_undecoded` and moving the cursor past it costs none of that.

**Keeping only the issuer and `granted_at` in `key_sources`**, rather than a copy of the grant. Last-write-wins lets a replayed grant with a newer `op_time` overwrite the accepted one in `wallet_grants`; at the next start the replay is refused and nothing is left to unwrap the key, so the wallet locks for good after one reload. **Holding the record in memory** fails the same way, since every start unwraps from the local database where the replay already won. **Clearing the record when the grant is dropped** lets the server deliver the grant dropped and then replay the old one, which would meet no record. **Recording our own grants through a live query** lets the server withhold the echo of a rotated grant and replay its predecessor before the query runs.

**Resolving a delivered row's parent through a registry column of its own**, to catch a row served on the wrong wallet's stream. It repeats the first join of `joinDomain`; inserting in a savepoint and resolving through `joinDomain` covers every table with one check.

**One stream per table.** A wallet page opened nine WebSockets, and the tables of one wallet arrived in any order. Uploads needed a dependency level per table, a wallet's higher levels held back until its lower ones were acknowledged, pages declaring the tables they show, and a download of the parent tables before deleting a wallet so no child was left behind. A stream per domain carries its tables in registry order, parents first, and a batch holds a parent and its child together, which the server stores in order.

**One cursor per domain.** The initial sync sends the tables one after another, so a cursor moved by the first table's rows would skip the rows of a later table not sent yet when the stream drops. Each table keeps its own cursor, keyed `${table}:${domainId}`, and `withDeleted` names tables for the same reason: downloading the known users again must not download the user's wallets and grants again.

**Sending the cursors in a first message** rather than the handshake. The server could do nothing until it arrived, which adds a state to the protocol. Encore carries a stream's handshake as query parameters, so `cursors` travels as a JSON string.

**Declaring each registration's parents by hand**, for the server to refuse a child whose parent it refused earlier in the batch. Registration reads them from the Drizzle schema's foreign keys, so they can't drift from the constraints that would refuse the child anyway.

**Refusing an orphan with its parent's error.** A child of a parent dated again would read as a sign the clock is ahead, since its own `op_time` is right, and would wait out a backoff its parent no longer needs. `aborted` names the reason, so the client sends the child again with the next batch and its parent decides the wait. **Storing the child whenever its parent already exists on the server** needs a query per refused parent, for a child that goes up with the next batch anyway.

**Sending the user's tables in upload order**, wallets before grants. Each wallet row of a first sync would arrive before the grant holding its key, be kept unopened, and be opened again once the grants arrive. The server sends the grants first, and the client uploads the wallets first for the grants' foreign key, so the two orders differ for these tables.

**Dropping `uploadRequests`** with the per-table upload loops. A loop that finds nothing left ends, and rows a trigger queues meanwhile reach the engine through the outbox live query after the loop checked. The pass they schedule finds the loop still running, so without a request to check the outbox again, the rows wait for the next change.

**Choosing the tables of an upload batch from the engine's outbox counts**, instead of reading the table names inside the batch's transaction. The counts come from a live query and can be older than the transaction. A parent and a child written together could then show only the child's table, and the child would be sent without its parent. The engine does use these counts to choose which streams start an upload, where an old count only delays the upload: the live query schedules another pass when it catches up. Reading every table without checking the outbox first costs about 70 ms per batch in the browser, since each query is a round trip to PGlite's worker.

**Local foreign keys on the client.** A wallet's stream sends parents first, but a row this device can't open is kept in `sync_undecoded` rather than stored, so its children would be refused, and an initial sync cut short leaves children whose parents never arrived. **`DEFERRABLE` local constraints** only cover rows in the same transaction, and each message is stored in its own. **Holding back a row the local database refuses** needs somewhere outside the database to keep it, for a constraint that then protects nothing.

**Foreign keys on `records.transfer_id` and `categories.category_id`.** The two halves of a transfer name each other, so neither can be stored first. A category tree could be ordered by uploading each depth in its own batch, but that burdens the client for nothing. **Writing one half then linking with a second write** needs two round-trips and leaves a window where other devices see a half-linked transfer. **Protecting a batch as one unit**, accepting a reference to a sibling in it, makes `protect` depend on the batch around a row and the order rows are applied in, to guard a link that protects nothing confidential.

**Restoring the stored value of a column `protect` refuses**, such as a foreign key pointing outside the domain, and storing the rest of the row. Plaintext columns are in the associated data, so the stored row no longer opens, and the client keeps the row it sent until either side changes it again. **Sending the rewritten row back** costs a push per rewrite, for a row only a broken or malicious client sends. **A tie rule in the trigger keeping the stored row** leaves it with an older `op_time` than the client's version, which last-write-wins on the client then keeps. `protect` refuses the row as `permission_denied` instead, and the server pushes its version back like after any final refusal. It overwrites only `rotationLease`, which the server owns, and a dropped grant keeps its stored columns, so a drop sent over an older version of the grant stores the newer one, deleted, while the device keeps its older version, deleted too. Nothing reads a dropped grant's other columns.

**An echo map**, kept per stream, of the rows it stored, removed when their notification arrived. A write dropped by last-write-wins never fires a notification, so its entry stayed for the life of the stream and leaked, and two writes at the same `op_time` from different connections suppressed the wrong one. **Pushing every echo back** was the fix that replaced it, and doubled the traffic of every upload: a rotation sent the whole wallet up and received it all back. The notification now names the stream that wrote it as `origin`, set per transaction through `nt1.origin`, so the writer skips it with no state to leak. The writer then has no row to move its cursor with, so the watermark published after each batch moves it.

**A last-upload timestamp per stream** instead of the `sync_outbox` trigger. Received rows carry other devices' clocks, so rows just downloaded look like local changes and need an in-memory echo map a reload loses; a row from a clock running ahead looks new until the local clock passes it; a write landing between the query and the timestamp moving is never sent; and moving it back after a failure re-uploads everything.

**Comparing `op_time` for the incremental sync**, rather than the server's `synced_at`. An edit made offline in the morning and uploaded in the afternoon is dated before a noon cursor but arrives after it, so an `op_time` comparison never sends it. **A server-side sequence** has the same gap between numbering and commit, so it needs the same margin in a unit that is harder to reason about.

**Cursors taken from the newest row received, with a margin.** A row is stamped when written but visible only on commit, so a row committed after the client's newest one can carry an older `synced_at`. Starting the incremental sync a minute before the cursor covered that, but sent every row of the last minute again on every reconnection, and a transaction running longer than the minute still lost its rows. The server's watermark is exact and sends nothing twice.

**Sending the watermark on a timer** to every stream. Every idle client would get a message every few seconds for nothing. A stream forwards a watermark only when it sent something since its last cursor, so an idle stream stays silent.

**Listening only after the initial sync**, and counting on the cursor for a row committed in between. The next watermark moves the client's cursor past it, so no reconnection sends it again. The stream listens before it selects, and holds notifications back until `initial` is sent. For the same reason, a dropped listening connection ends every open stream rather than only listening again.

**One transaction without row locks** for an incoming batch. Under read committed a grant dropped after the check still commits before the rows do, so the transaction alone narrows the window without closing it, and a write landing under the old key after a rotation started loses data.

**Gotcha.** The rotation flag is read in a statement of its own after the grant is locked. A statement that waited on the grant's lock still reads from the snapshot it started with, and would miss a flag set while it waited.

**Gotcha.** Two batches that each read a grant `FOR SHARE` and then update it can deadlock. Postgres aborts one, and the client reconnects and sends it again.

**Splitting the notification inside the trigger**, looping over identifiers and calling `pg_notify` per slice. It would cover writers outside the sync engine, but the store is the only writer to synced tables, and it leaves a single unbounded statement. **Notifying without identifiers**, with listeners re-querying by `op_time`, costs every listener a query per notification to rediscover what the writer already knew. Chunking the insert into statements of at most 100 rows solves both, so the client may send a batch of any size. Its batches of 200 only bound the size of one WebSocket message.

**Gotcha.** A `NOTIFY` payload is capped at 8000 bytes and each UUID costs 39 of them, so a statement over roughly 200 rows failed outright. Postgres also caps bind parameters per statement at 65535.

**Clamping an out-of-range `op_time`** instead of refusing the row. `op_time` is in the associated data, so the row would no longer open. **Refusing it as `invalid_argument`** makes the client drop it, so a device whose clock runs ahead loses its writes; `out_of_range` keeps it queued.

**A `NOTIFY` when a session is deleted**, instead of re-checking the session per push and per batch. It needs a second listener and misses expiry.

**Filtering a rotating wallet's row per session** on the `wallets` stream. A session whose stream stays connected through the rotation would never be sent the re-encrypted row again, since its cursor moves on with the other wallets' rows.

**Reconnecting a wallet stream refused as `unavailable` with the usual backoff.** A rotation lasts minutes, so the stream spent all of it in backoff. The app read as offline while the server answered every other stream, and a wallet that never synced showed as loading for the whole rotation. The refusal carries the lease of the lock, so the stream waits for the stored flag to stop carrying it instead. A retry every five minutes covers a device that fails to read the flag.

**A boolean rotation flag on `wallets`.** A takeover left it true, so `publishRotationFlag` wrote nothing and the device that lost the rotation learned it only when the server refused its next upload. A refused stream could not tell a refusal sent before the flag cleared from one sent during the rotation either, so the client counted calls to `retryWallet` to guess. A lease per acquisition answers both, since a takeover writes a new value and a refusal names the lock it saw.

**Taking a flag that carries another lease as proof of a takeover**, without asking the server. The stored flag can be older than the rotation's own lock, such as the lost device's flag that a takeover moves away from, so a running rotation confirms any flag other than its own lease with `GET /api/wallets/:id/rotation`.

**Holding a wallet over a refusal without a lease.** Nobody holds the lock then, so no change of the flag would end the hold, and a refusal arriving after our own rotation abandoned would wait the full five minutes. Those rows wait out the usual upload backoff instead.

**Ending a hold when a grant on the wallet changes, or when the wallet is asked for again.** The flag says when the rotation ends. A grant rewrapped by the rotation arrives before the flag clears, so ending the hold then only reopened a stream for the server to refuse again.

**Storing every flag a wallet lookup reports.** The user's stream can deliver a newer flag before a `GET /api/wallets` response arrives, and writing the response would put the older one back. The local flag keeps the `synced_at` of the wallet row that reported it, which the server moves whenever the flag changes, and a report older than the stored one is ignored. The hold's lookup stores nothing anyway: it only ends a hold whose lease the server no longer carries, and the hold otherwise waits for `status.rotations` to show its lease.

**Closing the stream over a refused row**, with the client finding the row by sending the batch again one row at a time and dropping the row refused alone. Every refused batch cost a reconnection, and up to one round-trip per row to find the culprit. A row sealed for a lost rotation refused the rows of every other wallet in the batch too. **Naming the row in the error that closes the stream** removes the search but keeps a reconnection per refused row. The ack lists the refused rows instead, and the stream closes only over the session or the whole domain.

**One savepoint per row.** A batch of 200 clean rows would pay 200 savepoints, when almost no batch holds a refused row. Halving the rows on a refusal costs a clean batch one savepoint, and each refused row about two tries per halving. **Retrying the whole transaction without the refused row**, rather than splitting under savepoints, checks the session and the access again on every try, since Postgres can't carry on a transaction after an error.

**A rotation claim beside the batch**, listing for each wallet the ids of the rows sealed under its rotating key. The client built it apart from sealing, so a key installed between the two made them disagree, and the generic engine checked a rule about wallets. **A claim naming only wallets** needs the server to know which wallet each row is sealed for, a rule per table in the generic engine. Each row sealed under a rotating key carries `rotating: true` instead, set in the call that picked the key, and the domain type's `refuse` knows the wallet: the row's id on the user's stream, the stream's domain on a wallet's. **Checking the marker in `protect`** repeats one domain rule in every registration. `refuse` runs after `protect` because the access checks lock the grants that a takeover waits for, so the rotation lock can't move before the batch commits.

**Only keeping the rotating wallet's stream open, and opening received rows under the new key alone.** Other reconnections still happen during a rotation, such as a dropped connection or a rotation resumed after a restart. On each one the server sends again every row written in the minute before the cursor. After an import or an earlier rotation, that is every row of the wallet, still sealed under the old key until its new version is acknowledged. The client couldn't open them and logged a warning for each. Opening them under the old key costs nothing, since the requeue dated every local row after them and last-write-wins drops them. We accept one cost. A row written before the lock that the server holds back, dated after the requeue, would open and win, so the server keeps it sealed under the old key. Only a server withholding rows can cause that, and withholding a row is already in its power.

**Holding each refused row on its own** rather than the stream that sent it. The other rows would keep uploading, but every held row would cycle back through the server once its wait ended. With a clock ten minutes ahead and 50,000 rows queued, that is about eight round trips a second for as long as the clock stays wrong. The stream waits instead, and the outbox goes oldest first, so the rows behind one refused as dated ahead are dated later and would be refused too.

**Holding the `unavailable` rows of the user's stream through the wallet's stream retry.** A pass forgets the retry of a wallet whose stream nobody wants, and a queued `wallets` row doesn't make it wanted, so the hold would be forgotten on every pass and the row retried in a tight loop. A lock hold per wallet keeps the lease instead, lasts until the flag stops carrying it, and keeps the wallet's rows out of every stream's batches meanwhile, so the user's other rows still go up. A settle names the wallets it waits for, so a held row of another wallet on the user's stream doesn't keep it waiting.

**Deleting a row refused for good whatever its `op_time`, or fetching the server's version of it apart from the stream.** Either can remove or overwrite a newer version that arrived from another device meanwhile. The delete matches the `op_time` that was sent, and the server's version comes through the stream's push queue, after the `ack` and in order with every other change.

**Dating a row again with an `UPDATE`.** `replace_if_newer` dates a local update after the version it replaces, so the row would stay ahead. A trigger setting such as `nt1.restamp` could tell it to stamp the current time, but changing the triggers migration means regenerating the client migrations, which forces every client to clear its IndexedDB. Deleting and inserting the row again in one transaction gets the current time from the triggers as they are. **An index on the outbox's `op_time`**, for the oldest-first order, is a schema change and costs the same.

**Finding a row dated ahead through `table.dateKeys`.** It lists every date column, user dates included, such as a planned entry's date, which may lie in the future on purpose. The engine checks `opTime` and `grantedAt` by name.

**Failing `settle` for the whole app while the clock is ahead.** A page settling wallets whose streams upload nothing doesn't need the clock. Only a stream whose wait carries `clockAhead` fails.

**Hard deleting every soft deleted row after 90 days.** The server can't tell an edit of a hard deleted row from a new row, since identifiers are random or derived and carry no creation time. A device that comes back after the purge with an edit it made before the deletion would recreate the row, and an owner's device holding an old version of a revoked grant would give the revoked user their access back. Deleted rows stay as tombstones instead, with nothing sealed in them, and only rows under a parent no client can bring back are hard deleted.

**Refusing a cursor older than the retention period**, so a device that was away too long downloads everything again and drops what the server no longer has. It throws away every edit the device made offline, which is the data a local-first app exists to keep.

**Emptying the payload of a deleted row on the server.** `deleted` is in the associated data, so today the server can't forge a deletion. A tombstone the server makes itself carries no seal, so accepting one would let the server wipe any row on every device. The client seals the empty tombstone instead. **Refusing a deleted row whose payload is too big to be empty** was dropped too: only a modified client would send one, and it could keep the row live just as well. The bound would also depend on the cipher suite.

**Measuring the 90 days on `op_time`.** A client stamps it, so a deletion made offline and uploaded months later would be hard deleted as soon as it arrived, before any other device saw it. `synced_at` is the server's clock.

**Encore's `CronJob` for the cleanup.** Only Encore Cloud triggers it, and the app is self-hosted. **`pg_cron`** depends on what the Postgres host allows. A timer on every node and an advisory lock work anywhere, with any number of nodes.

**Measuring a user's storage with `pg_column_size` over their tables on each batch**, instead of counters kept by triggers. It costs a scan of every row the owner stores, per batch, which grows with the very data the limit bounds. The counters cost one upsert per statement, and cleanup measures again only the wallets it deleted rows from.

**Uploading deletions while the owner's storage is full.** The server accepts a batch that doesn't grow the storage, so the client could keep sending deletions alone instead of holding every upload until the engine starts again. But the client can't tell whether the server holds a row. A row created and deleted while the storage is full arrives as a new tombstone, which grows the storage, is refused, and would be sent again on every reconnection. Deleting barely frees any storage anyway, so the way on stays support raising the limit, and a deletion waits for the next start like any other row.

**Counting the payload length the client sends**, rather than the stored row. It is cheaper than a trigger, but misses the plaintext columns and the row overhead, and would need its own bookkeeping for updates and last-write-wins drops, which the trigger sees for free.

**Charging the user who writes a row** rather than the wallet's owner. A writer could then fill someone else's wallet past what its owner pays for, and a shared wallet would have no single limit to hit.

### Payments

**Charging the payer the fee of their payment method.** Payrexx's fees differ by method, from 1.25 % + CHF 0.18 for TWINT to 3.50 % + CHF 0.30 for Alipay. Swiss price display law requires a surcharge for one method to be announced before the payer picks it. naito.one pays the fees instead, and every centime paid is credited. The app doesn't show the fees either, since the payer pays the same with every method.

**A subscription Payrexx manages.** Payrexx charges a subscription the same amount at each interval. A renewal here charges the price of the day, and moves to the shortest interval offered after a price drop. So we have Payrexx save the payment method as a token, charge the renewals ourselves and handle cancelling ourselves.

**Recurring payments by Alipay or WeChat Pay.** Payrexx can't save either as a token, so nothing could charge a renewal. Recurring payments are by card, by TWINT, or by a standing order the user sets up at their bank.

**Letting the payer pick the method on Payrexx's payment page.** Our page asks for the method, and the payment page offers only that one. The list of methods stays in the app's hands, along with the strings that describe them. We name each method the way Payrexx does, so the name goes to the payment page as it is.

**Trusting what the webhook's body says about a payment.** Payrexx sends a delivery again for days, so one can say `confirmed` about a payment refunded since. We read the transaction back from Payrexx, and take two things from the body: the transaction's id, and the token it created or charged, which a read of the transaction doesn't return. The payment page names the token too, so a recurring deposit whose first payment is delivered without one reads it there. **Dropping the signature check, since we read the transaction back**: a payer could then post their own transaction id after its row left `payrexx_transactions`, and we would refund a payment we credited. They could also name someone else's token beside a payment of their own, and their renewals would charge it.

**Answering a delivery with a 500 when Payrexx refuses a call for good**, such as the refund of a payment that can't be refunded. Payrexx would send the delivery again for days and refuse the call each time. We log it and answer 200. **Doing the same when Payrexx can't find the delivery's own transaction**: it has just told us about the transaction, so it will find it later, and a 200 would lose the payment. The exception is a delivery about a token itself that Payrexx no longer finds: we deleted that token, and we act on a token through its charges, so we answer 200.

**An advisory lock around the renewal run**, like the cleanup's. Each charge calls Payrexx outside any database transaction, so a lock would have to be held on a connection for the whole run. Each deposit is claimed with a compare-and-set on `next_charge_on` instead, so any number of nodes can run the scheduler. **A cron job of the infrastructure** was rejected for the same reason as the cleanup's: the timer works on any host, and the claim already makes several nodes safe.

**Charging again while the last charge is still under way.** Payrexx answers a token charge once the payment method accepted or declined it. We store the charge's transaction before reading how it ended, and a charge that is neither `confirmed` nor failed may yet arrive, so a second charge could charge the payer twice. The scheduler reads the last charge first, credits it if it arrived, and waits for the next try while it is under way. After the last try it gives up even while a charge is under way: it deletes the token and the deposit, and a charge that still arrives matches no deposit and is refunded. **Storing the charge whatever the deposit became meanwhile**: the charge's webhook can credit the deposit before we store it, and the deposit would keep a charge it no longer waits for, which its next renewal would read instead of charging. We store it only while the deposit still waits for the try we claimed.

**Spending every missed try at once after the scheduler was down.** The next try is the first retry day after today, counted from the due day, so a scheduler down for days charges once and waits.

**Reversing the credit of a chargeback.** The credit stays, as for any dispute, and the payment policy names a contact address for disputes. A payment Payrexx reports as `chargeback` or `disputed` deletes the token and the deposit of its reference, so the payer is never charged again.

**Test mode without the provider's secrets**, which credited every payment at once in a development environment. A server without a payment provider lets every account sync for free, so nothing there could pay anyway. Trying payments needs the secrets of a Payrexx instance in test mode.

**Granting free time through an invite.** Invites let testers into the test version, whose Payrexx instance takes test cards, so they go through the same payments as everyone. A self-hosted server without a payment provider lets every account sync for free anyway.

**Locking a username across `users` and `signup_invites`**, so a signup without an invite and the creation of an invite for the same username can't both pass. The signup has to pick that exact username in the same instant, and on a closed server it can't sign up at all. The invited signup would then fail on a taken username and keep its invite.

**Making every account of a server without a payment provider pay.** Nobody could pay there. Someone self-hosting for personal or internal use would have to give each account paid time by hand.

**A transaction id generated by the client, `PRG(16)`.** The deposit is created by a logged-in request, so the server sees the link to the account whichever side generates the id. Generating it on the server lets the unique constraint settle a collision, and keeps it to 15 digits a person can copy onto a slip by hand.

**Crediting 30 days per `MONTHLY_PRICE`.** A 6-month renewal that arrives on time would then drift away from the day `paidUntil` ends. Whole months are calendar months in UTC, clamped to the end of a shorter month; only the remainder counts in days. The clamp still moves a date past the 28th back by up to 3 days, such as 31 August to 28 February to 28 August, which the grace period absorbs.

**Storing what the user chose: a kind, a method and an amount.** The server credits what arrives, so the choice changes nothing it does, and each field is one more fact a database dump holds about the payer. The method and amount of a payment through Payrexx go to it with the payment page and are not stored. `recurringInterval` is the one choice the server keeps, because it decides whether the deposit outlives its credit, and when the cleanup gives up on it. A recurring card or TWINT deposit also keeps its token id, which renewals charge.

**Selling lifetime accounts, and taking donations.** Kept plain and simple: every payment buys time in proportion to its amount, so crediting has one rule and every payment is a sale.

**A `lifetime` flag on the account**, for beta testers, development accounts and every account of a server without a payment provider. Whether payments are on is a fact about the server, so checking it there needs no column, and an account created before a provider was configured can't keep syncing for free. Beta testers get the open beta's free months, and a development backend without a provider lets every account sync.

**Capping a payment.** Every payment buys time in proportion, so a large one is only a long subscription. The paid-until date stops at 31 December 9999, so an absurd amount still gives a date Postgres can store.

**Letting the payer choose the amount of a recurring payment.** A recurring payment charges `MONTHLY_PRICE` for each month of its interval, so each charge pays up to the next one. The intervals run from 3 months to 3 years, without those whose charge would be under the 6.- minimum. The user chose how often to pay, so a price change keeps their interval and changes the charge, until a drop would bring it under the minimum. Then the deposit moves to the shortest interval offered, for good.

**Moving a lengthened interval back after a price rise.** It would need the interval the user first chose stored beside the one charged, for a case the price plan doesn't foresee.

**One recurring deposit per user.** A user may run several, since they can list and cancel each one. A limit would need a unique index and a refusal for something the user can do anyway with a second standing order at their bank.

**Checking with Payrexx before cancelling a deposit whose payment page may have been paid**, because its first payment would carry the token to delete. Cancelling deletes the page, which Payrexx refuses once it was paid. The webhook then deletes the token of a payment that matches no deposit and refunds it, which covers that case without another call. The deposit stays locked while we cancel it, so a payment being credited at that moment finishes first, and its token is deleted with the deposit.

**Deleting a recurring deposit a fixed time after its last payment.** Intervals run from 3 months to 3 years, so one fixed time would either delete a running 3-year deposit or keep a dead 3-month one for years. The deposit stores its interval and the day it was last credited instead, and the cleanup deletes it 90 days after its next charge was due.

**Crediting exactly what arrived, to the millisecond.** A first payment would then set a paid-until date that points at its entry in the books. Rounding up to UTC midnight and adding 0 to 9 random days spreads it over about 10 days of payments. A larger range would hand out more free time without hiding much more.

**Keeping accounting records in the database.** Payrexx's records hold the VAT details of its payments, and the books kept outside the service hold the bank and cash ones, where an unknown country is accepted. A table of our own would only duplicate them, and give a database dump more to match a paid-until date against.

**Storing whether a deposit goes through a payment provider, or by which method.** Crediting needs only the transaction id, whichever way the money arrived, and every deposit nobody pays is deleted by the same rule. The list of a user's deposits still tells provider deposits apart, to offer payment instructions only for the others, because only a Payrexx deposit ever holds a `gatewayId` or a `tokenId`, and only a BTCPay one an `invoiceId`. It can't tell bank from cash, so it offers both for a single deposit, and only bank for a recurring one, since cash can't be sent at an interval.

**Telling a paid recurring deposit from an unpaid one by the columns it already has.** A card deposit holds a token once its first payment is credited, but crediting a bank deposit only moves `updatedOn`, which also holds its creation day. So `credited` stores the fact. Until it is set, the first payment is due on the creation day, which the list shows and the cleanup deletes by, like a single deposit. A timestamp of the first credit would say more than the list needs.

**Storing when a deposit was created, and when it was credited, to the millisecond.** The cleanup only needs the UTC day the deposit was created or a recurring one was last credited, so `updatedOn` holds that day and nothing more. A timestamp would point at the payment's entry in the books more precisely.

**Remembering the transaction a recurring deposit was last credited for**, to recognise a retried webhook. A single deposit is deleted on credit, so its retry would match nothing and be refunded. `payrexx_transactions` records every Payrexx transaction we handled instead, whatever it matched, and holds no link to a user. A concurrent delivery of the same transaction waits on its primary key. The rows go after 30 days, and we ignore a transaction made longer ago and log it for an admin, since its row may be gone. The renewal scheduler settles through the same table, so a charge it credited is not credited again by its webhook.

**Refunding a payment that matches no deposit before deleting its token.** If only the refund went through, the retried delivery would find nothing left to refund, and nothing would lead it back to the token, which would stay chargeable. We delete the token first. Payrexx makes a refund a transaction of its own and leaves the payment `confirmed`, so we refund what the payment says is left of it, and a retry after either call refunds nothing twice.

**Waiting for Payrexx to say that a payment page expired.** It sends nothing when a page expires unpaid, or when the payer leaves it without trying to pay. A payer who cancels on the page is sent back to the app, which cancels the deposit as the user could from the list. A payer who closes the page never comes back, so a page takes a payment for 24 hours, and the cleanup deletes a deposit still holding a page created on a day that ended more than 24 hours ago. A payment that fails for good on the page, such as a declined card, does come through the webhook, which deletes the deposit and the page at once.

**Handling every payment the Payrexx instance tells us about.** An instance sends each payment to every webhook it has, and we refund a payment that matches no deposit, so two environments on one instance would refund each other's payments. Production ignores a payment made in test mode, which a test card would otherwise get credited, and every other environment ignores a real one. Each environment still needs an instance of its own, since a payment provider is in test mode for the whole instance.

**Keeping the deposits that hold a PostFinance token.** `token_id` and `charge_transaction_id` now hold Payrexx ids, and a renewal would charge whichever Payrexx token has the same number. The migration that moves to Payrexx deletes these deposits. Production held none.

**Checking the account in a separate endpoint guard.** The sync engine already checks the session before every batch and every push, so `checkCaller` and `checkWriter` check it in the same query, and a session that ends cuts off an open stream. Reading needs `checkCaller`, which runs before every push and in `GET /api/wallets` and also requires `accountReadable`. Writing needs `checkWriter`, which also requires `accountActive`. So an account whose grace period ended neither uploads nor downloads until it pays again, or support opens a read window.

**Letting an account that stopped paying keep reading.** Anyone could pay once, upload a file of up to the storage limit, and serve it from our server for good to whoever holds the wallet's key, such as malware. So after the grace period an account is suspended, and its data is kept for `ACCOUNT_RETENTION`, a year after its paid time ends, so its owner can come back.

**Handing an expired user an encrypted archive of their wallets**, which they would import into the app with their password. It needs an export endpoint, an archive format and an importer for it, for what the existing sync already does: support opens a read window of `READ_WINDOW` on the account, during which the user's devices download as usual, and the user exports from the app. The window opens downloads only, so it buys no uploading and no sharing.

**Limiting how often an account gets a read window.** A person at support grants each one, so someone asking again and again is noticed there, and a limit would also refuse a legitimate second request.

**Proving account ownership with a signature over a challenge.** A logged-in session already proves the account, so the user enters the code support gave them in Settings, which `POST /api/users/current/proofs` stores beside their user id. Support reads the account back with the code, which deletes the proof, so Wallet never keeps the link between a ticket and an account. A user who can't log in any more can't prove anything either way, since the signing key comes from the password. The code is about 98 bits of randomness, so it can't be guessed, and claiming a code another account claimed first is refused. **Rate limiting the codes** is pointless for the same reason.

**Keeping a refunded account syncing until its paid time would have ended.** Refunding the remaining paid time ends it at once: `paidUntil` moves to the end of the grace period, so the account is suspended, any read window goes, and its recurring deposits are cancelled. The retention year then counts from that date, never later than it did before.

**Keeping an account that never paid for a year**, like an expired one. It stores nothing, since uploading needs paid time, and its devices keep the wallets when it goes, so 30 days is enough. `created_at` is cleared at the first payment, since nothing else needs the signup date.

**Keeping the wallet ids when switching to offline**, and only dropping the grants. Two devices of the account would then hold the same ids without the same key, and the second to join a new account would have its claims refused, as would the claim of a wallet someone else shared, which the server still holds. Copying under new ids costs a duplicate when both join one account, which the user can delete.

**Taking any 404 on the existence check as a deleted account.** A proxy in front of a server that is down can answer 404, and switching to offline can't be undone, so only the `userNotFound` detail our server sends counts.

**Letting a rotation hold an unpaid account syncing until it finishes.** A modified client could hold a rotation lock forever and keep uploading for free. Instead, the grace period only lets a rotation finish: the session holding the lock may take it again while `accountActive`, and a new lock or a takeover needs `paidUp`, which excludes the grace period. A rotation interrupted after the grace period stays stored on its device and resumes once the account pays again. Changing who a wallet is shared with and changing the password start a rotation, so both need `paidUp` too. `wallet_grants_issued` refuses a grant issued to someone else unless the issuer is `paidUp`, except a rewrap at the same access level by the session holding the wallet's lock, which is the rotation finishing. Dropping a grant is always allowed, since leaving a wallet and the rotation itself need it. **A separate deadline for an unpaid rotation**, such as 48 hours from its start, was rejected as a second grace period on top of the first.

**Reporting a rotation lock conflict as `failed_precondition`.** The client reads `failed_precondition` as an account that may not upload, or may not start a rotation, so a lock held by another session is `aborted`.

**Deleting an account without its password.** The session is enough, as for everything else the account does. The settings page asks the user to type their username before it deletes anything, so a misclick can't. `DELETE /api/users/current` works whatever the account paid, deletes every wallet the account issued a grant on, for everyone who held it, then the account. Other holders learn it when their stream next reaches the server, and keep their local copy, which they can fork. **Keeping the shared wallets for the other holders** was rejected: the owner is the only one who can rotate a wallet, so it would stay unrotatable forever.

**Letting a Payrexx failure stop an account deletion.** The user may be deleting the account because their password leaked, so nothing outside our control can block it. The token ids are copied into `payrexx_token_deletions` in the deletion's transaction, deleted at Payrexx right after it, and retried by the renewal timer while Payrexx fails. The client tells the user when the first try failed, so they can contact us to make sure they are never charged again.

**Taking crypto through Payrexx.** Anonymity is the reason to offer crypto at all, and a payment provider sees every payment it handles. Crypto goes through BTCPay Server, which we host ourselves.

**Lightning payments.** Boltz suspended its swaps on 2026-08-03 and its domain no longer resolves, which also broke Aqua and SamRock. BTCPay takes on-chain Bitcoin only. If users ask for Lightning, `btcpay-switch ln phoenixd` adds it.

**Keeping the Bitcoin in anything more than a desktop wallet.** It is only held until the next monthly cash-out, so Sparrow on a desktop is enough.

**Crediting a Bitcoin payment as soon as BTCPay sees it.** A payment counts only once it confirms, and an expired invoice still takes a late or second payment while BTCPay watches it, about a day after it expires. So we credit an invoice once it is settled with no payment still confirming, or once BTCPay stops watching it. We then credit whatever confirmed, net of the network fee BTCPay added, at the invoice's rate, and delete the deposit of an invoice nobody paid. The webhook reads the invoice back rather than trusting its event, and the renewal timer settles every open invoice too, in case a webhook never came. Both go through `btcpay_invoices`, which records each handled invoice with the amount it held, so a later event credits nothing twice and a larger amount is logged for an admin. Its rows go 30 days after BTCPay stopped watching the invoice, since BTCPay sends nothing about an invoice it no longer watches.

**Refunding Bitcoin.** A refund needs an address from the payer, which we would have to ask for. A payment we can't credit, such as one to a cancelled deposit, is logged for an admin to settle by hand.

**Naming the deposit in the invoice**, as an `orderId` or in its metadata. BTCPay keeps its invoices, so it would keep the link between a payment and an account. The deposit stores the invoice id instead, and goes with it.

**Letting a cancelled deposit's checkout page keep taking payments.** Cancelling marks the invoice invalid first, and keeps the deposit if BTCPay can't be reached. A deposit whose invoice already received a payment can't be cancelled, since that payment would then match nothing.

### Store subscriptions

**A random account token stored per account, or one per purchase.** Either would put a value in the database for every account that ever opened the paywall, and a table to keep. The token is an HMAC of the user id instead, so it exists for nobody and only the server can link a store purchase to an account.

**Checking the token on every claim.** A purchase made without one, such as through an offer code, could then never be claimed. The token decides only the first claim; after that the stored row's account does, so a subscription can't move between accounts.

**Deleting a subscription with its account.** The store keeps reporting the token of the account that bought the subscription, so a user who deleted that account and signed up again could never use the time they still pay for. The row stays without an account instead, and the next account claiming the subscription gets it. **Accepting any token that no existing account has** would also free a purchase whose claim never reached the server, but the token is derived, so finding its account means computing the token of every account, about 300 ms on the server's one JavaScript thread at 30 000 accounts.

**Verifying the notifications' signatures, Apple's JWS chain or Google's Pub/Sub OIDC token.** Both endpoints only read a subscription id and ask the store about a subscription we already hold, so a forged notification can only make us refresh a row with the store's own answer.

**Apple's App Store Server Library and Google's API client.** We need one read endpoint from each store and Google's acknowledge and cancel, which a signed JWT and `fetch` cover in a few dozen lines without two large dependencies.

**RevenueCat or another purchase backend.** It would learn every purchase and its account, which our privacy policy would have to name, for verification we can do ourselves.

**Keeping an ended store subscription forever.** Its exact expiry ties the account to a store purchase. The cleanup moves it into `paidUntil`, rounded down and up to 6 days earlier, never later, so an ended account isn't reactivated.

**Cancelling an App Store subscription when the account is deleted.** Apple gives developers no way to, so the delete dialog tells the user to cancel it in their settings.

**A grace period on store time.** Its notice would link to the paywall, which locks the app rather than offering a payment, and the stores already give their own grace while they retry a payment. Store time keeps syncing one day after its end, so a renewal that reaches the server late doesn't lock a paying user out.

**A server-granted trial at signup.** Each store's free trial already gives the first 3 days, once per store account, and lets the store charge at its end. A trial of our own would give a new one to every new account.

**Unlimited offline use in the store apps.** The store apps are a subscription product, so offline use lasts 3 days, counted on the device, and the paywall replaces it after that. The OSS APK and the web keep it for good. Counting the 3 days on the server would need an account, and a reinstall restarting them costs us nothing. Apple may refuse an app that asks for an account before it can be tried at all (guideline 5.1.1), which is why the 3 days exist.

**Warning a Play user who already has web time before they subscribe.** Store time and web time count side by side, and the Play app can't point to the website's payment methods anyway.

### Content-Security-Policy

**Allowing Nuxt's inline scripts with nonces or hashes.** WEBCAT signs the policy and refuses a page whose header differs from it, so the header can't change per response, which rules out nonces. Hashes would change with every build, because the scripts carry the build's runtime config, and Encore reads a static endpoint's headers from the source as literals. So the build moves each inline script into a file under `/_nuxt/`, which `script-src 'self'` allows, and the policy stays the same across builds.

**Keeping Nuxt's entry import map.** An import map can't load from a file, so it would need `'unsafe-inline'` or a hash. Nuxt uses it so a change to the entry chunk doesn't change the name of every chunk that imports it, which only saves a browser downloading those chunks again after a deploy.

**Gotcha.** The policy applies to the files Encore serves. `pnpm dev` sends no policy, so a violation only shows on a generated build served by the backend.

### Offline

**Letting the user choose which wallets a device keeps available offline.** Testers read the cloud icon of the button as being about the server, and did not understand what it did. Changing the icon, offering the choice only for wallets shared with the user, or keeping every wallet and moving an opt-out into the menu were all considered. A trusted device keeps every wallet instead and an untrusted one none, which is what the mobile apps already did, so there is nothing left to explain.

**`@vite-pwa/nuxt` and Workbox instead of a hand-written service worker.** Its 2.x release needs a newer `@nuxt/kit` than the Nuxt we run, and 1.x predates Vite 8. Its precache step would also have to run after `externalScripts` rewrites the pages, or the precached pages would not be the ones the server sends. The worker needs nothing Workbox adds beyond precaching and a navigation fallback.

**Reloading every tab into a new version as soon as it is downloaded.** It throws away whatever the user was typing. Waiting for every tab to close is the browser's default, but an installed app left open would never update, so a toast offers the reload instead.

**A compact binary wire format**, such as Protocol Buffers or one of our own. On a page of 500 records, JSON is 300 KB, JSON deflated inside the message 169 KB, and a compact format deflated 151 KB. The 10 % left isn't worth a second encoding on both sides and a schema to keep in step with the registry. `permessage-deflate` would give 126 KB, but Encore's WebSocket library can't negotiate it.

### Local database

**PGlite's `incrementalQuery` for the interface's live queries.** Each build costs about 60 messages to the worker: a recursive catalog query, a read of `information_schema.columns`, two state tables and two prepared diffs, then a `LISTEN` per table. A query with no listener can't be paused, only dropped, so caching them would refresh every unused one on each write. Going from a wallet to the home page took about 1 s on a Pixel 6a, most of it building the home page's four queries behind the teardown of the wallet's. **Keeping pages alive with `<KeepAlive>`** keeps their whole component trees and effects running, and doesn't share a query between pages.

**Bundling a new database on the web.** The 4.5 MB tarball the apps load saves about 1.3 s and 370 MB of memory on a first boot, but on a slow connection downloading it costs more than running `initdb`. The apps bundle it, so it costs them nothing.

**PGlite's OPFS storage in the apps.** It writes only what changed and keeps nothing in memory, where IndexedDB keeps the whole database there. On a Pixel 6a with 100,000 records, it opened no faster than IndexedDB, about 2 s either way, spent a tenth of the time flushing, and the WebView used about 550 MB instead of 700 MB. PGlite marks it experimental, and it broke once: a start inside a WebView short of memory created only part of its pool of file handles, and every later start failed with "No more file handles available in the pool" until its folder was deleted. Making IndexedDB's flushes cheaper closed most of the gap. A native plugin storing the files in the app's folder adds nothing over OPFS, which already does, and PGlite's synchronous file calls can't go through Capacitor's asynchronous bridge.

**Removing a legacy set of migrations once old installs have updated**, with a screen offering to export and reset on a device that still holds it. We can't know when the last one updated, and importing the export back duplicates every wallet the account still holds, since the importer gives each row a new id. A set costs about 20 kB, downloaded only by a device that still records it.

**A raw dump of every table as the backup before a reset.** It reads any schema, but the app can't import it, and a user would have to hand all their data to support for it to be of any use. The backup is the app's own export, read from the columns the database holds.

**Try again after a failed migration.** It runs in one transaction, so the second attempt fails the same way on the same device.

### API keys and the SDK

**An SDK with a schema and functions of its own**, wrapping the app's, so the app could change without breaking programs. It would double every table and every write path, for few programs. The SDK exports the app's schema and write functions as they are, and every change to them is listed as a breaking change of the SDK.

**A write-only mode** whose cursors start at the current time, so a connector downloads nothing old. The local triggers find a row's wallet through its parent, such as a record's account, so a record can't even be queued without its account stored. A connector keeps its replica in a PGlite database of its own instead, and each run downloads only what changed.

**Several wallets open in one process.** The domain keys live in a module-wide keyring that the codec reads, which the app needs only once. Making it per instance would thread it through every seal and open for a case a second process covers.

**Compacting the local migrations by copying the data into a new database**, the way a PGlite upgrade does. Every device would export and import all its rows on the boot after the update, and a `pgDump` leaves its session read-only, so the database couldn't be migrated after it. Recording the new migrations an old database already matches as applied costs one transaction.

### Hosting

**Cloudflare's proxy, or a host outside Switzerland such as Hetzner.** Hosting stays in Switzerland. Cloudflare's proxy would also see every user's IP address.

**A server of its own for BTCPay.** The Bitcoin node uses the same memory however few payments come in, so a server of its own would sit idle. The cost is that the node can slow the wallet's database, as the known gap below describes.

**A load balancer and a second server, to upgrade without downtime.** A server upgrade uses Infomaniak's in-place resize and costs about 20 minutes of downtime, which we announce. The app works offline, so users mostly don't notice. Deploys cost no downtime anyway, since Coolify's rolling update switches traffic only once the new container is healthy.

**A bucket or a storage device per kind of backup.** Swiss Backup doesn't let us create buckets, and each extra device costs on top of the storage. Separate devices would add no safety either, since root on the server can read every device's credentials. Each kind of backup gets its own prefix in the one bucket instead.

---

### Release signatures

**Sigsum instead of GitHub's attestations.** They prove different things. A Sigsum signature shows that a maintainer approved a file, an attestation shows which commit and workflow built it. WEBCAT will use Sigsum and the attestations stay.

**cosign, a checksum file or an SBOM next to each release.** The attestation already covers the file's hash and origin, and nobody has asked for a list of dependencies.

### Observability

**Encore's own logs, or any log line per request.** Encore writes a line per request with the id of the account that made it, so the servers run with `ENCORE_LOG=off` and `ENCORE_NOLOG`, and `backend/lib/log.ts` writes only errors and a few events, with every id scrubbed. The cost is that one user's failed request can't be looked up afterwards: it has to be reproduced, or found through the failure counts.

**Failures per hour.** In a quiet hour, one failure of a rarely used endpoint could point at the one account that used it then, so failures are counted per day, and only the totals of every request are per hour.

**A metrics stack such as Prometheus and Loki.** The totals are a few rows an hour in the database the app already has, which Grafana reads directly. Another stack would be another thing to run, back up and keep out of the users' data.

**Storing who did what, to find abusive accounts.** The live view needs an account and its request counts, which is exactly what the totals must never hold, so it lives in the server's memory for 15 minutes and is gone at the next deploy.

**Scrubbing ids out of the debug report.** The report a beta user downloads for support holds their user id and the ids of their wallets and rows, which ties the support ticket to the account, against what proof codes avoid. Without the ids, support can't compare the device with the server's rows, which is how most sync bugs are found. The modal says the report identifies the account, and the user decides whether to send it. **Keeping error messages whole** was rejected: Postgres quotes values in some messages, and live queries inline their params into the SQL, so every quoted text is replaced, and some table and column names are lost with it.

**Recording the debug log outside the open beta.** It costs a write to `localStorage` per second of activity at most, but nobody would read it. It can be turned on for everyone if the beta shows it is worth it.

---

### Importing rows

**Keeping import templates with the wallet.** Everyone the wallet is shared with would see how the owner reads their bank statements, and a template would only help in one wallet. They live in the user's domain instead, sealed under the user key, which costs re-sealing them on a password change.

**Remembering a decision by the id it picked.** Ids differ between wallets, so a template would only map in the wallet it was saved in. It keeps the name instead, and a name the wallet no longer has asks the user again.

**Finding a statement's rows by the bank's transaction id**, such as OFX's `FITID` or CAMT's `AcctSvcrRef`. Banks reuse one reference for a mandate or for a day's entries, and give the same payment another one in another format, so urbudget and Actual both had to add the date and the amount to it. A statement's rows take the ids a spreadsheet's do, from their content. Reading a format differently in a later release changes that content, so its rows then show as possible duplicates, unticked, rather than as imported.

**Finding rows already imported by id alone.** It misses a record the user entered by hand before importing the statement. Matching by content as well catches the same day, and a looser match on the amount a few days away flags a possible duplicate, which the user unchecks or keeps. False positives are accepted, since a flagged row is only left unchecked. **Deriving a row's id from its content alone** gives two identical rows of one file the same id, so the second would never import; a counter in the derivation tells them apart.

**Leaving pending payments out of an import.** A card payment the bank only reserved would then be missing from the wallet for days. It becomes a one-time planned payment instead, which waits for validation, and the booked payment pays it when a later file brings it. A hold released without booking, or booked under another payee, stays due until the user dismisses it.

**Replacing a pending payment's amount with the booked one on its own.** A hotel or fuel hold often books at another amount, and the user may have validated the pending one with an amount of their own. The booked row comes unchecked and shows the amount it changes, so the user picks the one to keep. **Marking the planned payments made from pending payments**, so only those match a booked row at any amount, would take a new column. A one-time planned payment the user made matches the same way, and the unchecked row asks them anyway.

**Deriving a row's id from its UTC time.** The same file then gave other ids on a device in another timezone, so its rows showed as possible duplicates. The id takes the date and time as the file writes them. Records imported under the UTC id keep it forever, so the import looks up both ids. Looking up only the new one would bring back as new the rows the user deleted.

**Categorising with a language model or a classifier.** Neither runs offline in the browser at a reasonable size, and neither is predictable. A pre-trained multilingual embedding model, the smallest that would do at about 50 MB, would more than double the app's download, and it does not know that Landi or Jumbo sell garden tools: most of what a bank statement names is a merchant, not a word with a meaning. A classifier trained for us would learn merchants only from examples we write, which are the keyword list itself. The wallet's own history answers best for a payee the user already categorised, and keywords cover the common merchants and words of the supported languages, where a wrong result is fixed by editing one line.

**Reading only the keywords of English and the user's language.** Matching every language costs nothing measurable next to reading the file, and a bank's export is often in another language than the app.

### Apple Pay payments

**Queuing in `UserDefaults`**, through `@capacitor/preferences`. iOS backs it up to iCloud whatever the user chose for the app's data, so merchants, amounts and account names would reach backups the user turned off, and a restored phone would import an old queue. A folder in `Library` carries the same backup flag as the WebView's data.

**One action with a "Review" switch.** Whether an intent opens the app is static before iOS 26, so it takes two actions.

**Converting a payment in another currency with the wallet's rate.** The wallet may hold no rate for that currency, and the bank's rate differs anyway. The payment keeps its number in the account's currency instead.

**Sending a payment in another currency through the import.** The import can't convert it either, so it would only ask the user to accept the same number.

**Sending payments without an account through the import**, as a CSV in the flow of a shared file. One file goes into one wallet, so payments meant for two wallets ask the user to create the accounts of the other, and the rows the user unchecks come back later without the user being told.

**Returning to the previous app after the review.** iOS offers no public way to, and the user is usually at a checkout with the phone locked, so there is rarely an app to return to.

### Currencies

**Finding recurring payments only with exact amounts and dates, every occurrence paid.** Real files found nothing: subscriptions in a foreign currency change amount every month, a bill paid by hand comes up to two weeks off its date, and a payment gets missed. So amounts may be 10% off, payments half an interval off, and a third of the occurrences missed. A shop visited often then fits a schedule by chance, which the share of the payee's payments and the higher count for weekly schedules keep out. The next import pays an occurrence with such a payment only from the same payee, since a payment of the same amount from another payee a week off is more likely something else. **A planned payment found in the rows that validates itself** would write records for a payment the user may have cancelled since the file was exported; the user confirms each next payment instead.

**A table of exchange rates per wallet.** A rate could be missing for a currency an account holds, after an import or a concurrent edit, and every total would then need a rule for an amount it cannot convert. A rate on the account exists whenever the account does, and needs no page of its own to manage it.

**Rates relative to the main currency.** Changing the main currency would rewrite every account's rate, from a modal on the home page where the wallet's accounts may not be on the device. The rates are relative to an unnamed unit instead, and `wallets.rate` places the main currency in it, so the change writes one row.

**Storing amounts at their currency's decimals.** A column holding only as many decimals as the account's currency would have to rewrite every record when the user corrects that currency, such as an account created in CHF that holds bitcoin, and would round away the decimals an imported file carries. Amounts are stored with 18 decimals instead, and the decimals only decide what is shown. Typed and computed amounts are still rounded to the currency's decimals, so what the user sees is what is stored, unless they lower the decimals afterwards.

**A fixed list of currencies.** Users track cryptocurrencies, stablecoins and points that no standard names, so a currency is any short text. Only the codes the browser knows are formatted by it.

**Historical rates.** Converting each record at the rate of its day would need a rate per date, which the user would have to enter by hand. Totals convert at today's rate, and a transfer between currencies keeps the exact amounts the user entered on both sides.

### Transfers between wallets

**Keeping the two sides of a transfer between wallets in step.** A device holding both wallets would then apply an edit made on one side to the other, so anyone who can write to a shared wallet could change or delete records in the personal wallet of someone they shared it with, through that person's own device. Each side changes only when someone who can write to its wallet edits it, and the form offers to match the other side to whoever holds both.

**Storing the link in plaintext columns, beside `transfer_id`.** The server has no use for them: the two records sit in different wallets, so the link can't be a foreign key or cascade. It would only hold an exact, permanent link between two wallets, in every backup and database dump.

**Storing the account of the other side.** It goes stale once someone moves the other record to another account. A device holding the other side reads its account from it, and one that doesn't only says another wallet.

**Merging the payees of a wallet on a page of their own.** Payees are plain text on each record, and a page listing them would ask the user to clean up by hand what a comparison ignoring store numbers finds on its own. A name that also holds a town, such as `COOP 2204 LAUSANNE`, stays a payee of its own, since a word can't be told from a part of the name.

### Records

**A record holding several categories.** Every total, budget and statistic would have to read a list of amounts instead of one category per record, and the record form would need a row per category. A receipt is entered as one record per category, and an imported payment gives part of its amount to a new record.

**Linking a moved part to the record it came from.** The link would only serve to show the original payment again or give the amount back when the part is deleted, and each edit of either record would have to keep the other one right. The parts are independent records, so deleting one doesn't give its amount back.

**Storing a moved part before the form is saved.** The form may hold other changes the user hasn't decided on, so we can't save it for them, and storing the new record alone would count its amount twice if they closed the form.

### Debts

**A debt amount on the record itself.** A column saying how much of a record someone owes would make every balance a sum with exceptions: the account counts the whole record, the category only my part, the debt only the share. A share is a record of its own instead, so each balance stays a plain sum, and a record split with several people needs no list in a column.

**Asking whether the account already counts a new debt.** The debt's first record would then need an adjustment cancelling it, and the question is hard to answer. The case it serves is a payment someone else made part of or owes part of, which a share models directly: splitting an existing record moves part of it onto the debt without changing the account's balance.

**Deleting the split planned payments of a settled debt.** A debt reaching zero offers to delete only its planned repayments. A planned payment split with the debt, such as a shared rent, adds to the debt again next month, so a settled balance says nothing about it. Forgiving the debt is the user saying it is over, so that takes the shares off too.

### Budgets

**A budget row per amount, each chained to the one before.** Changing a budget's amount would end one row and start the next, so a budget's history would be a chain the client has to walk, and two devices changing the amount offline would fork it. `budget_amounts` keeps one budget with one row per amount instead, under an identifier derived from the period it starts with, so the same change on two devices writes one row.

**Rollover as a switch on the budget, with every amount a reset.** A special amount meaning "roll over" would arrive at older clients as a row missing its `value`, which they refuse, and every period without its own amount already inherits one, so a period without an amount row rolls over and one with an amount row starts again from it. Raising an amount, such as for inflation, therefore drops what the budget carried until then. The switch is off by default, so existing budgets keep their figures.

**Carrying over 2 years, counted from each period.** A carry stored on the budget would go stale whenever a past record changes, and two devices would write different values. Counting back 2 years from now would change a past period's figure every day, so the window starts 2 years before the period it carries into, and a figure only changes when a record of that window does.

**Projecting what rolls over.** A carry is money the user may spend, so the projections expect it. Spending it in the current period alone would show a spike after a few cheap months, so it spreads over the periods of the window until the next amount, and a deficit shrinks them instead of projecting income from an expense budget.

**Rescaling the averaged amount when the period changes.** The button beside the amount fills it once from the last 12 months. Rescaling it on every change of the period would overwrite what the user typed after it, so the amount only changes again on the next click.

## Known gaps and accepted costs

Things the design does not defend against, or pays for, on purpose. None of these is a bug.

**A rolling budget's carry follows today's rates and past records.** Records convert to the main currency at the account's current rate, so changing a rate, or editing a record of the last 2 years, changes what carries into today's period.

**An older client resets rollover.** A release without the `rollover` column seals a budget without it when it edits the budget, even only its name, so every device then reads it as off.

**Importing a planned payment's bank row can undo a moved part.** A row paying a planned payment replaces the record the planned payment wrote on its date, amount included. If the user moved part of that record before importing the row, the record gets its full amount back and the part counts twice. A record imported from the bank first is recognised by its id and doesn't have this problem.

**Two payees that differ only by a number count as one.** A number that belongs to the name, such as in `Cafe 1900`, can't be told from a store number, so `Cafe 1900` and `Cafe` share their categories. For the same reason, a booked payment at one store can match a pending payment at another store of the same payee up to ten days away. Its row then comes unchecked and shows the pending amount, so the user decides.

**Budgets that cross can overestimate a projection.** A budget on a category and one on a label some of its records carry each expect their full amount. A record both count goes to the first one in `compare`'s order only, so the other still expects its whole amount. Working out how much of each amount the other already covers would need the user to say how they overlap, which they never set.

**32-bit renderers are not supported.** On a Galaxy Note 8 with Android 9, the WebView's and Chrome's renderers run 32-bit, and a first boot of PGlite takes them from 1.5 GB of address space to about 3.3 GB, then the renderer aborts: two 128 MB WebAssembly memories during `initdb`, a copy of the heap, and an unexplained burst of about 330 MB, probably V8 compiling. A lower memory maximum didn't help, and with the bundled tarball the database opened but the renderer still died during the first flush. We detect such a renderer by `new ArrayBuffer(0, { maxByteLength: 2 ** 31 })` throwing, since Android leaves the user agent's bitness empty. We don't warn before a first boot: Chrome and the WebView run 32-bit on most phones with less than about 8 GB of RAM, and many of them cope, such as a Galaxy A20e, so a warning would mostly reach phones that work. A failing phone crashes once instead, and a reload or a kill during a boot leaves it marked unfinished, so the next start can't tell it from a crash. The modal therefore names both causes and offers Try again first, which recovers from an interrupted boot, and Firefox Mobile only if it keeps failing. A crash after a boot's first flush shows no modal, so the Android app recreates itself until its third crash within two minutes, then closes.

**A user's storage count is approximate.** Rows are measured before Postgres compresses them, so compressible data counts for more than it takes until cleanup measures the wallet again. A grant counts for the stream that wrote it, which may be the grantee's rather than the wallet owner's. None of these moves the count by more than a few megabytes, which is all the limit needs.

**On VPS Lite, the Bitcoin node can slow the wallet's database for an hour at a time.** Two 4-hour benchmarks in November 2026 ran a wallet load of 20 commits and 20 reads a second next to the node. That is about twice the busiest-hour bursts we expect at 5,000 accounts. In quiet periods, commits took 2 ms at p50 and 6 ms at p99, but on 3 to 10 % of seconds a commit took over 100 ms, and some took several seconds. The host's own noise explains part of that, since VPS Lite guarantees no resources. The rest is the node: its 14 GB chainstate doesn't fit in the page cache, so a block spending uncached coins makes it read 20 to 44 GB. One such run of blocks saturated the disk for 40 minutes, with blocks taking up to 12 minutes and commits up to 7 s. We accept this, cap the node's reads and raise its `dbcache` as `self-hosting.md` describes, and move to VPS Cloud, with 12 GB and guaranteed resources, at 20 active users. Those settings and the kernel's readahead, reclaim and TRIM settings were chosen to suit both machines, since production can't be stress-tested.

**The server statistics undercount a little.** A container counts in memory and writes every minute, so a deploy loses up to a minute of counts. During the hour of a deploy, the old and the new container count their own active sessions and accounts, and only the larger count is kept. A request Encore refuses before any service runs isn't counted at all, such as a body that doesn't decode, and one refused for its token only counts as a failure of the token, without its endpoint, since Encore doesn't tell the auth handler which endpoint was called. A sync stream counts as one request, in the minute it closes.

**Accounts of one currency can end up with different rates, decimals or names.** Saving an account sets its rate and decimals on every account of the same currency this device holds, and renaming a custom currency renames those same accounts, so two devices doing so concurrently, or one that has not yet received an account, leave them apart under last-write-wins. The next save of any of them sets the rate and decimals equal again. A renamed currency stays split until the user renames the old name too.

**A planned payment that validates itself can be written twice over a conflicting edit.** Auto-validation waits for the device's first sync to complete, so a device that has just started does not write over what another device validated while it was away. What it does not cover is two devices online at once: one writes the occurrence's record, the other has not been delivered it yet and writes its own, and last-write-wins settles them. Both wrote the same values from the same planned payment, so the row they agree on is the right one — the cost is that an edit made to the first record in the seconds before the second arrives can be lost, as an ordinary concurrent edit.

**A forgotten password is unrecoverable.**

**An interrupted rotation stays locked until its owner pays.** After the grace period, a rotation that stopped halfway can't upload, so the wallet stays refused to every other session until the owner pays again, or deletes the account.

**A batch full of refused rows costs a few hundred savepoints.** `storeOrSplit` halves the rows on each refusal, so each refused row costs about two tries per halving, and a broken client sending 200 bad rows pays a few hundred. Rows the domain type's `refuse` refuses, such as rows sealed for a lost rotation, are returned as a list and never split. The cheap fix is for `readRows` to check the UUID shape, so Postgres never raises `22P02`, and for `protect` to return the rows it refuses the same way, so halving only runs for database errors.

**An edit dated after a version from a clock ahead can lose to it once dated again.** A local edit is dated a millisecond after the version it replaces, so editing a row another device stamped ahead of our clock gives a row dated ahead of our clock too. If the server refuses the edit as `out_of_range`, which it does only within about a millisecond of accepting the version it replaces, the engine dates the edit again with our clock, before that version. The server keeps its version under last-write-wins and the device keeps the edit, until either changes again.

**Taking over a rotation loses what only the lost device held.** Another device of the owner starts the rotation over from its own copy, so edits the lost device made and rows only its key opens are gone. A wallet no other device of the owner stores stays locked; anyone else who holds it can fork it.

**An observer with database access** can count a user's accounts and records, see their distribution across accounts and categories, and watch it change over time. No content, no amounts, no dates.

**Read/write access levels are not a security boundary.** The whitepaper documents them as a product feature with that note. A read-only user is by definition someone handed the ability to read.

**Revocation is O(wallet size)** on the owner's device, under a lock that blocks other clients' writes. See the open question below.

**Rollback of genuinely authored data is undetectable to a fresh device.** A replayed known-users entry holds a key the peer really published and signed, so the user remembering the entry's version number is the only defence. A trusted session that has seen the newer entry never uses an older one; a new device, one that logged out, or an untrusted session has no such history. No design closes this without state the server can't roll back.

**A grant's issue-date floor can be held a few minutes ahead.** Someone holding a granter's old password, with the server's help, can sign a grant dated ahead of the clock, and every genuine grant issued before that date is refused as older. Both sides refuse a grant dated further ahead than `MAX_CLOCK_SKEW`, so the wallet is unreadable for a few minutes rather than for good. The server can also keep a device on an older grant by withholding the newest.

**A device that wrote to a wallet while its access was revoked uploads those writes once the access comes back**, and last-write-wins settles them against the server's version like any write made offline. Nothing on the device says the access was ever lost, since a revocation and a regrant are two writes to one grant row and a stream carries current state, not history. In practice the wallet reads `revoked` and the interface refuses to modify it, so there is nothing queued unless the user worked offline.

**The rotation flag is outside the seal and outside any signature**, so the server can claim a rotation that isn't running or hide one that is. It drives what the interface offers and nothing else — never a key, never a deletion, never a cursor — so a forged value denies writes the server could already deny, visibly.

**The server can mark a wallet read-only** by serving a grant dated after the current one with a broken signature, and can clear the mark by serving the older grant again. Both are denials it could already achieve by withholding the wallet's streams.

**A write made in the last moment before the tab is killed outright is still lost.** The scheduler shrinks the window to one flush, and the `beforeunload` dialog covers a close or a navigation the user asks for, but Chrome refuses that dialog to a page the user has never interacted with since it loaded, and a crash, an out-of-memory kill or the back/forward cache freezing the page gives nothing any warning at all. What is at risk is whatever was written in the last flush's worth of time, and only on the tab holding the database.

**The warning arms a moment after the write it warns about.** The worker knows the database is unflushed as soon as it schedules, but the tab learns it one `postMessage` later and attaches its unload guard on the tick after that. A close landing inside those few milliseconds gets no dialog. Nothing closes that: the state lives where the database does, and the tab can only be told. It is far shorter than the window above, and shorter than a person can act in.

**A round of flushes that gave up is only retried by the next write or the next drain.** There is no timer behind it, so a user who stops touching the app after the failure sits with the warning until they write again, hide the tab, or try to leave — each of which starts another round. A transient cause that has since cleared is therefore not noticed on its own. The toast that tells them their data isn't safe is where the remedies belong, and it is the reason failures are counted rather than only reported.

**A tab that is frozen while it is not the leader leaves the live queries its page uses behind in the leader's database.** It drops its unused ones when hidden, but dropping the rest needs a round trip that `pagehide` has no time for, and PGlite's own cleanup for a departing tab rolls its transaction back and releases its locks without touching them. What leaks is the views and temporary tables of one page per freeze, in a database that goes away with the leader itself.

**The scroll position is not written to the history entry when the page is unloaded.** `vue-router` saves it on every navigation the app makes, which is what back and forward restore, and a page restored from the back/forward cache keeps its scroll natively. What is lost is the position of the entry the user was on when they reloaded or closed the tab. It goes with declining the listener that saved it, above.

**Two devices merging categories in a chain lose track of where the records went.** One device merges a category into B while another, offline, merges B into C. The records the first device moved to B are never carried on to C, and B is deleted, so they name a category every query leaves out and show as an unknown one. There is nothing to follow: a deleted category records no destination, and adding one is a column. The records are still there, in a category the user can see is wrong and can set again by hand.

**A row that never opens stays in `sync_undecoded` for good** and is retried on every key change. It goes with its wallet, and on logout.

**On a device that holds nothing for a wallet yet, the first grant that verifies wins**, and the first copy of a row to arrive wins. A server installing a peer's key for someone else's wallet id makes every real row fail to open and the wallet appear empty — visible, which a covert adversary avoids.

**The local database doesn't guarantees integrity**, since the client schema has no constraints beyond primary keys. Nothing cascades on a local physical deletion, so forgetting a wallet deletes its tables' rows itself, and queries tolerate a row whose parent isn't stored. Uniqueness is the application's to keep.

**A client with write access can point a transfer link or parent category at a row that doesn't exist, or at one in another wallet.** Nothing is revealed: streams are scoped to their domain, so the row a link names is never delivered to anyone who couldn't already read it, and the write succeeds whether or not the target exists, so it can't probe for identifiers. Clients treat a link whose target they don't hold as absent.

**A device whose clock runs ahead stalls its uploads** until real time catches up with its stamps.

**Renaming a brand-new wallet between its upload and its claim is refused**, and the rename is dropped.

**A user holding a grant on someone else's wallet can't rewrite it** after changing their password, since its signature covers their old `PK_S` and only the owner can sign again. Those wallets stay unreadable until each owner verifies the new key and shares again.

**Once a deleted wallet is hard deleted**, a device offline all that time still holds the grant and the wallet locally. The server refuses its streams with `not_found`, and the client drops the grant as if the server had delivered it dropped. This tells a prober whether a wallet id exists, which says nothing.

**A wallet whose client stopped between uploading it and claiming it, then stayed offline for 90 days, stops syncing.** The cleanup hard deletes it as unclaimed, so the claim the device uploads on its return is refused. The device keeps its copy. Uploading the wallet again under a new id would recover it.

**A row hard deleted under a long deleted parent is not deleted on the devices that hold it**, since a hard delete notifies nothing. Clients already hide it under its deleted parent. A stale edit of it uploads it again, and the next cleanup deletes it again.

**Sharing a wallet again with a user whose grant was deleted always goes through a rotation.** The server empties a deleted grant's `signature`, so `issuedFor` can't tell whether the old grant was issued for the peer's current keys, and the rotation covers the case where it wasn't.

**A deleted known-users entry keeps its values on the server**, unlike every other deleted row, because a device needs them to tell a deleted peer from a replayed older entry. The list is sealed under a key only its owner derives, and never shared.

**A fork holds what the device held when it forked.** Forking downloads the whole wallet first, so this only bites when the download can't happen or can't finish the job: access is already revoked, the key isn't held, the issuer is still to verify, a rotation is holding the wallet, the device is offline, a stream never caught up, or rows arrived that this device can't open. The user is told the fork may have holes and forks anyway if they want to. On a trusted device, which keeps every wallet available offline, the wallet is complete before they ever press the button. Deleted rows are left out either way, and so is a row whose required reference the device doesn't hold.

**The server can pair the two sides of a transfer between wallets.** Both records are written in one local transaction, so they carry the same `op_time`, and they upload within seconds of each other from one session. Sealing the link hides it from the server's database, not from the timing of the two writes.

**Ownership is never transferred.** A shared wallet whose owner lost their password stays on the server and keeps working for the other holders, but nobody can share it further or rotate it. They can fork it.

**An export holds what this device holds.** The modal opens the wallet's stream and waits for it to catch up first, so the file is normally what the server has. When it cannot — offline, access revoked, a rotation holding the wallet, rows that arrived unopenable — the file is still written from what is stored here, because the user asked for a file and the one we can write beats none. The modal warns at the top when that happens, in the same words forking uses, so an incomplete backup is never a silent one. Forking has to ask before it starts, since it has no modal of its own until then; the export modal is already on screen, so it carries the warning rather than putting another dialog in front of it.

**budgetbakers' categories are matched by `envelopeId`, not by name.** The app names a category in the language the account was created in, and renames categories between versions (`Prêt, intérêts` became `Prêts, intérêts`), so matching by name filed a real French export's debt records under `Others`. Every category document carries the `envelopeId` of the budgetbakers category it stands for, which stays the same across languages and versions. The table of envelopes was read from the web app's JavaScript bundle, because the REST API and the MCP server need a Premium plan and the account's database only holds the categories it uses. Board's business envelopes map to the business template, which copies Board's default categories. System envelopes such as Debt or Shopping list go under `Others`, and Board's unknown envelopes under `Others/Missing`, because a record is never dropped and the user can move it.

**A budgetbakers budget on several categories matches their parent, or the first of them.** Our budgets match one category and the ones under it. When every category of the budget shares a parent, that parent matches them all, at the cost of its other children; otherwise the first category is the closest we have, and the user can change it.

**A default category is recognised by its derived id, and shows its translated name while it keeps its English one.** Every default category's id is derived from the wallet and its path, so the app knows which default a row is without a stored marker, and a name equal to the template's English name means the user never changed it. Categories were always stored in English, so no stored name needs a lookup in another language; the one exception, `transfers`, used to be named in the creating device's language, and is always shown translated since the user can't rename it. A translation only ever fixes a typo, so a default name never changes meaning under the user. The keyed categories have one path and one English name in every template, so resetting a name never depends on which template the wallet started from, which is not stored.

**A changed budgetbakers category that only resembles one of ours becomes a subcategory.** Several envelopes map to one of our categories when we have no closer match, such as Kids, Jewels and Shopping's own envelope all going to `Shopping`. Renaming the shared category after one of them would mislabel the records of the others, and ignoring the change would lose what the user did, so the changed one gets a subcategory of its own under the shared category. A category the user created hangs under that subcategory when it fits in `MAX_CATEGORY_DEPTH`, and under the shared category otherwise. budgetbakers icon names are not in our icon set, so a new subcategory takes its parent's icon.

**A budgetbakers debt arrives without the remainder the file carries.** A debt here is worth what its records come to, so storing the file's own figure beside them would be a second answer to the same question. A debt whose records the file does not hold therefore arrives empty.

**wallet-spa's planned payments take the importing device's time zone.** wallet-spa computed occurrences in the browser's local time, so a payment due at noon in Zurich is due at 10:00 UTC in summer and 11:00 in winter. Expanded in UTC, 70 of the 184 occurrences in the one real export fall off the schedule, and in Europe/Zurich 5 do. The only user of wallet-spa imports from the zone it ran in, so the device's zone is the right one; anyone else gets occurrences shifted by their offset.

**wallet-spa's lost signs and links are guessed.** Its own budgetbakers import dropped the sign of every planned payment, so a planned payment takes the sign of its latest record, and without one it is income under `Income` and an expense elsewhere. The same import stored the first half of a transfer in the second half's `plannedId`, so a `plannedId` naming a record is read as the transfer's counterpart. wallet-spa never stored which occurrence a record validated, so each validated occurrence takes the record nearest its date; pairing in date order shifts every later pair as soon as one occurrence was validated without a record. An occurrence validated without a record shows as due again.

**A renewal charge whose answer never reaches us can be charged a second time.** Charging a token is one call to Payrexx, and Payrexx can't be asked for the transactions of a reference. The charge's webhook still credits it and moves the next charge a full interval ahead. Only if that webhook also fails until the next try, a day later, does the scheduler charge again. Both charges are then credited.

**A payment whose webhook is a day late can find its deposit gone.** The cleanup deletes a deposit once its payment page has expired, one to two days after the page was created. Payrexx's later deliveries are a day apart, so after an outage of several hours a payment made on the page can arrive after that. It then matches no deposit and is refunded.

---

**An old file leaves the occurrences since it was exported waiting.** Whether a recurring payment stopped is judged against the file's newest row, so a file exported months ago still finds the payments running then. The occurrences between that row and today then wait for validation, until a newer file pays them or the user dismisses them.

**A stored record in a recurring payment found by an import shows apart from its occurrence.** It keeps its id, so the planned payment's history lists its occurrence as dismissed, and the record under its own date. They show as one line only when the record is on the occurrence's date. Giving the record its occurrence's id would mean deleting it and writing it again, with its labels.

## Open questions

### Unverified Payrexx behaviour

Everything else was tested against a Payrexx instance in test mode. These were not:

1. The webhook itself. Payrexx documents the signature as the lowercase hex HMAC-SHA256 of the raw body. It documents a delivery's `transaction.preAuthorizationId` as the id of the token, for a token and for a charge on one, and as left out for any other payment. The tests sign and build deliveries of their own, so check both on `dev` once the webhook is deployed. A delivery without the token still credits a first payment, whose token we then read from the page. It leaves on file the token of a failed payment, and of a payment that matches no deposit.
2. Whether a chargeback changes the status of the payment's transaction or arrives as a transaction of its own, as a refund does. Both carry the deposit's reference, which is all the webhook uses.
3. The status of a payment the payer abandons midway, and whether it leaves a token. Nothing would delete that token once the cleanup deletes the deposit. Leaving the page before trying to pay creates no transaction.
4. Whether a token charge can answer with a status that is not final. In test mode Visa, TWINT and American Express all answered `confirmed`. The scheduler waits on a charge that is neither `confirmed` nor failed.
5. Whether charging TWINT and American Express tokens needs anything enabled on the contract in production.
6. Whether Alipay and WeChat Pay payments can be refunded through the API.
7. What Payrexx records about the payer's country besides the card's, which the VAT return needs.
8. What Payrexx keeps of a payment method once we delete its token.
9. What a payment page does once its 24 hours have passed. Payrexx documents that it starts no payment and sends the payer back to the app, and that a payment started before then still completes.
10. Whether `/<language>/` before the query of a payment page's link opens the page in that language. Payrexx's PHP SDK builds the link that way.

**The payment page asks a card payer for an email address**, and nothing removes the field. TWINT is not asked. In test mode Payrexx emailed the payer nothing. It emailed the address of the instance's account a notice of each payment, each charge on a token and each refund. A notice shows Payrexx's id of the transaction, not our reference, and names the email address of a card payer. Open: whether Payrexx emails the payer a confirmation outside test mode, and for which methods. Until we know, the app keeps showing its own confirmation after a payment, which is the only receipt that carries our transaction id.

### Duplicate link rows

`planned_labels` and `record_labels` have pairs the server keeps unique. Two offline devices attaching the same label to the same record create two rows, and the server refuses whichever arrives second, which its device then drops from its outbox. With `uuidv5(record.id, "label:" + label.id)` both would be one row, the way a wallet's default categories were settled above.

### Rotation cost on large wallets

**Measured on the client**, with PGlite in Node on an Intel i7-9750H: queueing every record again, reading them back in batches and sealing them takes about 2 seconds for 10,000 records and 11 seconds for 50,000, making 5.5 and 28 MiB to upload. The rotating client downloads only the deleted rows and what changed since its cursor before that, and receives none of its upload back.

On the server, `protect` checks a batch's foreign keys with one query per referenced table rather than one per row and column. Neither side has been measured end to end since.

Open: what other users should see during the lock, beyond the home page saying its owner is rotating it.

### Inline styles in the Content-Security-Policy

`style-src` allows `'unsafe-inline'`, which WEBCAT permits but discourages. Nuxt UI's colors plugin writes a `<style>` element at runtime. Open: whether they can do without, so the policy can drop it.

### Where a widget's settings live

The overview's widgets are fixed today. The plan is for the user to choose which widgets the page shows, with each widget carrying its own settings — the accounts widget's sort order being the first of them. Open: whether those settings stay on the device, the way hiding amounts does, or follow the user, the way a sealed per-user row would.

A manual order is the case last-write-wins settles worst, so the cheap synchronised home — a sealed column on `wallets`, which `payload` absorbs with no server migration — is not enough on its own: a wallet is shared, so every holder would be handed whichever order was written last, and two devices reordering the same accounts do not merge, one simply wins and the loser's arrangement is gone rather than merely stale. A per-user home avoids the sharing half of that. Settling it belongs to designing the widget system.
