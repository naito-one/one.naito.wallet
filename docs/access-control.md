# Access control: verified, anonymous, shared, revocable, tamper-proof

This is the spec for wallet-sharing (see "Wallet" in `architecture.md`). It is peer-to-peer and self-service: there is no admin role, no org, and no server-side identity beyond a public key. Cross-reference: Trello card "Shared wallet [9h]".

## Constraints

**Verified**

1. The system must allow users to verify each other through an external secure channel.
2. That verification must persist in the system.
3. If a verified user's key material changes, verification must be re-established.

**Anonymous**

4. Access must not reveal any identifiable data beyond a user's public signing and encryption keys.

**Shared**

5. Decryption of data must be possible by all authorized users.
6. Encryption of new data for all authorized users must also be possible by all authorized users.
7. Sharing of existing data with new users must be possible.

**Revocable**

8. Unsharing must be possible: in practice, all _future_ additions/updates must be unreadable by revoked users. (Past data they already had access to is out of scope — see "Forward secrecy" in `security-whitepaper.md`.)

**Tamper-proof**

9. Stored verification data and access rights cannot be modified by a malicious actor with server access alone.

## Methods

### Stored signing & encryption public keys

Every registered user stores their encryption public key, their signing public key, and a signature of the encryption public key (made with the signing key). This underlies every other method below.

### Public signing-key hash & known users (Signal-style)

A user can share their signing public key hash via a QR code or a link carrying the hash in the URL fragment, alongside a customizable nickname. The receiving user can keep that nickname or set their own. A random salt is included and hashed alongside the key.

- The hash is used to query the full public key from the server.
- The received key is checked against the hash.
- The user ID, key signature, and (locally encrypted) nickname are stored in a list of known users.

This satisfies constraint 1 (in-person or secure-channel verification), 2 (persisted after validation), and 4 (identifiable data stays limited to keys, while still letting users attach a readable nickname). The salt satisfies 9 by preventing a precomputed rainbow-table swap of the public key server-side.

**Known threat — nickname spoofing**: an attacker with server access could swap which public key a given nickname/hash resolves to, tricking a user into granting access to the wrong (attacker-controlled) key. Mitigation: bind the nickname into the hash/signature domain — i.e. hash or sign over `nickname || public_key` (or otherwise make the nickname part of the authenticated data), not the raw key alone, so a server-side swap is detectable rather than silently resolving to a different identity under the same displayed name. This must be implemented before the sharing flow ships, not treated as a later hardening pass, since it is a direct authentication bypass on the "Verified" property.

### Systematic key verification

Before any action that relies on a user's public signing key, the known-user entry is re-fetched and its signature re-verified (keys are never cached/trusted long-term). A mismatch surfaces a warning and requires re-verification. Satisfies constraint 3.

### Access control table

When a user shares a domain (a wallet) with a known user, the system stores: user ID, domain ID, the time access was granted, and a signature over `domain_id || public_signing_key_signature || grant_time`.

Open questions carried over from the original notes, still unresolved and worth resolving before this ships:

- Should the key be signed directly, rather than signing a composite string?
- **Replay risk**: if access is revoked, could an attacker (with server access) re-insert the old access-grant row, since it still carries a valid signature? Data integrity of _deletions_ can't be cryptographically guaranteed against a server that can roll back rows. The mitigating factor: the owning user's key rotation on revoke (below) means even a replayed grant row doesn't restore access to _new_ data, only to whatever was encrypted before rotation (which the attacker already had, being the same server). Showing the sharer a confirmation list of "everyone who will have access after this rotation" closes the remaining gap where an attacker tries to trigger a second rotation to sneak back in.

### Symmetric encryption per domain

All data in a shareable domain (a wallet) is encrypted with a single random symmetric key `DOM_KEY`. For each user granted access, a deterministic symmetric key is derived from the shared secret between the sharer and that user (via their key-agreement keypairs), and is used to wrap `DOM_KEY` for that user. The owner wraps their own copy the same way, using a key derived from their own master key.

This satisfies 5 and 6 (any authorized user can unwrap the domain key and read/write), and 7 (sharing with a new user is just wrapping the existing domain key for them, no re-encryption of existing data required).

### Sharing flow

The process wallet owner Bob follows to share wallet `W` with Alice, who is already registered with the service but not otherwise known to Bob. The service holds no identifiable link between them until they establish one directly (constraint 4, Anonymous).

1. **Alice generates a greeting link.** From her own client, Alice creates a link (or QR code) carrying a nickname `x` of her choosing and the hash of her public key, `hPK_a = cHASH(PK_a)`, plus a random salt (see "Public signing-key hash & known users" above).
2. **Alice shares the link with Bob**, out of band, through a channel they both trust (in person, a call, a messaging app they already trust — constraint 1).
3. **Bob opens the link while wallet `W` is open/selected.** This single action does two things: it registers Alice as a known user (the hash is used to fetch and verify `PK_a`; her nickname and the key's signature are stored locally — "Public signing-key hash & known users"), and it grants her access to `W`.
4. **Bob derives a shared secret and wraps the wallet key.** This is what closes the original spec's open question ("sign secret and public encryption key... validate its fingerprint through secure channel"): the fingerprint validation already happened in step 3, directly from the hash Alice provided, not from a server-asserted identity. Using `Encap(SK_bob, PK_bob, PK_a)` (see the whitepaper's Notation), Bob derives a shared secret and an encapsulation ciphertext. He wraps `W`'s domain key as `ENC_DOM_KEY = SymEnc(KDF(SECRET), DOM_KEY)` and uploads `(wallet_id, alice_id, cipher, ENC_DOM_KEY, METHOD)` to the access control table above (`METHOD` records which key-agreement/hash/encryption algorithms were used, for crypto-agility).
5. **Alice receives access.** Per the sync engine's live push (`architecture.md`), Alice's client is notified of the new access-control row on her next connection (or immediately, if already connected). She re-fetches and re-verifies Bob's public key against her own stored hash of it (per "Systematic key verification" — trust is re-derived each time, never cached indefinitely), uses `Decap(SK_alice, cipher)` to recover the same shared secret, unwraps `DOM_KEY`, and can now read and write wallet `W`.

Once established, the same known-user relationship is reusable: sharing any _future_ wallet between Bob and Alice only repeats steps 4–5 (wrapping that wallet's key for her), not the greeting-link exchange.

TODO: known users must be stored, and their known data must be signed using our signing key, so we ourselves can verify integrity when fetching it later. This is where that concern for "attacker swapping username" comes into play, and the solution being to sign the username with the rest. Probably also want to encrypt the username so only we can read it.
TODO: refactor the docs based on this at some point.

### Key rotation on revoke

Revoking access is **not** just deleting the access-rights row — under the honest-but-curious threat model, a revoked user (or an attacker with server access) could already have a copy of the encrypted data and, if they remember `DOM_KEY`, could still decrypt it regardless of what the access table says.

So revocation means: rotate the domain key, re-encrypt all data in that domain under the new key, and re-run the wrapping routine above for every _remaining_ authorized user.

To keep this safe under concurrent sync:

- The owner sets a "rotation in progress" flag on the domain before starting. While set, no client may sync local changes into that domain (prevents a race where a client writes under the old key mid-rotation).
- The flag is cleared once rotation completes.
- On (re)connect, every client re-queries the domain's current access rights and current key wrapping, so no one can be stuck decrypting with a stale key.
- If access rights change while a client is connected, they receive the update live (this falls out naturally from the sync engine's push mechanism in `architecture.md`).
