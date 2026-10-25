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

**Rejected: naming only the current suite in the code.** Every stored ciphertext and key record carries a `cipherSuite`, so a suite can be replaced without a flag day and migration is incremental. Every alternative the proof of concept offered stays in the registries; deleting an entry is what retires a suite, a decision made on its own rather than as a side effect of adding a new default.

**Rejected: reusing one generic "hybrid" name** for both the KEM and the signer, as the proof of concept did. `ml-kem1024-p521-qsf` and `ml-dsa87-p521-concat` each name one construction, so a future differently-built pairing of the same algorithms gets its own name instead of silently replacing this one.

**Rejected: one column per primitive**, or registering every combination as a named suite. A `cipherSuite` joins its components with `_` in the order they are applied, each resolving in its own registry. One column per primitive would multiply a sealed row's associated data; a list of combinations grows multiplicatively and can't be written in advance, since a grant's KEM is dictated by whoever receives it.

**Rejected: one `KDF` whose algorithm depends on its input.** A reader couldn't tell from a formula which algorithm runs, and a server naming HKDF for an account would be refused only by a registry, not by the type. `PBKDF` (scrypt) stretches passwords; `KDF` (HKDF-SHA-512) derives from high-entropy inputs — grants, greetings, and everything derived from `MK`. Deriving from `MK` with a fixed HKDF instead of a named one would make the `KDF` unchangeable without breaking every account.

**Rejected: Argon2id in `KDF`.** It needs a native binding to be fast, which exists only server-side. In the browser it is too slow for a derivation that runs on every login and every KEM operation.

**Gotcha.** Argon2id's memory-hardness adds little even where it is used. `AK` is 64 bytes of scrypt output, and an attacker grinding a weak password from a dump tests each guess against the stored public keys instead, never touching `sHASH`. The scrypt parameters are what protect a weak password.

**Rejected: `btoa`/`atob`** (deprecated) and **the native `Uint8Array` base64 methods** (baseline only since 2025; the pinned Node 22 lacks them, so they need a type declaration and a Vitest polyfill). Worth revisiting once browser support is broader and the pinned Node ships them.

**Rejected: signing each known-users entry** with the owner's signing key, as the original plan had it. An AEAD tag under a key nobody else holds is already exactly that tamper-evidence, and associated data binds the entry to its owner. Neither stops rollback to an older genuine version.

**Rejected: keeping known users local-only.** Every verified relationship would be lost with the device, which multi-device rules out.

**Rejected: read-aloud fingerprints (safety numbers)**, decimal or emoji, as the proof of concept implemented. We instead offer the full hash, with no manual comparison, through a link that can be either shared remotly or scanned in person. This is safer and simpler for users. Signal also stopped using the safety numbers since then.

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

**Linking a new known-users entry to the one it replaces**, instead of a version number. The server may one day hard delete soft deleted rows, leaving the link pointing at nothing, and the user still has to remember something to notice a replay. **A hash chain over the whole list** only reduces what they remember to one number, and a new device still can't tell. **Asking the peer for a fresh signature before sharing** fails because the attacker holds the peer's old signing key. **Key transparency or gossip between peers** needs an authority this architecture doesn't have. **Changing the user's password on every re-verification** is sound — a new password derives a new known-user key, so older entries stop opening even on new devices — but costs a password change, every peer verifying the user again, and a rotation of every wallet they own, per re-verification.

**Escrowing the new domain key on the server**, sealed for the owner's account keys, so another device of theirs could finish a rotation a lost device started, with the lost device's edits included. It puts a second path to the wallet's content on the server for every rotation, for a case any device that stores the wallet already covers. Taking over from the local copy loses only what the lost device held alone, and the owner is told so before.

**Detecting a takeover from the owner's own grant**, by noticing it wraps another key than the rotation's. The lost device's rewrapped grant can arrive in the middle of a takeover and stop it for nothing. Reading the flag says it directly. **Stopping a rotation at the first refused stream** was rejected for the same kind of reason: a refusal sent before the flag moved back to this session is stale, so the rotation reads the flag before giving up.

**Holding back uploads on the client** until a resumed rotation has confirmed it still holds the flag, instead of the server refusing a batch that names a rotation the session doesn't hold. The flag can move between the check and the upload, so a row sealed under a dead key can still be stored. **Taking the flag again to confirm a resumed rotation** was rejected too: a flag nobody holds would be taken by a rotation that is about to abandon, opening a window where its rows are stored under its key before it releases the flag.

**A lock per user rather than per session** during a rotation. The owner's other devices could keep writing under the superseded key.

**A foreign key from the rotation flag to its session**, cascading on deletion. An expired session would clear the flag of a half-re-encrypted wallet and let every other session write under the old key again.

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

**Local foreign keys on the client.** A wallet's stream sends parents first, but a row this device can't open is kept in `sync_undecoded` rather than stored, so its children would be refused, and an initial sync cut short leaves children whose parents never arrived. **`DEFERRABLE` local constraints** only cover rows in the same transaction, and each message is stored in its own. **Holding back a row the local database refuses** needs somewhere outside the database to keep it, for a constraint that then protects nothing.

**Foreign keys on `records.transfer_id` and `categories.category_id`.** The two halves of a transfer name each other, so neither can be stored first. A category tree could be ordered by uploading each depth in its own batch, but that burdens the client for nothing. **Writing one half then linking with a second write** needs two round-trips and leaves a window where other devices see a half-linked transfer. **Protecting a batch as one unit**, accepting a reference to a sibling in it, makes `protect` depend on the batch around a row and the order rows are applied in, to guard a link that protects nothing confidential.

**An echo map**, kept per stream, of the rows it stored, removed when their notification arrived. A write dropped by last-write-wins never fires a notification, so its entry stayed for the life of the stream and leaked, and two writes at the same `op_time` from different connections suppressed the wrong one. **Pushing every echo back** was the fix that replaced it, and doubled the traffic of every upload: a rotation sent the whole wallet up and received it all back. The notification now names the stream that wrote it as `origin`, set per transaction through `nt1.origin`, so the writer skips it with no state to leak. The writer then has no row to move its cursor with, so the `ack` carries the newest `syncedAt` the batch stored.

**A last-upload timestamp per stream** instead of the `sync_outbox` trigger. Received rows carry other devices' clocks, so rows just downloaded look like local changes and need an in-memory echo map a reload loses; a row from a clock running ahead looks new until the local clock passes it; a write landing between the query and the timestamp moving is never sent; and moving it back after a failure re-uploads everything.

**Comparing `op_time` for the incremental sync**, rather than the server's `synced_at`. An edit made offline in the morning and uploaded in the afternoon is dated before a noon cursor but arrives after it, so an `op_time` comparison never sends it. **A server-side sequence** has the same gap between numbering and commit, so it needs the same margin in a unit that is harder to reason about.

**Gotcha.** The incremental sync starts a minute before each table's cursor, because a row is stamped when written but visible only on commit, so a row committed after the client's newest one can carry an older `synced_at`. Rows sent twice are discarded by last-write-wins.

**Listening only after the initial sync**, and counting on that minute for a row committed in between. Every live row and every ack moves the client's cursor forward, so the missed row soon falls more than a minute behind it and no reconnection sends it again. The stream listens before it selects, and holds notifications back until `initial` is sent. For the same reason, a dropped listening connection ends every open stream rather than only listening again.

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

**Storing the flag the hold's `GET /api/wallets` returns.** The user's stream can deliver a newer flag before the response arrives, and writing the response would put the older one back. The response only ends a hold whose lease the server no longer carries, and the hold otherwise waits for `status.rotations` to show its lease, so it never compares against a flag still on its way to the live query.

**Closing the stream over a refused row**, with the client finding the row by sending the batch again one row at a time and dropping the row refused alone. Every refused batch cost a reconnection, and up to one round-trip per row to find the culprit. A lost rotation claim refused the rows of every other wallet in the batch too. **Naming the row in the error that closes the stream** removes the search but keeps a reconnection per refused row. The ack lists the refused rows instead, and the stream closes only over the session or the whole domain.

**One savepoint per row.** A batch of 200 clean rows would pay 200 savepoints, when almost no batch holds a refused row. Halving the rows on a refusal costs a clean batch one savepoint, and each refused row about two tries per halving. **Retrying the whole transaction without the refused row**, rather than splitting under savepoints, checks the session and the access again on every try, since Postgres can't carry on a transaction after an error.

**A rotation claim naming only wallets.** The server would have to know which wallet each row is sealed for, which is the row's id for `wallets` and the stream's domain for a wallet table, so the generic engine would need a rule per table. The claim lists the row ids for each wallet instead, and a row it doesn't list isn't checked.

**Holding each refused row on its own** rather than the stream that sent it. The other rows would keep uploading, but every held row would cycle back through the server once its wait ended. With a clock ten minutes ahead and 50,000 rows queued, that is about eight round trips a second for as long as the clock stays wrong. The stream waits instead, and the outbox goes oldest first, so the rows behind one refused as dated ahead are dated later and would be refused too.

**Holding the `unavailable` rows of the user's stream per wallet**, through the wallet's locked retry. A pass forgets the retry of a wallet whose stream nobody wants, and a queued `wallets` row doesn't make it wanted, so the hold would be forgotten on every pass and the row retried in a tight loop. Fixing that adds a rule to the lock state, which step 5 of `engine-review.md` replaces. Until then, during another session's rotation, edits to the user's other wallets on the same stream wait with it (see Known gaps).

**Deleting a row refused for good whatever its `op_time`, or fetching the server's version of it apart from the stream.** Either can remove or overwrite a newer version that arrived from another device meanwhile. The delete matches the `op_time` that was sent, and the server's version comes through the stream's push queue, after the `ack` and in order with every other change.

**Dating a row again with an `UPDATE`.** `replace_if_newer` dates a local update after the version it replaces, so the row would stay ahead. A trigger setting such as `nt1.restamp` could tell it to stamp the current time, but changing the triggers migration means regenerating the client migrations, which forces every client to clear its IndexedDB. Deleting and inserting the row again in one transaction gets the current time from the triggers as they are. **An index on the outbox's `op_time`**, for the oldest-first order, is a schema change and costs the same.

**Finding a row dated ahead through `table.dateKeys`.** It lists every date column, user dates included, such as a planned entry's date, which may lie in the future on purpose. The engine checks `opTime` and `grantedAt` by name.

**Failing `settle` for the whole app while the clock is ahead.** A page settling wallets whose streams upload nothing doesn't need the clock. Only a stream whose wait carries `clockAhead` fails.

### Client

**Synchronising the device's settings.** Whether amounts are masked is a choice about the screen in front of you, not about the data, so carrying it to another device would be answering a question nobody asked there. It lives in local storage instead.

**Replacing a hidden amount with a fixed mask**, such as a run of dots of the same width. It hides more: the figure never reaches the page, so neither its magnitude nor its sign leaks, and a screenshot carries nothing. A hidden amount is blurred in place instead, because the setting answers "somebody can see my screen" rather than "this device must not hold the figure", and the figure is in the page's data either way. Blurring keeps every row its real width, so nothing moves when the setting is turned on, and the amount is readable again the moment it is turned off.

**A user-scoped `preferences` table, sealed under the owner's own key**, the way `known_users` is. It is the right answer for a setting that genuinely should follow the user, and nothing here is one yet: it costs a table in both schemas, the triggers in both, a `protect` on the server, a client registration and a sync level, for one setting that is about the device. Worth revisiting the first time a setting turns up that a second device has to agree about.

**Holding a records filter in the page rather than in the URL.** It is less code — no codec, no fallbacks for what a hand-edited link may say — and it is what every other control in the app does. A filter that is not in the URL cannot be sent to anyone, bookmarked or reopened, which is the whole of the card. **Keeping it in local storage instead**, the way hiding amounts is kept, gives the user their filter back on reload but still has nothing to share, and it makes the records page open on a narrowing the user set days ago and has forgotten.

**A permalink carrying absolute dates.** `?from=2026-03-01&to=2026-04-01` always shows the same records, which is what a link to a figure in a report needs. The span goes in relatively instead, as `?span=month&page=1`: the filter is a saved view, so a link made on "last month" shows the reader their own last month. The picker's wording is relative too — "last month", "3 months ago" — so absolute dates would have to be resolved back into it when a link is opened, and a span the picker cannot name would have nothing to show in its place.

**Numbering the spans in the URL**, as `?span=4`, which is the index the picker already models. Reordering the array of spans, or inserting one, then silently changes which span every existing link asks for. A span is named instead — `month`, `30days` — derived from the span itself rather than from a table beside it that could fall out of step.

**Narrowing every part of the filter in SQL.** It is one query and no in-memory pass, and Postgres is better at it than we are. The live query's getter is resubscribed whenever anything it reads changes, though, so every account the user toggled would tear the query down and set it up again in the worker holding PGlite. Only the span and the text go into the query, which are the two that keep the row set small; the accounts, the categories and the side of zero narrow the rows that came back. **Narrowing the text in memory too** would let the query stay open across a search, but the span can be a year, so the text is what keeps a wide span from loading the whole wallet into the page.

**Dropping an account or category id the wallet does not hold** when reading a link, so a link whose account was deleted since shows the wallet's records instead of none. It reads as the filter quietly widening: the user is shown records they did not ask for, under a control that says it is narrowing. The id is kept and matches nothing, so the list is empty and the clear control is offered — which is why that control asks the filter whether anything is narrowed rather than asking the wallet, since the select can only label a value it holds an item for.

**Identifying a wallet's default categories at random.** A category's `key` is sealed in the payload, so the server cannot enforce one `transfers` category per wallet, and the client schema has no constraint to do it either. Seeding the same wallet twice — a retry, or a buggy client — therefore left a second set of defaults that every device then held, with no way to tell which was meant. Every default's identifier is derived instead, as `uuidv5(wallet.id, "category:" + path)` where the path is the template names from the root down. A second seeding writes the same rows, so it collides on the primary key locally and settles by last-write-wins between devices.

**PGlite's `uuid-ossp` extension**, which ships with it and whose `uuid_generate_v5` gives the right answer. It is SQL, so every identifier costs an async round trip to whichever tab holds the database. That is nothing for seeding a wallet's defaults, which is one statement inside a transaction that is happening anyway, but a planned payment's occurrences are a projection computed for display and never stored, so its identifiers are wanted synchronously while rendering. One implementation that works in both places beats a fast one that only works in the first. `uuidv5` in `frontend/app/lib/uuid.ts` costs no new dependency either, since `@noble/hashes` is already here for the account keys, and it is testable with no database at all.

**The browser's own crypto.** `crypto.randomUUID` is version 4 only, and `crypto.subtle.digest` is asynchronous, so a name-based identifier built on it has the same problem as the extension.

**Deriving only the keyed defaults**, as this was first written up. Two of the four keyed categories are nested under parents that carry no key, so the leaves would collide while their parents stayed random: the duplicate simply moves up a level, and what is left behind is a childless copy of "Income" nobody can account for. The template path covers every default, and the shipped template has no two categories sharing one path.

**Gotcha.** This says nothing about wallets seeded before it. Their defaults keep the identifiers they were given, and any duplicate they already hold stays. Nothing reads a default category by its identifier — `findKeyedCategory` looks it up by `key` — so those wallets go on working, and the derivation is there to stop it happening again rather than to repair it. A fork is not derived either: `copyWithIds` gives every copied row a fresh identifier, and a fork happens once on one device, so there is no race to lose.

**Deleting a category and leaving its records behind.** A record and a planned payment must each name a category, and `category_id` is not nullable, so a soft deleted category leaves them pointing at a row every query filters out — on screen, an "Unknown category" with no way back. Deleting one therefore asks which category its contents move to and moves them, deleted records included, so nothing at all is left pointing at it. The categories directly under it move up to its own parent instead: they are categories in their own right rather than contents, and moving them up can never breach the depth limit, since they end up shallower than they were.

**Gotcha.** The destination cannot be the `transfers` category. A record filed there reads as a transfer, so merging into it would reclassify every record moved, which is the same hazard the record form's picker avoids. Unlike the picker's, this refusal is in the write path rather than the interface: nothing legitimately merges records into that category, so there is no caller to make an exception for.

**Refusing to delete a category that is in use**, which is the other way to keep that promise. It is safe and says what it means, but with no way to recategorise records in bulk it leaves the user stuck with a category they cannot be rid of.

**Letting the hierarchy be any depth**, which `category_id` allows. A picker and a tree have to stay navigable, and nothing would stop a hierarchy ten levels deep that no interface could show. Three levels is the limit, checked when a category is created and when one is moved, counting what is already underneath it so a move cannot push a branch past it. The shipped defaults use two, so a wallet starts with one level spare.

**Trusting the hierarchy that arrives.** `category_id` is not a foreign key, nothing validates it on the way in, and the server leaves it unchecked, so a cycle another device wrote can be synchronised however carefully this device refuses to make one. Every walk up the hierarchy stops at a category it has already passed. A category caught in a cycle is shown as a root rather than dropped, so the user can see it and move it somewhere sensible.

**Deciding a transfer by `records.transfer_id` alone.** That column pairs the two halves of a transfer between two of the wallet's accounts, and the record list read it as the whole answer. So a half with no counterpart stored rendered as an ordinary record under the name of the "Transfers" category, which is nonsense on screen: it happens to a transfer to or from outside the wallet, which has no second half by construction, and to an import that held only one of the two accounts. The category carries the answer instead, through its `transfers` key, the way everything else that has to recognise a category does. The link still counts on its own, so a paired record is a transfer whatever category it carries — that is what deleting and editing a pair already assume, and it means a record held without its category yet reads as it did before.

**Gotcha.** This makes filing a record under the "Transfers" category a hazard where it was harmless. It used to give the record an odd name and nothing more; now it reclassifies it, and the edit form then hides the category field, so there is no way back through the interface. `recordCategories` leaves that one category out of what the picker offers. The other protected categories stay in it: nothing keys off them for identity, and filing an adjustment by hand is a real thing to want.

**Gotcha.** That guard is in the interface, not in the write path. `insertRecord` takes whatever category it is given, and deliberately so: `createTransfer` writes both halves under exactly that category, and an import writes the halves it could not pair under it too, so a check there would have to be opted out of by the callers that matter most. What it costs is that every other caller has to leave the category out of what it chooses from, which the test data seeder did not and had to be fixed for.

**Showing a transfer under the name of its category.** Every other record is titled by its category, but a transfer's category is not one the user chose, and both halves of one carry it along with every transfer to or from outside the wallet — so the name would have to cover all three and could not say which. The record list names a transfer itself, "Transfer" when it is paired with another record and "Transfer outside" when it is not. That makes the stored name of the `transfers` category something nothing shows, so the user cannot edit it: the form disables the field, and `moveCategory` keeps the stored name whatever it is handed, since a guard only in the form is one a later caller walks past. The wallet is created with that category named in the creating device's language, which is the one case where a default category's name is not English.

**A create button of its own for an outside transfer.** It is a transfer, so it belongs under the record form's transfer toggle rather than beside it. Both sides of the form offer "Outside" alongside the accounts, so the direction is which side holds it: Outside on the left means the money arrives, Outside on the right means it leaves. The amount stays a magnitude, as it already was for a transfer between two accounts, and the side that loses the money is the one negated. Naming the same thing on both sides moves no money and is refused, which is the check that already refused one account twice.

**A `kind` column on `records`**, or a protected category key of its own for each direction of an outside transfer. Both encode a second time what `categories.key` already says, and the schema has nothing to keep the two agreeing. The column is also the cheaper of the two to add later if it is ever wanted, since it would be sealed into `payload` and so needs no server migration.

**Raising whichever adjustment is newest at or before the stated moment.** Stating what an account holds books the difference as a record under the `adjustments` category, so stating it twice would stack two adjustments where the user meant one correction. The newest live record at or before the stated moment is raised by the difference instead, but only when that record is an adjustment. Raising an older one with ordinary records after it gets the stated moment right and moves every balance between the two, which is history nobody asked to have rewritten. Any other newest record means a new adjustment, dated at the moment itself. An account that already holds the amount is left alone, so stating what the user is shown is not a change every device has to synchronise.

**Gotcha.** Two records can share a `datetime`, and the record list leaves their order to the database, so which of them counts as the newest is settled by a tie-break on `created` and then `id` that nothing on screen shows. It is there so two devices stating the same balance pick the same record instead of each booking one of their own.

**Either of the two durabilities PGlite offers.** Under `relaxedDurability` it answers a commit as soon as Postgres has it, writes to IndexedDB afterwards and never looks at the result, which is fast and loses data: the leader's worker is terminated whenever its tab is closed or frozen, and whatever had not landed goes with it — measured by closing the leader straight after 200 acknowledged inserts, which left 24 of them missing. It hides its own failures too, since nothing awaits the write: a filesystem error surfaces as an unhandled `ErrnoError` from `syncToFs` with no stack, and the data is quietly gone. PGlite's own https://github.com/electric-sql/pglite/pull/1063 is about that silence. **Without the flag** every commit waits for IndexedDB, which loses nothing and costs about 130ms a commit: the same 200 inserts took 25.9s rather than 0.9s.

`worker.ts` takes the scheduling over instead, through `flush.ts`: the flag stays off, so PGlite's own `syncToFs` performs a real awaited write, and the instance's method is replaced by a scheduler that returns at once and runs those writes on its own. One at a time, with at most one queued, since a write that lands while one runs may not be covered by it. That buys both: the same 200 inserts take 1.0s, and `unflushed` says whether the disk is behind memory, which is what the app warns the user about before the page is unloaded, and what a busy indicator can show. It was originally set for https://github.com/electric-sql/pglite/issues/1065 — read that issue before changing any of this.

**Gotcha.** A write lost this way does not look like a lost write. It looks like a referential error from somewhere else entirely, such as a record refusing to save because the debt it points at "is not in the wallet", since the debt's row is the one that went missing. Opening a page that syncs the missing table makes the server send it again and the error disappear, which makes it look intermittent.

**Gotcha.** The flag changes nothing about the work: the IndexedDB filesystem's `syncToFs` ignores the argument it is handed, so the whole difference between the two is whether PGlite waits. That is what makes taking the scheduling over worth anything at all.

**Gotcha.** `execProtocolRaw` reaching its flush through `this.syncToFs()` is what lets the method be replaced, and it is not a documented promise. A release that inlined or hid it would put every write back to waiting for the disk, and quietly stop reporting what is unflushed, so `worker.ts` checks after the migrations that its replacement was called at all and says so loudly when it wasn't.

**Warning the user only about changes the server hasn't got.** That is what `unloadLosesChanges` meant when the only loss it knew about was logging an untrusted device out. It is not enough for a write that hasn't reached the disk: the point of holding the data locally is that the next session can read it offline, so a change the server has and this device doesn't is still a change the user will not find. The unflushed condition therefore sits outside the trust check rather than inside it.

**Waiting for the disk on `pagehide`.** There is nothing to wait with: the handler runs about two milliseconds before the page is frozen, and on a page that is going away it runs before `visibilitychange`, so neither is a hook with time to spare. What does have time is the `beforeunload` dialog — the worker goes on writing while it is on screen, measured in Chromium, where a flush finished 116ms after the dialog appeared with the page's own thread blocked by it. So the guard drains as well as warning, and the dialog is what gets the data down rather than merely asking about it. That also matters most where a round has already given up, since nothing would be running then and the wait alone would be for a flush that was never coming. A tab the user hid rather than closed is drained on `visibilitychange`, which there arrives seconds ahead.

**Gotcha.** Both of those are Chromium measurements. Whether another engine keeps a dedicated worker running through a modal unload dialog, and whether it shows the dialog at all, is its own implementation — so the guard is the belt and `visibilitychange` the braces, rather than either being relied on alone.

**Leaving a leader change to sort itself out.** A live query's views, temporary tables and prepared statements live in the leader's own database, so the tab holding it going away leaves every other tab subscribed to something that no longer exists. Nothing says so, which is what makes it dangerous: their queries keep working against the new leader, and only the subscriptions are silently dead, so a tab goes on showing rows that have stopped changing. `database.ts` counts the changes in `leaderEpoch` instead, and a live query is made again against the new leader, the same way a restored tab makes its subscriptions again.

**Gotcha.** PGlite announces one leader change twice, a few milliseconds apart and in either order: once by the new leader's broadcast and once by this tab's own worker. Only the broadcast marks the connection as having no leader, and the second announcement rejects with `LeaderChangedError` whatever the first one set going — so anything subscribed or queried in answer to the first announcement is lost. The count waits for both announcements to be in and then for the connection to have a leader again, which is what makes a resubscription land somewhere.

**Reacting to every `onLeaderChange`** does not work either: the election each tab runs at startup announces a leader too, and reconnecting then would elect again and never settle, so only a change seen once the connection is `ready` counts. `scripts/pglite-leader.mjs` holds a copy of the guard and asserts all of this against the installed PGlite.

**Tearing a subscription down on a database that never held it.** Dropping a live query is a query like any other, so a closed connection has no channel left to send it on and throws `InvalidStateError` where nothing is waiting to catch it, and a leader that replaced the one the subscription was made against never held any of it. It cannot be fixed by closing the connection later: `closeDatabase` runs on `pagehide`, about two milliseconds before the page is frozen, which is nowhere near enough for a round trip to the leader. A subscription is dropped only on the connection and the leader it was made against, which loses nothing — what it held went with the database that held it.

**Gotcha.** The drop looks harmless against the wrong database, since PGlite drops a subscription's views and tables with `if exists`, but it deallocates the prepared statements behind them by name, and Postgres has no `deallocate if exists`. Sending it to a leader that never prepared them fails with `prepared statement "live_query_..._get" does not exist`, from inside the worker, where it reads like a PGlite bug rather than a drop aimed at the wrong place. It is sent regardless, and its failure swallowed, because sending it is the only way to take the subscription's notification listener off the tab: those listeners live in the client and outlive the leader their subscription belonged to, and a dead one answers every later write by querying views that are not there. Measured both ways — skipping the drop costs four `relation ... does not exist` on every write for as long as the tab is open, sending it costs one per subscription, once, at the leader change.

**Letting `vue-router` save the scroll position on `pagehide`.** `createWebHistory` registers that listener itself, and it writes the position with `history.replaceState`. It runs on the persisted `pagehide` that freezes the page into the back/forward cache too, and Chrome evicts a frozen page that commits a same-document navigation, so every restore failed — reported as an unactionable "Internal error. IgnoreEventAndEvict", since the eviction happens in the browser rather than in the page. `app/router.options.ts` builds the history itself and declines that one registration while `createWebHistory` runs. **A `pnpm` patch of `vue-router`** fixes it where nothing in the codebase points at it and every upgrade has to re-apply it. **Guarding `history.replaceState` on `document.visibilityState`** does not work at all: the page is still `visible` while `pagehide` runs.

**Holding the worker connection open while a tab is frozen.** The leader's Web Lock would stay held by a page that can't answer, so every other tab would wait on a sleeping database. Closing it on `pagehide` is also what makes the page eligible for the back/forward cache.

**Waiting for the local database before the app mounts.** A top-level `await` in `database.ts` put the worker, PGlite's 16 MB of WebAssembly and the migrations in front of the first paint, and left everything Nuxt does afterwards — the rest of the plugins, the mount, the first render — in a single task of several seconds once it resolved. The skeletons, the navigation and the unlock modal need no database, the lists already show a skeleton while their query hasn't answered, and `liveIncrementalQuery` already subscribes when a connection appears. All the wait bought was `db` existing before the first component read it.

**Making each caller wait for the database itself**, rather than one Drizzle instance over a deferred client. Building a query needs no connection at all and only running one does, so the wait belongs at the point the query runs — in one place — not in twenty call sites that would each have to remember it. It also removes the reconnection case: the client reads the current connection per query, so the one `db` survives the close and reopen a restored tab makes, where a Drizzle instance per connection had to be replaced and read through an accessor.

**Prefetching PGlite's WebAssembly and its data file from the document.** Nuxt links a chunk's assets in the HTML head, so every page asked for 16 MB at the lowest priority there is, alongside the JavaScript the first render needed; the worker's own high-priority request for the same file then resolved no earlier than that prefetch did. The worker asks for them as soon as the database starts opening, which is early enough, and a `build:manifest` hook keeps them out of the head.

**Dynamically importing `@electric-sql/pglite` on the main thread**, to keep its WebAssembly loader out of the eager chunk. `drizzle-orm/pglite`'s driver imports `PGlite` as a value, since it constructs one when given a connection string, so the module stays in the eager graph whatever `database.ts` does. Splitting it out means not using that driver.

**Debouncing the controls that change a live query**, such as the statistics page's period arrows. The worker builds subscriptions one at a time and drops a stale one only once it is built, so ten quick clicks queued ten full builds before the last one answered. A debounce delays every single click and has to be repeated on every control. `liveIncrementalQuery` instead waits for the build in progress and then subscribes only to the newest query, so any number of changes costs at most two builds per query, with no delay on a single change.

**`@electric-sql/pglite-vue`'s `useLiveIncrementalQuery`.** It resolves the database once, at component setup, so every live query in a restored tab would stay bound to the connection that tab closed.

**`@electric-sql/pglite-prepopulatedfs`.** It ships a 4.3 MB data directory to skip `initdb`, saving about 620 ms — once per browser, since `initdb` only runs when IndexedDB is empty. Downloading 4.3 MB costs more on a slow connection, `loadDataDir` refuses a directory that already holds a database rather than ignoring it, and the package pins one exact PGlite version.

**Asking for persistent storage when the app starts.** That is the moment the browser is least inclined to grant it, and the device holds nothing of the user's yet. A request from a login or signup submit handler is the one a browser weighs best and a user understands.

**Keeping grants and known users out of the local database**, in memory for the session. It avoids persisting rows the client only uses online, but it rebuilds the conflict resolution and lookups the database already provides as hand-maintained maps, for data that changes live.

**Every wallet's stream open all the time.** A WebSocket per wallet held is a lot of idle sockets for a user who looks at one wallet at a time, and a stream opened later catches up from its own cursors. A wallet the user marks as kept available offline does hold its stream open, because nothing less guarantees the device holds the whole of it, and nothing is marked by default.

**A "go offline" button, which syncs everything once before the device disconnects.** It would leave the device complete at the moment it is pressed and behind again by the time it matters, and the user has to remember to press it. Keeping a wallet available offline is a standing choice instead: its stream stays open, so it is complete whenever the network goes away, and the user says once which wallets are worth that. A user who wants the button's effect for one wallet marks it, waits, and unmarks it.

**Each component holding streams while it is mounted.** The outgoing page unmounts before the incoming one mounts, so streams both need would close and reopen on every navigation, unless held for a grace period that keeps unneeded ones open too.

**An `approved` column on `planned_entries`**, which was the open question left to whoever implemented materialisation. A record stored under the identifier its occurrence derives already says that occurrence was validated, so a column saying so is a second answer to the same question, and two devices can make the two disagree — an entry marked approved whose record the user has since deleted, or a record whose entry never arrived. The table keeps nothing but which occurrence it names: the row exists when the user dismissed it, and the three states an occurrence can be in are read off what exists. `dismissed` went with it for the same reason, since the row is the dismissal.

**An `untouched` flag on a record a planned payment produced**, so that a device materialising an occurrence later could tell a generated record from one the user had since edited and decline to overwrite it. It cannot work: the device doing the writing is precisely the one that holds no row to read the flag from, and `stamp_op_time` overwrites whatever `op_time` a client picks on a local write, so a generated record cannot be made to lose to an edited one by ordering either. Writing only where nothing is stored under the identifier yet needs no column at all and gives the same answer — the first write wins and every later one leaves it alone.

**A record of every occurrence, written as the schedule produces them.** It is the obvious model and it is what makes the race above unanswerable: a device that has not heard what another validated passively regenerates it, and whichever regeneration syncs last is the one the user is left with. Nothing is written until someone acts, so every row that exists is a deliberate action and an ordinary `op_time` of now is always correct on it.

**Keeping the record that became a planned payment under the identifier the schedule would derive for it.** Making an existing record recurring would then line it up with the occurrence it falls on and need no dismissal. It would have to be stored under a new identifier, which is not an update but a delete and an insert — the record loses its links, its labels and everything another device has already said about it. The record keeps its own identifier and the occurrence it falls on is dismissed instead, so materialising does not write it a second time, and `occurrenceList` reads the record as that occurrence rather than as a skipped one beside it.

**A planned transfer as two planned payments, one per account.** A transfer is one intention and the two records it writes are halves of it, so two rows would have to be kept in step on every edit, and a device holding one without the other would show half a transfer in the plan. `planned` carries `to_account_id` and one amount instead, exactly as a record carries `transfer_id`: validating an occurrence writes both halves, under the `records` and `records:in` domains, and a transfer to or from outside the wallet leaves `to_account_id` null and has one half, which is the case a record already has.

**Expanding a recurrence rule in the device's own zone.** The expansion runs over wall clocks so that a monthly payment stays at 09:00 across a daylight saving change, and which wall clock that is depends on a zone. Taking it from the device makes two devices in different zones expand one rule to different instants, for every occurrence after a transition one of them has had and the other has not — and since the identifier an occurrence derives is computed from its instant, each device then writes its own record for what the user sees as one occurrence, which is exactly what the deterministic identifier exists to prevent. `planned.timezone` stores the zone the payment was created in, so every device reads the same schedule. Editing a planned payment leaves it alone: changing it would move every occurrence the schedule has, including the ones that already have records.

**Expanding in UTC instead**, which also makes every device agree and needs no column. It gives up the thing the wall-clock expansion was for: a payment created at 09:00 local time would move to 10:00 for half the year.

**A `kind` column saying whether a planned payment is income, an expense or a transfer.** The sign of `value` and the category's `transfers` key answer it already, the way they answer it for a record, and a third encoding is one more thing the schema cannot keep in agreement with the other two.

**The `rrule` package for expanding a recurrence rule.** It has no notion of a time zone and reads every date as a wall clock, so a start date had to be shifted into the zone on the way in and every occurrence shifted back out, and its range expansion treats both bounds as inclusive, which we filtered afterwards. `rrule-temporal` takes the zone as a `tzid` and the start date as a zoned instant, and hands back a `Temporal.ZonedDateTime` we read the instant off, so the conversions and the filter are gone and the zone handling is the library's rather than ours.

**Showing occurrences only up to the first one still to come.** It is the obvious window and it leaves the user with nothing to do the moment they validate that occurrence: the list reaches no further, so the next one appears only once time has passed. The walk goes on past any occurrence that already has a record or a dismissal instead, which keeps exactly one occurrence open however far ahead the user works.

**Computing each statistic with its own aggregate query.** It is what the sprint plan assumed and what the server would do: Postgres groups and sums better than we do, and nothing has to hold the period's rows in the page. The page needs around fourteen aggregates, though, and a live query is resubscribed whenever its getter reads something that changed, which tears the subscription views down and recreates them in the worker holding PGlite. A spike measured both: the first paint is a wash, while one tick of the filter costs 3–40 ms of pure functions against 131–348 ms of reopening fourteen live queries, at 5k to 50k records. Four queries narrow the rows and pure functions do the rest. The same measurement is why the records query takes six columns rather than the whole row — 25/97/243 ms against 45/180/477 ms at 5k/20k/50k records — and why the label links are a query of their own, gated on the tabs that read them, since they were about 40% of the narrowing cost.

**Caching a period's totals**, which is what `wallet-spa` did with its monthly aggregates. A cache has to be invalidated by every write, including the ones another device synchronises, and a wrong total is worse than a slow one. Nothing is stored: the figures are computed on every read, which the measurement above says is affordable.

**Plotly for the charts.** It draws more kinds of chart, and its interactions — zoom, pan, selecting a range — come for free. Chart.js covers everything the page draws, answers a click with the slice or the bar under it, which is all the drill-down needs, and updates a chart in place from new data. It is also about a tenth of Plotly's bundle, which matters for an app that ships its frontend inside the backend image, and it tree-shakes down to the controllers, elements and scales actually used.

**Removing the figures from the page while amounts are hidden.** It hides more, the way a fixed mask would for an amount, and it is the same argument answered the same way: the setting is about somebody seeing the screen, not about what the device may hold. A chart's value axis is drawn through a canvas blur filter and its tooltips are turned off, so the chart keeps its shape, its size and its colours, and the numbers come back the moment the setting does.

**An interface tooltip of our own, drawn in the DOM beside the canvas.** It would style like the rest of the app and could hold anything, including a link into a record. It is also a positioning problem solved badly by hand, and the only thing the page needs from a tooltip is the amount under the cursor, which Chart.js already draws on the canvas — where the blur rule applies to it without any more code.

**A route per tab**, which is how the rest of the app navigates. The tabs share one span, one filter and one set of queries, so each route would mount and tear all of that down to change which charts are drawn. The tab goes in the query string beside the filter instead, so the page is still its own permalink and switching tabs keeps the queries open. Only the tab on screen is mounted, which is what keeps the projections tab's planned payments unread until it is asked for.

**`BarcodeDetector` for scanning**, which the browser ships and which costs no bundle at all. Safari and Firefox do not have it, and a desktop Chrome on Linux answers that it exists while supporting no format, so every installation would need the fallback anyway. `zxing-wasm` is the decoder instead, and it is the only one: one code path reads a camera frame and a chosen photograph, differing in `tryHarder`, which is worth the time on a still photograph and too slow to run on every frame.

**Letting the decoder fetch its WebAssembly from jsDelivr**, which is what it does unless told otherwise. A self-hosted app has no reason to reach a CDN, an offline one cannot, and a strict `connect-src` would block it. The binary is bundled through Vite's `?url` import and `prepareZXingModule`'s `locateFile`, so it is served from our own origin; nothing is fetched until the first scan.

**A QR library that returns a canvas or a data URL.** `uqr` returns an SVG string with a `viewBox` and no size, so the page scales it to any width and it stays sharp on every screen, with no canvas to size against the device pixel ratio. Error correction is the middle level: a camera struggles more with small modules than with a damaged code, so the spare capacity goes into keeping the code small enough to scan off a phone screen.

**Verifying the scanned greeting inside the scanning modal.** `/greeting` already decodes a link, checks the fingerprint, recognises a peer we know and asks for a nickname. A scan navigates there with the fragment it read, so there is one verification path rather than two that can drift apart. The route is given as `{ path, hash }` rather than as one string, since a nickname containing `+`, `/` or `=` is percent-escaped in the fragment and a string route would unescape it back into separators.

**Letting a nickname be any length.** The nickname is the only part of a greeting link whose length the user picks, and a QR code holds a few thousand characters, so a long one makes a code too dense to scan and then refuses to render at all. `GREETING_NICKNAME_MAX_LENGTH` caps it at 64 characters, in the form that creates a link and in the one that accepts it.

**Offering only one of the two exports.** Either one alone is wrong for half of what the file is for. A file of whatever the modal happens to be narrowed to is not a backup, and a file of the whole wallet is not how a user carries one account or one year into another wallet. So the modal's tabs switch between them, and the filter and the span picker are on screen only for the filtered one: a control that is visible and narrows nothing says the file holds less than it does. Exporting all of it writes every row, an account, category, label or debt no record names included. The filtered one narrows the records first and lets every definition follow from them, so nothing in the file points at a row that is not in it, and nothing is in it that nothing points at.

**Writing a row the way the database holds it.** The file would carry `wallet_id` on every account, category, label and debt, and one empty array per part of the wallet the export holds nothing of. Neither says anything: every row of a file belongs to the one wallet the envelope names, and a part with no rows reads the same whether it is named as empty or left out. Both are dropped, which is most of a small file's bytes. The import points each row at the wallet it creates, and treats a part the file does not name as empty, so the file stays the only place the wallet's identity is written and the one it came from is still recorded.

**Offering the all-time span on the pages that show records too.** It is the one span whose range covers everything a wallet can hold, which is exactly what a backup wants and exactly what a page does not: the records page and the statistics page would load every row of the wallet to draw one screen. The picker takes a prop for it and only the export passes it, and `parseRecordFilter` reads a URL asking for it as the span a page starts on, so a link cannot ask a page for it either.

**Keeping a planned payment out of a file that holds no record of it.** It is what "narrow by the records, then write what they name" says on its own, and it loses exactly the thing a backup cannot recompute: an occurrence is a projection, so a schedule nobody has validated yet exists only as the planned payment itself. A planned payment with an occurrence inside the span is written whether or not any record of it is.

**Migrating an old file forward one version at a time**, the way a database migration chain does. Each released version keeps its own parser instead, answering directly with the shape the current app works in. A chain means every old version's step has to keep working against every later one, and the steps are written against shapes that no longer exist anywhere in the code; a parser is read against the current schema, which is the thing it has to produce.

**Reading the currency of an imported account out of the file.** budgetbakers points an account at a currency document of its own rather than naming a code, and a file that names none at all would leave the accounts with no answer. `wallets` carries a `currency` the user picks when creating the wallet, which an account the file gives no currency falls back to. The column was going to be needed anyway, for the reference currency the open questions below want for debts and for the overview, and it rides inside the wallet's encrypted `payload`, so the server knows nothing of it and needed no migration.

**Listing only the formats that work.** The modal names the eight apps we mean to read and do not yet, marked as coming, beside the two that do. A user whose app is on neither list then knows the file was not the problem and has a reason to ask for it, which is what the ticket link on an unrecognised file is for.

**Letting an imported planned payment's records keep the identifiers the file gave them.** A record of an occurrence is tied to that occurrence by `occurrenceId(planned.id, date, domain)`, and the planned payment is stored under a new identifier, so a copied record would derive from the old one and the occurrence would read as waiting with a record sitting beside it. Both the import and `forkWallet` re-derive the identifier from the new planned payment, and a record that no occurrence of the schedule accounts for keeps the fresh identifier it was given, which is what a record the user moved off its occurrence is.

---

## Known gaps and accepted costs

Things the design does not defend against, or pays for, on purpose. None of these is a bug.

**A planned payment that validates itself can be written twice over a conflicting edit.** Auto-validation waits for the device's first sync to complete, so a device that has just started does not write over what another device validated while it was away. What it does not cover is two devices online at once: one writes the occurrence's record, the other has not been delivered it yet and writes its own, and last-write-wins settles them. Both wrote the same values from the same planned payment, so the row they agree on is the right one — the cost is that an edit made to the first record in the seconds before the second arrives can be lost, as an ordinary concurrent edit.

**A forgotten password is unrecoverable.**

**A batch full of refused rows costs a few hundred savepoints.** `storeOrSplit` halves the rows on each refusal, so each refused row costs about two tries per halving, and a broken client sending 200 bad rows pays a few hundred. The cheap fix is for `readRows` to check the UUID shape, so Postgres never raises `22P02`, and for `protect` to collect the rows it can't fix into one error naming them, so halving only runs for database errors. Not now: step 4 of `engine-review.md` rewrites how a batch is applied and step 6 moves the wallet rules, so this would be rewritten twice.

**An edit dated after a version from a clock ahead can lose to it once dated again.** A local edit is dated a millisecond after the version it replaces, so editing a row another device stamped ahead of our clock gives a row dated ahead of our clock too. If the server refuses the edit as `out_of_range`, which it does only within about a millisecond of accepting the version it replaces, the engine dates the edit again with our clock, before that version. The server keeps its version under last-write-wins and the device keeps the edit, until either changes again.

**Rows of the user's stream wait for another session's rotation.** A row refused as `unavailable` holds its whole stream, so during another session's rotation of one wallet, edits to the user's other wallets and to known users wait up to 30 seconds per retry. Step 5 of `engine-review.md` replaces the lock state this would need.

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

**A tab that is frozen while it is not the leader leaves its live queries behind in the leader's database.** Dropping them needs a round trip that `pagehide` has no time for, and PGlite's own cleanup for a departing tab rolls its transaction back and releases its locks without touching them. What leaks is a few views and temporary tables per freeze, in a database that goes away with the leader itself.

**The scroll position is not written to the history entry when the page is unloaded.** `vue-router` saves it on every navigation the app makes, which is what back and forward restore, and a page restored from the back/forward cache keeps its scroll natively. What is lost is the position of the entry the user was on when they reloaded or closed the tab. It goes with declining the listener that saved it, above.

**Two devices merging categories in a chain lose track of where the records went.** One device merges a category into B while another, offline, merges B into C. The records the first device moved to B are never carried on to C, and B is deleted, so they name a category every query leaves out and show as an unknown one. There is nothing to follow: a deleted category records no destination, and adding one is a column. The records are still there, in a category the user can see is wrong and can set again by hand.

**A row that never opens stays in `sync_undecoded` for good** and is retried on every key change. It goes with its wallet, and on logout.

**On a device that holds nothing for a wallet yet, the first grant that verifies wins**, and the first copy of a row to arrive wins. A server installing a peer's key for someone else's wallet id makes every real row fail to open and the wallet appear empty — visible, which a covert adversary avoids.

**The local database doesn't guarantees integrity**, since the client schema has no constraints beyond primary keys. Nothing cascades on a local physical deletion, so forgetting a wallet deletes its tables' rows itself, and queries tolerate a row whose parent isn't stored. Uniqueness is the application's to keep.

**A client with write access can point a transfer link or parent category at a row that doesn't exist, or at one in another wallet.** Nothing is revealed: streams are scoped to their domain, so the row a link names is never delivered to anyone who couldn't already read it, and the write succeeds whether or not the target exists, so it can't probe for identifiers. Clients treat a link whose target they don't hold as absent.

**A device whose clock runs ahead stalls its uploads** until real time catches up with its stamps.

**Renaming a brand-new wallet between its upload and its claim is refused**, and the rename is dropped.

**A user holding a grant on someone else's wallet can't rewrite it** after changing their password, since its signature covers their old `PK_S` and only the owner can sign again. Those wallets stay unreadable until each owner verifies the new key and shares again.

**Once soft deleted rows are hard deleted**, a device offline all that time still holds the grant and the wallet locally. The server refuses its streams with `not_found`, and the client drops the grant as if the server had delivered it dropped. This tells a prober whether a wallet id exists, which says nothing.

**A fork holds what the device held when it forked.** Forking downloads the whole wallet first, so this only bites when the download can't happen or can't finish the job: access is already revoked, the key isn't held, the issuer is still to verify, a rotation is holding the wallet, the device is offline, a stream never caught up, or rows arrived that this device can't open. The user is told the fork may have holes and forks anyway if they want to. A wallet kept available offline is complete before they ever press the button. Deleted rows are left out either way, and so is a row whose required reference the device doesn't hold.

**Ownership is never transferred.** A shared wallet whose owner lost their password stays on the server and keeps working for the other holders, but nobody can share it further or rotate it. They can fork it.

**An export holds what this device holds.** The modal opens the wallet's stream and waits for it to catch up first, so the file is normally what the server has. When it cannot — offline, access revoked, a rotation holding the wallet, rows that arrived unopenable — the file is still written from what is stored here, because the user asked for a file and the one we can write beats none. The modal warns at the top when that happens, in the same words forking uses, so an incomplete backup is never a silent one. Forking has to ask before it starts, since it has no modal of its own until then; the export modal is already on screen, so it carries the warning rather than putting another dialog in front of it.

**budgetbakers' categories are matched by `envelopeId`, not by name.** The app names a category in the language the account was created in, and renames categories between versions (`Prêt, intérêts` became `Prêts, intérêts`), so matching by name filed a real French export's debt records under `Others`. Every category document carries the `envelopeId` of the budgetbakers category it stands for, which stays the same across languages and versions. The table of envelopes was read from the web app's JavaScript bundle, because the REST API and the MCP server need a Premium plan and the account's database only holds the categories it uses. Business envelopes and system envelopes such as Debt or Shopping list go under `Others`: we only ship the personal template, and a record is never dropped, so the user can move it.

**A changed budgetbakers category that only resembles one of ours becomes a subcategory.** Several envelopes map to one of our categories when we have no closer match, such as Kids, Jewels and Shopping's own envelope all going to `Shopping`. Renaming the shared category after one of them would mislabel the records of the others, and ignoring the change would lose what the user did, so the changed one gets a subcategory of its own under the shared category. A category the user created hangs under that subcategory when it fits in `MAX_CATEGORY_DEPTH`, and under the shared category otherwise. budgetbakers icon names are not in our icon set, so a new subcategory takes its parent's icon.

**A budgetbakers debt arrives without the remainder the file carries.** A debt here is worth what its records come to, so storing the file's own figure beside them would be a second answer to the same question. A debt whose records the file does not hold therefore arrives empty.

**wallet-spa's planned payments take the importing device's time zone.** wallet-spa computed occurrences in the browser's local time, so a payment due at noon in Zurich is due at 10:00 UTC in summer and 11:00 in winter. Expanded in UTC, 70 of the 184 occurrences in the one real export fall off the schedule, and in Europe/Zurich 5 do. The only user of wallet-spa imports from the zone it ran in, so the device's zone is the right one; anyone else gets occurrences shifted by their offset.

**wallet-spa's lost signs and links are guessed.** Its own budgetbakers import dropped the sign of every planned payment, so a planned payment takes the sign of its latest record, and without one it is income under `Income` and an expense elsewhere. The same import stored the first half of a transfer in the second half's `plannedId`, so a `plannedId` naming a record is read as the transfer's counterpart. wallet-spa never stored which occurrence a record validated, so each validated occurrence takes the record nearest its date; pairing in date order shifts every later pair as soon as one occurrence was validated without a record. An occurrence validated without a record shows as due again.

---

## Open questions

### Duplicate link rows

`planned_labels` and `record_labels` have pairs the server keeps unique. Two offline devices attaching the same label to the same record create two rows, and the server refuses whichever arrives second, which its device then drops from its outbox. With `uuidv5(record.id, "label:" + label.id)` both would be one row, the way a wallet's default categories were settled above.

### Rotation cost on large wallets

**Measured on the client**, with PGlite in Node on an Intel i7-9750H: queueing every record again, reading them back in batches and sealing them takes about 2 seconds for 10,000 records and 11 seconds for 50,000, making 5.5 and 28 MiB to upload. The rotating client downloads only the deleted rows and what changed since its cursor before that, and receives none of its upload back.

On the server, `protect` checks a batch's foreign keys with one query per referenced table rather than one per row and column. Neither side has been measured end to end since.

Open: what other users should see during the lock, beyond the home page saying its owner is rotating it.

### A debt whose records span currencies

A debt has no currency of its own: what it holds is the sum of its records, and each of those belongs to an account with its own currency. A debt whose records sit on accounts in different currencies is therefore summed as one number and shown in one of them, which is wrong.

Most likely candidate: convert all to a reference currency of the user's choice for displaying totals. Same will apply to the overview page.

### Where a widget's settings live

The overview's widgets are fixed today. The plan is for the user to choose which widgets the page shows, with each widget carrying its own settings — the accounts widget's sort order being the first of them. Open: whether those settings stay on the device, the way hiding amounts does, or follow the user, the way a sealed per-user row would.

A manual order is the case last-write-wins settles worst, so the cheap synchronised home — a sealed column on `wallets`, which `payload` absorbs with no server migration — is not enough on its own: a wallet is shared, so every holder would be handed whichever order was written last, and two devices reordering the same accounts do not merge, one simply wins and the loser's arrangement is gone rather than merely stale. A per-user home avoids the sharing half of that. Settling it belongs to designing the widget system.
