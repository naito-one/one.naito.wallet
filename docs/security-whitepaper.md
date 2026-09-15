# Naito Wallet: End-to-End Encrypted Personal Finance

**Version 0.8 (draft).** Changelog in Appendix A.

## Abstract

Personal finance applications hold an unusually complete picture of a person's life: where they live, what they buy, who they pay, when their habits change. The prevailing model for such applications is that the operator holds this data in readable form and asks to be trusted with it. We present the cryptographic design of Naito Wallet, a local-first, end-to-end encrypted personal finance application in which the operator holds only ciphertext, learns nothing that links a user account to a person, and cannot read data even by modifying its own server code.

We describe how a user's keys are derived, how records are encrypted, how users verify each other's identity out of band, and how a wallet is shared with and revoked from another user. We use hybrid post-quantum primitives throughout, so that data harvested today is not decryptable by a future quantum adversary. We are explicit about what this design does not provide — forward secrecy and write integrity are outside its reach — and about the deliberate simplifications our threat model makes possible, including the absence of both password recovery and second-factor authentication.

## 1. Introduction

Naito Wallet is a personal finance application: accounts, transaction records, categories, labels, debts and planned payments, organised into wallets. It is local-first — the authoritative copy of a user's data lives on their own device in an embedded Postgres instance, and the server exists to synchronise that copy between a user's devices and, when they choose, with other users.

This paper concerns the cryptographic design that makes such synchronisation possible without the server learning anything. It does not describe the application's features, its data model, or its synchronisation protocol beyond what is necessary; those are covered in `architecture.md`. The reasoning behind individual choices, the alternatives that were rejected, and the questions still open are recorded separately in `decisions.md`, so that this document can describe the design as it stands rather than the path taken to it.

The design draws on several existing systems. Its user account model and the decision to derive long-term keys from the password follow from an analysis of CryptPad and Filen. Its out-of-band identity verification follows Signal's model of exchanging a key fingerprint over a channel the server does not control. Its approach to subscription without identity follows Mullvad. Its choice of hybrid post-quantum primitives follows Signal's PQXDH work. Where we depart from these systems, we say so and explain why.

### 1.1 Execution environments

The client is a web application, delivered over HTTPS and running in a browser on desktop and mobile, with native mobile packaging planned. All cryptographic operations execute on the client. The server is a TypeScript service backed by Postgres; it is self-hostable, and the hosted instance is not privileged relative to a self-hosted one.

This environment is the source of the design's most significant residual risk, discussed in Section 10: a web application is delivered by the same party that operates the server, and code delivery is not something cryptography inside that code can protect.

## 2. Threat model

### 2.1 Adversarial capabilities

We assume an adversary who has **full control of the server**: complete read access to the database, the ability to observe all network traffic reaching it, and the ability to modify the server's own source code. This covers the operator acting in bad faith, an attacker who has compromised the operator's infrastructure, and a state actor compelling the operator's cooperation. These are not distinguished, because to the client they are identical.

We further assume the adversary is **covert**: it wants the data, and it wants to keep getting the data, so it prefers to remain undetected. In particular it does not delete or corrupt data or otherwise degrade the service, because doing so would reveal its presence and end its access. This is not an assumption of honesty — the adversary actively modifies server code in pursuit of plaintext — but of self-interest. It resembles the covert-adversary model of the secure computation literature, where a party may deviate arbitrarily from the protocol but is deterred by the risk of being caught.

This distinction matters because it determines which properties are worth engineering. Confidentiality must hold against an adversary that has everything and does anything. Availability and data integrity cannot be defended cryptographically against such an adversary at all — it can always drop a row — so they are defended operationally, and by the fact that every one of the users' own devices holds a complete copy of their data.

We assume users who wish to share a wallet have access to an existing secure channel — a conversation in person, a call, a messaging application they already trust — for the initial verification of each other's identity. Without such a channel, no scheme can distinguish a genuine peer from the server impersonating one.

### 2.2 Desired properties

The design aims at the following Security Properties (SPs). The list is numbered for reference and does not imply ranking.

**SP 1 — End-to-end encryption of all user data.** Everything a user enters — amounts, dates, payees, descriptions, names of accounts and categories — is encrypted on the client before it leaves the device, and is readable only by users the owner has authorised.

**SP 2 — User anonymity.** The service holds no data linking a user account to a real person: no email address, no phone number, no name, no IP address logs. A username is a random, system-assigned identifier with no meaning outside the system.

**SP 3 — Verified identities.** Two users can verify each other over an external secure channel, and that verification persists in the system, so it need not be repeated for every subsequent interaction.

**SP 4 — Shared access.** Every user authorised on a wallet can decrypt its existing data and encrypt new data that all other authorised users can read.

**SP 5 — Revocable access.** After a user's access is revoked, they cannot read anything written to that wallet subsequently, and cannot recover the current contents from a database copy obtained afterwards.

**SP 6 — Tamper-evident key material.** A server that substitutes a public key, alters a verification record, or modifies an access grant cannot do so silently: the substitution is detectable by the client.

**SP 7 — Post-quantum confidentiality.** Data captured today remains confidential against an adversary who later gains a cryptographically relevant quantum computer — the "harvest now, decrypt later" threat. Key agreement and signatures are hybrid, so a break in either the post-quantum or the classical component alone is not sufficient.

**SP 8 — Post-compromise security.** After a password compromise has been remediated by rotating the affected keys, data written subsequently is confidential again, including against an adversary holding a database copy taken after the rotation.

### 2.3 Properties explicitly not provided

Being clear about what is out of reach is as important as claiming what is in it.

**Forward secrecy is not achieved and is not achievable here.** A client must be able to reconstruct a wallet's entire history offline, so there is no ratcheting of per-record keys as in a messaging protocol: the keys that decrypt old data must remain derivable. An adversary holding a database copy who later obtains the corresponding password can decrypt the data in that copy. Frequent key rotation bounds this — see `decisions.md` — but does not eliminate it.

**Write integrity is not guaranteed against a compromised server.** An adversary controlling the server can drop, reorder, roll back, or refuse writes. It cannot forge readable content, because it cannot encrypt under a key it does not have, and it cannot alter the routing metadata of an existing row undetectably (Section 6.3) — but it can withhold. The read/write distinction described in Section 8.2 is enforced by the server and is therefore not a cryptographic guarantee.

**Availability and durability are not cryptographic properties.** They rest on every client holding a full local copy, and on an operational recovery strategy that is still being decided (`decisions.md`).

**Metadata is not hidden.** Identifiers, the relationships between rows, and the timing of every change are stored in plaintext, so the server sees the complete shape of a user's data: how many wallets they have, how many accounts and records each holds, which records belong to which account and category, and when any of it last changed. It sees none of the content. Section 6.2 states exactly what is exposed and why this trade was made.

**Which accounts exist is not hidden.** A salt lookup for an unknown username, and a published-keys lookup for an unknown user id, answer that no such account exists (Sections 5.3 and 7.1), as the synchronisation engine does for a wallet id that no longer exists. Nor is timing equalised: a login for an unknown username skips `sHASH`, so it is answered faster. We accept both. Usernames and identifiers are random and meaningless (Sections 5.6 and 6.2), so learning that one exists reveals nothing about a person, and the adversary this design is built against holds the database which always answers these questions.

## 3. Client–server communication

All traffic uses TLS. TLS authenticates the server to the client and protects against network adversaries, but it is not part of the security argument against the server itself: every property in Section 2.2 holds even if TLS is terminated by the adversary, because the payloads it carries are already encrypted.

Synchronisation uses a single bidirectional WebSocket per table, opened after authentication. On connect the client names the table and the domain (a wallet) it wants; the server verifies the user's access to that domain before any row is read or written, and streams changes in both directions for as long as the connection is held. The protocol is described in `architecture.md`; from the perspective of this paper it is a transport that moves opaque rows.

## 4. Notation

Crypto-agility — the ability to substitute a different algorithm for each primitive — is a design goal. It serves portability across execution environments, allows trading performance against security for a given deployment, and allows a primitive to be replaced if it is broken without redesigning the system. Every stored ciphertext and key record therefore carries a `cipherSuite` identifier naming the primitives used to produce it, so a database may contain records made under several suites simultaneously and a rotation to a new suite can be gradual. This applies on a sealed row (Section 6.3), on a `wallet_access` grant (Section 8.1), and on a `users` account (Section 5.2).

A `cipherSuite` names every suite needed to open, unwrap or re-derive what it labels, and nothing else. Where that is more than one, their names are joined with `_` in the order the operations are applied; no individual suite's name contains `_`, so the components are recovered by position.

| Carried by                            | Format             | Example                                           | Covers                                                                                                                                                                                        |
| ------------------------------------- | ------------------ | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a sealed row (Section 6.3)            | `SymEnc`           | `xchacha20poly1305`                               | The payload. Its key is a random domain key, or the known-user key the owner's account suite covers, so it needs no suite of its own                                                          |
| a `users` account (Section 5.2)       | `KDF_KGenE_KGenS`  | `scrypt_ml-kem1024-p521-qsf_ml-dsa87-p521-concat` | Every key derived from the password (Section 5.1), the known-user key included, every signature the account makes, and every encapsulation to it                                              |
| a `wallet_access` grant (Section 8.1) | `KGenE_KDF_SymEnc` | `ml-kem1024-p521-qsf_scrypt_xchacha20poly1305`    | The wrapped domain key (Section 6.1). `KGenE` is the grantee's, the suite their `PK_E` was generated under. The grant's signature is verified under the granter's account suite, not this one |

The following are the v1 defaults.

- `PRG(L)` — the platform's cryptographically secure pseudo-random generator, returning `L` bytes.
- `KDF(x, salt, L)` — key derivation, returning `L` bytes. **scrypt** ([RFC 7914](https://datatracker.ietf.org/doc/html/rfc7914)) with `N = 2^16`, `r = 8`, `p = 1`.
- `sHASH(x)` — server-side password hashing. **Argon2id** ([RFC 9106](https://datatracker.ietf.org/doc/html/rfc9106)), applied by the server to the value it receives at login, with its own salt.
- `HASH(x)` — server-side fast hashing, for an input that is already high-entropy and needs no stretching. **SHA-256** ([FIPS 180-4](https://csrc.nist.gov/pubs/fips/180-4/upd1/final)).
- `SymEnc(K, m, ad)` / `SymDec(K, c, ad)` — authenticated symmetric encryption with associated data. **XChaCha20-Poly1305** ([RFC 8439](https://datatracker.ietf.org/doc/html/rfc8439), [draft-irtf-cfrg-xchacha](https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha-03)), with a fresh 192-bit nonce drawn from `PRG` for every operation and prepended to the ciphertext.
- `KGenE(seed) → (PK_E, SK_E)` — key encapsulation keypair. **ML-KEM-1024 / P-521**, in the QSF hybrid construction of [draft-irtf-cfrg-concrete-hybrid-kems](https://cfrg.github.io/draft-irtf-cfrg-concrete-hybrid-kems/draft-irtf-cfrg-concrete-hybrid-kems.html).
- `KGenS(seed) → (PK_S, SK_S)` — signing keypair. **Hybrid ML-DSA-87 / P-521**, combining the post-quantum signature with a classical elliptic-curve signature so that forgery requires breaking both.
- `Encap(PK_E) → (secret, cipher)` — encapsulation of a fresh shared secret to the holder of `PK_E`, producing the secret and the ciphertext that transmits it.
- `Decap(SK_E, cipher) → secret` — recovery of that shared secret.
- `Sign(m, SK_S) → sig` and `Verify(sig, m, PK_S) → bool`.
- `x || y` denotes concatenation; `x[i..j]` denotes bytes `i` through `j` inclusive.

A KEM provides no assurance of who produced a ciphertext, so encapsulation is always paired with a signature where the identity of the sender matters. This is why every user holds two keypairs rather than one.

## 5. User accounts

### 5.1 Key derivation

A user's entire cryptographic identity is derived from their password and a random salt unique to them. Nothing that could reconstruct it is stored on the server.

```
K   = KDF(password, salt, 128)
MK  = K[0..63]        // master key
AK  = K[64..127]      // authentication key

(PK_E, SK_E) = KGenE( KDF(MK || "encryption-pair", salt, 32) )
(PK_S, SK_S) = KGenS( KDF(MK || "signing-pair",    salt, 32) )
```

The master key and the authentication key are disjoint halves of one derivation, so learning `AK` — which the server necessarily sees at login — reveals nothing about `MK`. The two keypairs are separated by a domain string mixed into their seeds, so that neither can be derived from the other.

Deriving the long-term keypairs from the password, rather than generating them randomly and storing them wrapped under a password-derived key, means there is no key material on the server to attack offline. It also means a password change is necessarily a key change. The full argument, and the comparison with CryptPad's and Filen's approaches, is in `decisions.md`.

### 5.2 Registration

The client generates `salt = PRG(32)`, derives the values above, and sends to the server:

- the username, a random human-readable identifier the client generates (the user may not choose it — see Section 5.6);
- `salt`;
- `AK`;
- `PK_E` and `PK_S`;
- `Sign(PK_E, SK_S)`, the user's own signature over their encryption public key;
- `cipherSuite`, naming the `KDF` everything above was derived with and the `KGenE` and `KGenS` suites `PK_E` and `PK_S` were generated under (Section 4).

The server stores the username, the salt, the two public keys, the signature and `cipherSuite` as given, and stores `sHASH(AK)` rather than `AK` itself, so that a database dump does not yield a value that can be replayed to log in.

The self-signature is what makes `PK_E` trustworthy to anyone who has verified `PK_S`. It reduces the problem of trusting a user's keys to the problem of trusting a single signing key, which is what Section 7 verifies out of band.

### 5.3 Login

The client sends the username; the server returns the corresponding salt and the account's `cipherSuite`, since both are needed before anything can be derived. For an unknown username it answers that no such account exists (Section 2.3).

The client refuses a `cipherSuite` whose `KDF` is not fit to stretch a password. The server chooses what that name says, and without this check could name a fast `KDF` and receive an `AK` from which the password is far cheaper to grind.

The client derives `MK` and `AK` as above and sends `AK`. The server compares `sHASH(AK)` against the stored value and, on success, issues a session token `token = PRG(32)`. `MK` never leaves the device. The server stores only `HASH(token)`, so like `sHASH(AK)` it cannot be replayed from a database dump. A fast hash suffices here because the token, unlike a password, is uniformly random and cannot be guessed.

### 5.4 Password rotation

A logged-in user can change their password. Because the keypairs are derived from it, this necessarily replaces them. A password change also means the old password may be compromised, and the attacker could then derive the old `SK_E` and unwrap every domain key the user holds. So a password change rotates the domain key of every wallet the user owns as well. Everything wrapped, signed or sealed under the old key material must be redone:

1. Derive the new `salt'`, `MK'`, `AK'`, `(PK_E', SK_E')`, `(PK_S', SK_S')`, under the current account suite (Section 4).
2. Rotate the domain key of every wallet the user owns (Section 8.2), by the procedure in Section 8.3: re-encrypt its rows under a new domain key, and wrap that key for `PK_E'` and for every other remaining user.
3. Sign every new grant with `SK_S'` (Section 8.1).
4. Re-encrypt the known-users list under the new material (Section 7.3).
5. Send the current `AK`, proving the current password, with `salt'`, `AK'`, `PK_E'`, `PK_S'`, `Sign(PK_E', SK_S')`, the new `cipherSuite`, the new grants and the re-encrypted known-users list. The server replaces the account's values and stores those rows in one transaction, so a failure cannot leave the user's wallets wrapped for keys they no longer have. It then ends every other session of the user, since those devices hold the old keys.

Step 3 is what makes rotation visible to a user's peers: a grant signed under `SK_S'` no longer verifies against the signing key their known-users entry recorded (Section 8.1), and their next re-verification (Section 7.4) finds that key changed, so either way they are asked to verify the new fingerprint out of band. This is intentional. A signing key change is indistinguishable, to a peer, from the server substituting a key, and must therefore be treated as requiring re-verification.

A grant the user holds on a wallet someone else owns cannot be carried over. Its signature covers the user's old `PK_S`, so it no longer verifies, and only the owner can sign a new one — once they have verified the new fingerprint, as above. Until then, that wallet is unreadable to the user, who can fork their local copy in the meantime (Section 8.2). When the owner shares it again, they rotate its domain key too (Section 8.3), since the old `SK_E` still unwraps the old grant.

### 5.5 No password recovery

If a user forgets their password and is not logged in anywhere, their data is permanently unrecoverable. There is no reset, no recovery code, no administrator who can intervene.

This follows directly from the design rather than being a gap in it. The keys are a deterministic function of the password; the server holds nothing that could reconstruct them; and there is no privileged role in the system that could be given the power to help, because such a role would by construction be able to read user data and would become the adversary's target. The alternative designs that appear to avoid this — storing the keypair wrapped under the password — have exactly the same outcome when the password is lost, while adding an offline attack target. See `decisions.md`.

The practical consequence is that the password must be stored the way any irreplaceable secret or recovery phrase is stored: in a password manager, alongside the username.

### 5.6 No second factor, and why the username is random

Second-factor authentication protects the login endpoint. Under this threat model, the adversary does not need the login endpoint: it controls the server and therefore already holds every byte the endpoint would return. An attacker who has the password can decrypt a database copy without ever authenticating. Adding a second factor would therefore not protect any data, while requiring either a phone number or a device binding — both of which are exactly the identifying data SP 2 exists to avoid holding.

For the same reason the username is not a security parameter and is not chosen by the user. It is a random, human-readable identifier: unique, meaningless, and expected to be stored with the password. A self-chosen username is precisely the link to a real person that SP 2 rules out, and a guessable one adds nothing when the password is already required to be strong. Because usernames are random, storing them in plaintext costs nothing: they identify no one.

## 6. Data encryption

### 6.1 The wallet as encryption domain

A **wallet** is the unit of sharing and the unit of encryption. Every wallet `W` has a single symmetric domain key `DOM_KEY_W = PRG(32)`, generated on the creating client, and every record in that wallet — accounts, transaction records, categories, labels, debts, planned payments — is encrypted under it.

One key per wallet rather than one per record is a deliberate simplification. With XChaCha20-Poly1305's 192-bit nonce drawn at random for every operation, the probability of a nonce collision remains negligible far beyond any realistic number of records under a single key, so per-record keys would buy no confidentiality while multiplying key-wrapping work and storage by the number of rows. It also makes sharing tractable: granting access to a wallet is a single key-wrapping operation regardless of how much data it contains.

The domain key is never stored unwrapped. For each user `U` authorised on `W`, the system stores a wrapped copy produced by encapsulating to that user's encryption public key:

```
(secret, cipher) = Encap(PK_E_U)
K_wrap           = KDF(secret, salt_W, 32)
ENC_DOM_KEY      = SymEnc(K_wrap, DOM_KEY_W)
```

`Encap` and `Decap` bind `cipher` to `U`'s keypair, not to `W`: the same `PK_E_U` receives every wallet `U` is authorised on, so nothing in the KEM step distinguishes one of `U`'s wraps from another. `salt_W`, `W`'s own identifier, supplies that missing binding.

Without it, a server could swap the `(cipher, ENC_DOM_KEY)` pair between two of `U`'s own grants. `Decap` would succeed either way, since both target the same keypair, and `U` would recover a genuine domain key — just the wrong wallet's. If the wallet the swapped-in pair actually belongs to happens to hold no records yet, there is nothing for that wrong key to fail against: `U` would go on encrypting new records under it, silently handing them to whoever else holds that other wallet.

The owner's own copy is produced by the same routine against their own public key, so there is exactly one code path for wrapping and one for unwrapping, whether the recipient is oneself or a peer.

### 6.2 Plaintext metadata

Identifiers and synchronisation metadata are stored in plaintext, because the server must be able to act on them:

| Column        | Why the server needs it                                                                                 |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| `id`          | Row identity, for upsert and deduplication                                                              |
| foreign keys  | Referential integrity and cascading deletion, enforced server-side as in an ordinary schema             |
| `op_time`     | Last-write-wins ordering                                                                                |
| `deleted`     | Soft deletion, so a deletion propagates as an ordinary update                                           |
| `cipherSuite` | Names the suite the payload was sealed under, which has to be known before it can be opened (Section 4) |

Every identifier is a random UUIDv4 and means nothing outside the database. UUIDv4 rather than UUIDv7 specifically because a v7 identifier embeds its creation time, which would leak activity timing that the encryption is otherwise hiding.

Everything else is encrypted: every value the user typed, every amount, every date, every name, colour and description. What the server holds is therefore the _shape_ of a wallet without any of its content — that some number of records exist, that they hang off some number of accounts under some number of categories, and when each last changed.

Leaving foreign keys readable is a deliberate trade. It concedes the relational graph, which is real metadata: an observer can count a user's accounts, see how many records each holds, and watch that distribution change over time. In exchange the server remains an ordinary relational database that enforces its own integrity — foreign key constraints and cascading deletes work as written, rather than becoming the client's problem to maintain across devices that may be offline and disagreeing. Given that the server already learns row counts and change timing from the routing metadata it cannot do without, hiding the edges between rows would buy a modest amount of privacy for a substantial loss of integrity.

### 6.3 Row encryption

All encrypted columns of a row are serialised together and encrypted as a single payload rather than field by field. A single payload avoids repeating a 24-byte nonce and 16-byte tag for every column, and does not leak the individual field lengths or which optional fields are absent.

Every plaintext column of the row is bound to the payload as associated data:

```
ad      = id || foreign keys || cipherSuite || op_time || deleted
payload = SymEnc(DOM_KEY_W, serialise(encrypted columns), ad)
```

Because the AEAD tag covers `ad`, a server that alters any plaintext column of an existing row — re-parenting a record onto a different account, moving a payload to another wallet, backdating or postdating `op_time` to manipulate conflict resolution, or flipping the deletion flag — produces a row that fails to decrypt. It cannot make such a change silently.

This is what limits the cost of leaving the relational graph readable. The server can _observe_ the edges between rows, but it cannot _rewrite_ them undetectably. It is also what gives SP 6 its force over synchronisation metadata as well as over key material: the alteration is detected, though it cannot be prevented.

## 7. Identity

The server asserts that a given username has given public keys. Under this threat model that assertion is worthless on its own: a server that wants to read a shared wallet need only answer a sharing request with its own public key. Every trust relationship therefore begins with a verification the server cannot influence.

### 7.1 Published keys

Each registered user has, stored server-side and readable by anyone: their signing public key `PK_S`, their encryption public key `PK_E`, and `Sign(PK_E, SK_S)`. The signing key is the root of trust. Once a peer has been convinced of `PK_S` by the out-of-band verification below, the signature proves `PK_E` belongs to the same person, and no further out-of-band step is needed to encrypt to them.

### 7.2 Greeting links and fingerprint verification

Alice, who wants Bob to share a wallet with her, generates a **greeting link** from her client. It carries, in the URL fragment so that it is never transmitted to a server:

- her user id, which is what Bob's client uses to look her published keys up;
- a nickname `x` of her choosing, which Bob's client will suggest as the local label for her;
- `salt_g = PRG(32)`;
- the fingerprint `h = KDF(user_id_alice || PK_S_alice || x, salt_g, 30)`;
- the name of the `KDF` suite `h` was derived with, so the default can change without invalidating links already sent.

She conveys the link — as a link, or as the QR code her client renders from it — to Bob over a channel they both trust: in person, a call, or a messaging application they already rely on.

**Conveying the link over that channel is the out-of-band verification.** There is no subsequent step in which the two of them read values to each other and compare. The trusted channel carries the fingerprint itself, so a link that arrives intact has already established what a comparison would have established.

Bob's client fetches Alice's published keys by the user id in the link, recomputes `h` over what came back, and compares. A server that returns anything other than what Alice published — a key of its own, or another user's genuine key — produces a mismatch, and the client refuses to proceed. The user id is bound into the fingerprint alongside the key so that a fingerprint is only ever valid for the user it was issued for.

The salt prevents an attacker from pre-computing a public key that will collide for a known nickname and user id.

### 7.3 The known-users list

Once verified, a peer is recorded so that the verification need not be repeated. Each entry holds the peer's user id, the signing public key `PK_S` and account `cipherSuite` they were verified with, the nickname, the date of verification, and a version. The fingerprint `h` is not kept: every later check compares the recorded key itself.

The first entry for a peer is version 1. When the user verifies a new key for a peer they already know, the new entry takes the next version and the old one is deleted. An entry holds no link to the one it replaced.

The list synchronises through the server like any other data, so a user's verified relationships survive onto a new device — necessary in a local-first application where a device may be replaced. It is encrypted under a key derived from the owner's master key, so only they can read it, with the entry's row identity and the owner's user id bound in as associated data.

Since the entry is sealed with an AEAD under a key nobody else holds, the tag already provides exactly the tamper-evidence a self-signature would: any modification by the server prevents decryption. A separate signature over the same content would be redundant, and is not used.

What the AEAD does not prevent is the server withholding an entry, or serving an older but genuinely authored version of one. That is the attack Section 7.4 addresses, and it is the reason the version and the verification date are part of the entry rather than incidental to it.

### 7.4 Systematic re-verification

Before any operation that depends on a peer's identity — sharing a wallet with them, or rewrapping a domain key for them during rotation — the client re-fetches their published keys, compares `PK_S` and the account's `cipherSuite` byte for byte with those the known-users entry recorded, and re-verifies `Sign(PK_E, SK_S)`. A grant the peer issued is verified against the recorded `PK_S` directly (Section 8.1), which is the same check without the fetch.

A mismatch means either that the peer rotated their password, or that the server is substituting keys. These are indistinguishable from the outside, so the client treats them identically: it warns, and requires the user to verify the new fingerprint out of band before continuing. This is what satisfies the requirement that a change in a verified user's key material forces renewed verification.

**Stale keys are the harder case.** Verifying a key is, by design, a decision to trust it indefinitely. There is no expiry and no revocation list, because either would require an authority this architecture deliberately does not have. A key therefore remains trusted long after the peer has stopped using it.

This matters precisely when a peer's password is compromised and they rotate in response. Their old keys are exactly the ones the attacker holds, so the attacker's interest is in keeping those keys in circulation: when Bob comes to verify Alice's new fingerprint, the server offers him the old entry he already verified. Nothing cryptographic separates the two. Both are keys Alice genuinely published and signed, and the nickname is almost certainly unchanged, so the familiar name is no signal at all.

The defence is presentational rather than cryptographic. Each known-users entry records its version and the date its key was verified, and the client surfaces both wherever the entry is used rather than burying them. The date alone is a weak signal: if the attacker waits a few months after the re-verification, the old entry and the new one both read as verified some months ago, and nobody remembers the exact day. The version is a small number the user can remember. The AEAD covers it, so a replayed entry still carries the version it was written with: an entry reading version 1 for a peer the user has already re-verified is visibly an old one. Where two entries for the same peer are present, the client uses the one with the higher version. This still relies on the user remembering the version, and is not foolproof.

## 8. Sharing and access control

### 8.1 Granting access

Bob, who owns wallet `W`, grants Alice access to it. Each of them must have verified the other as in Section 7: Bob to know which key to encrypt to, Alice to know whose signature she is accepting. A greeting link only runs one way, so they exchange one each.

1. Bob's client re-verifies Alice's keys (Section 7.4).
2. It computes `(secret, cipher) = Encap(PK_E_alice)` and wraps the domain key as in Section 6.1, yielding `ENC_DOM_KEY`.
3. It uploads an access grant: `(wallet_id, user_id, cipher, ENC_DOM_KEY, access_level, granted_at, cipherSuite, sig)`, where `cipherSuite` names the `KGenE`, `KDF` and `SymEnc` suites the domain key was wrapped under (Section 4), `KGenE` being the one Alice's account names, and

   ```
   sig = Sign(wallet_id || user_id || PK_S_alice || access_level || granted_at, SK_S_bob)
   ```

4. Alice's client is notified of the new grant on its next connection, or immediately if it is already connected. It verifies `sig` against the signing key and under the `KGenS` her known-users entry for Bob recorded, recovers the shared secret with `Decap(SK_E_alice, cipher)`, unwraps `DOM_KEY_W`, and can read the wallet. A grant from someone Alice has not verified stays unreadable until she does.

The signature binds the grant to Alice's _signing key_, not merely to her user id. A server that swapped which user an id refers to, or that altered the access level, would invalidate the signature.

Once Bob and Alice have verified each other, sharing any further wallet repeats only steps 1–4 and never the out-of-band exchange.

### 8.2 Read and write access

`access_level` is stored in plaintext and is the one access decision the server makes: the synchronisation engine rejects writes to a wallet from a user whose grant is read-only. Issuing a grant on a wallet counts as writing to it, so a read-only user cannot hand anyone access, of either level.

Only a wallet's owner, the user who created it, issues grants on it. A user with write access writes to its data but does not share it further. The server enforces only the write check above, so a holder who bypasses the client can still issue a grant. Such a grant does not survive the next rotation: the owner rewraps the new domain key only in the grants they issued (Section 8.3), so it stays under the old key and opens nothing.

When the owner leaves a wallet, the wallet and every grant on it are soft deleted, like any other deletion (Section 6.2). For every other holder this is the same as having their access revoked: their device still holds a decrypted copy, which they can delete or fork.

A user can fork any wallet they hold, their own included, at any time. Their client uploads its copy as a new wallet, under new identifiers and a new domain key, owned by them and shared with no one. This is also how a wallet locked for good by an unfinished rotation (Section 8.3) is recovered: anyone it was shared with forks it, and can then share the fork back with the original owner. The original owner themselves could fork it from another device holding a decrypted copy.

This is server-enforced and not cryptographic. An adversary controlling the server can disregard it, and a read-only user who holds the domain key can produce a validly encrypted row that other clients will decrypt without complaint. We accept this, for a reason specific to this threat model: write integrity is already unattainable against an adversary that controls the server (Section 2.3), since it can delete, roll back or refuse any row regardless of who signed it. A cryptographic write-permission scheme would add a second keypair per wallet and a signature on every row to defend a property the system does not otherwise have. Confidentiality — the property this design does provide — is unaffected either way: a read-only user is a user who has been given the ability to read.

The distinction is therefore honest as a feature and not offered as a defence. `decisions.md` records what a cryptographic version would require, should the guarantee ever be wanted.

### 8.3 Revocation and key rotation

Removing an access grant does not revoke anything. The revoked user may have kept the domain key, and — being a local-first client — certainly holds a decrypted copy of everything they could previously read. Revocation must therefore change the key.

To revoke:

1. The owner sets a rotation flag on the wallet, naming the session that performs the rotation. While it is set, the server refuses the wallet to every other session, including those of the owner. It accepts no write from them, which prevents a client that has not yet learned of the rotation from writing under the superseded key. It delivers them no row either, since a row re-encrypted under the new key would reach a client that cannot open it yet. The rotating session keeps syncing the wallet as usual. Refused rows are not lost: the client keeps them and re-sends them once the rotation has completed and it holds the new key.
2. The client displays the complete list of users who will hold access after the rotation and requires the owner to confirm it.
3. It generates `DOM_KEY_W' = PRG(32)`.
4. It decrypts every row of the wallet under the old key, deleted rows included, and re-encrypts it under the new one, uploading the results.
5. It rewraps `DOM_KEY_W'` for every remaining user the owner granted access, re-verifying each one's keys first (Section 7.4), and writes the new grants. A grant anyone else issued is not rewrapped (Section 8.2).
6. It clears the rotation flag.

The rotation survives the owner's device losing its connection or restarting. The flag stays set, and the rotation resumes once the device is back online. It also survives the session that set the flag ending first, by expiring or by losing its token. The device still holds the rotation, so the owner can log in again from that device and take over the flag: the server moves it to the new session, and the rotation resumes. Only the owner can take over the flag, and the client offers it only on a device holding an unfinished rotation whose flag another session holds. If the device loses its local copy of the rotation, nothing can complete it, and the wallet stays locked for good, just as a lost password loses the account. Anyone who holds the wallet, the owner on another device included, can still recover its contents by forking it (Section 8.2). The lock does not stop the owner dropping their own grant, which deletes the wallet (Section 8.2). A session still rotating it receives the dropped grant and stops.

Re-encrypting the entire wallet, rather than leaving existing rows under the old key, is what gives SP 5 its second half. The revoked user's copy of the old plaintext is beyond recall, but a database dump obtained after the rotation decrypts to nothing under the old key. Without step 4, such a dump would still yield the wallet's entire history to anyone holding a superseded key.

Re-encryption is also what makes replay of a revoked grant a non-issue, without any version or generation counter to check it against. An adversary who reinstates a deleted grant row hands the revoked user a correctly signed, correctly wrapped copy of a key that no longer decrypts anything stored. The row is not rejected so much as inert. The confirmation in step 2 closes the remaining avenue, in which an attacker induces a further rotation in the hope of being silently carried into it.

On connecting, and whenever grants change while connected, every client re-reads its own grant and unwraps the domain key afresh, so no client continues to encrypt under a key that has been retired.

## 9. Subscription

The service is paid for, and payment is the one point at which a real person would ordinarily become linked to a user account. The approach follows Mullvad's: the user account is never identified to the payment process, and whatever association exists is transient by construction.

A user account carries an expiry date and nothing else relating to payment. Payment is initiated on the client:

1. The client generates a random UUID.
2. The user pays by whichever method they prefer, carrying that UUID as payment metadata — the reference field of a bank transfer, the note on a PayPal payment, or, for cash sent by post, written or printed on a slip inside the envelope.
3. The client tells the server that a payment is being made for a given user account, with that UUID, on that date. The server stores this claim.
4. When an incoming payment is matched against a claim, the user account's expiry date is extended in proportion to the amount paid and the claim row is **deleted**. Whether matching is done by hand or automatically is an operational question and does not affect this design.
5. A background job deletes unredeemed claims after 90 days. This is stated plainly on the payment page, since a user who pays late loses the claim rather than the money's association with it.

What remains after redemption is an expiry date on a user account, and nothing that points at a person. A database obtained afterwards contains no link at all. A database obtained _during_ the window between steps 3 and 4 contains the claim, and so links the user account to a payment that the processor can in turn link to a payer.

That window is the only exposure, and posting cash closes it entirely. With a bank or PayPal payment there is a third party who knows both the UUID and the payer, so unlinkability depends on that party's records; with cash there is no such party, no processor record, and no payer name anywhere in the chain. Full unlinkability is therefore achievable in principle, without any blockchain, at the cost of trusting the post.

Subscription validity is server-controlled and can be altered by an adversary controlling the server. This is accepted: it affects whether the service can be used, not whether data can be read, and falls under the availability limitation of Section 2.3.

## 10. Residual risks

**Delivery of a modified client.** This is the most significant unmitigated risk. The client is a web application served by the same infrastructure the threat model assumes to be compromised. An adversary can serve modified JavaScript to a targeted user, capture the password as it is typed, and bypass every property in this document. No client-side mitigation is effective, since code that verifies its own integrity can be replaced along with everything else.

This is a consequence of how web applications are delivered rather than of anything in this design, and it cannot be closed from inside the application. Two things are planned to give users who want it a verifiable path. **Native builds** are intended specifically so that the artefact can be signed and checked by the platform, outside the application and outside our control. For the browser, we intend to adhere to **[WEBCAT](https://webcat.tech/)**, which brings code signing and transparency to web-delivered applications, so that a client can be checked against a published signature rather than trusted because of where it came from.

Neither will be mandatory. A user who simply opens the site gets the same web application with the same exposure, because requiring otherwise would put the product out of reach of most of the people it is for. Verified delivery is available to users whose risk justifies the friction, alongside self-hosting, and this section exists so that the choice is an informed one.

**Compromise of the user's password.** Every property collapses to this one secret. The vectors are the familiar ones — an unattended unlocked device, credentials stored unencrypted, a weak password manager, phishing, coercion, brute force — and only the last is addressed cryptographically, by the memory-hardness of the key derivation. The rest are addressed by user practice: full disk encryption, device locking, a reputable password manager, a unique high-entropy password. Under best practice the realistic residual vectors are coercion and phishing, and neither has a technical remedy. Because there is no administrator, a user who suspects compromise must themselves change their password, which also rotates their wallets' domain keys (Section 5.4); a user who does not realise their password leaked will not, and this is a genuine weakness of a design with no privileged role to notice on their behalf.

**Traffic and timing analysis.** The server observes when each client synchronises and how many rows change. Over time this reveals activity patterns — when a user is awake, when they travel, roughly how heavily they use the application — without revealing content.

**Rollback.** As noted throughout, a server can serve stale but genuinely authored data. Clients hold their own copies and will generally supersede such data on the next write, but the design offers no cryptographic freshness guarantee.

## 11. Conclusion

The design presented here holds a user's financial history in a form the operator cannot read, under an adversary assumed to control the operator's infrastructure entirely. It reaches that position by deriving all key material from a password that never leaves the device, encrypting every meaningful field before it is transmitted, rooting inter-user trust in an out-of-band verification the server cannot influence, and using hybrid post-quantum primitives so that today's ciphertext survives tomorrow's cryptanalysis.

Its cost is a set of limitations we prefer to state plainly rather than paper over: a forgotten password is unrecoverable, forward secrecy is out of reach, write permissions are a convenience rather than a guarantee, and a web application cannot defend against its own compromised delivery. Several of these are consequences of the threat model rather than defects within it — a system that could recover a forgotten password would be a system that could read the data.

## Appendix A — Changelog

**0.8** — The salt lookup answers an unknown username with no decoy, and `MAC` leaves the notation (Sections 4 and 5.3). Section 2.3 states that which accounts exist is not hidden, timing included. The rotation flag also stops the server delivering the wallet's rows to other sessions, a rotation re-encrypts deleted rows too, and the owner can take the flag over from a session that ended before the rotation completed (Section 8.3).

**0.7** — A password change rotates the domain key of every wallet the user owns, and an owner sharing a wallet again with a user who changed their password rotates it too (Section 5.4). A known-users entry carries a version, surfaced with its verification date (Sections 7.3, 7.4). Only a wallet's owner issues grants on it, and a rotation rewraps only theirs (Sections 8.2, 8.3). A wallet whose owner leaves is soft deleted along with its grants (Section 8.2). A user can fork any wallet they hold, which also recovers a wallet locked for good, and the owner can drop their grant on a locked wallet to delete it (Sections 8.2, 8.3). The rotation flag exempts only the session doing the rotation. An unfinished rotation resumes after that device goes offline, and keeps the wallet locked for good if the device loses it or the session expires (Section 8.3).

**0.6** — A known-users entry records the peer's signing key and account `cipherSuite` in place of the fingerprint, and re-verification compares them directly (Sections 7.3, 7.4). The greeting link names the `KDF` of its fingerprint (Section 7.2). Sharing needs both parties to have verified each other, and a grant is verified against the granter's recorded key (Section 8.1). Issuing a grant needs write access (Section 8.2). Password rotation is one transaction that also ends the user's other sessions, and grants others issued to the user do not survive it (Section 5.4).

**0.5** — Specifies the format of every `cipherSuite` (Section 4): an account's names its `KDF` as well as `KGenE` and `KGenS`, and a grant's names `KGenE`, `KDF` and `SymEnc` rather than `KGenE` alone. The salt lookup returns the account's `cipherSuite`, and the client refuses one whose `KDF` is unfit for a password (Section 5.3).

**0.4** — Adds `HASH` and `MAC` to the notation (Section 4), and states the session token and the decoy salt in terms of them (Section 5.3).

**0.3** — Renames the stored suite identifier to `cipherSuite` everywhere it appears — a sealed row's `method` (Section 6.2, 6.3), a `wallet_access` grant's (Section 8.1), and a `users` account's (Section 5.1, 5.2, previously `keyMethod`) — and documents `cipherSuite` in the registration payload, which the previous draft omitted.

**0.2** — Names P-521, not P-384, as the classical partner in both `KGenE` and `KGenS`, so every account keypair is generated at a matched security level; see `decisions.md`.

**0.1** — Initial draft. Merges the previous `security-whitepaper.md` and `access-control.md`, incorporating the reference notes written for a related admin-mediated architecture, and records the decisions taken on revocation semantics, access levels, known-user storage, and username handling.
