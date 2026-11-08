# Naito Wallet: End-to-End Encrypted Personal Finance

**Version 0.1 (draft).** Changelog in Appendix A.

## Abstract

Personal finance applications hold an unusually complete picture of a person's life: where they live, what they buy, who they pay, when their habits change. The prevailing model for such applications is that the operator holds this data in readable form and asks to be trusted with it. We present the cryptographic design of Naito Wallet, a local-first, end-to-end encrypted personal finance application in which the operator holds only ciphertext, learns nothing that links a user account to a person, and cannot read data even by modifying its own server code.

We describe how a user's keys are derived, how records are encrypted, how users verify each other's identity out of band, and how a wallet is shared with and revoked from another user. We use hybrid post-quantum primitives throughout, so that data harvested today is not decryptable by a future quantum adversary. We are explicit about what this design does not provide — forward secrecy and write integrity are outside its reach — and about the deliberate simplifications our threat model makes possible, including the absence of both password recovery and second-factor authentication.

## 1. Introduction

Naito Wallet is a personal finance application: accounts, transaction records, categories, labels, debts and planned payments, organised into wallets. It is local-first. The authoritative copy of a user's data lives on their own devices, and the server exists to synchronise that copy between a user's devices and, when they choose, with other users.

This paper specifies the cryptographic design that makes such synchronisation possible without the server learning the data. It states the security properties we aim for, the primitives they rest on, how keys are derived, wrapped and verified, the vulnerabilities we accept, and which side of the client–server boundary is responsible for what. It does not describe the application's features, its data model, its storage or its synchronisation protocol, which [How Naito Wallet works](architecture-overview.md) covers. Where the design relies on something the server does, this paper says so, and says whether the client verifies it or only an honest server enforces it.

The design draws on several existing systems. Its user account model and the decision to derive long-term keys from the password follow from an analysis of CryptPad [1], Filen [2] and Proton [3]. Its out-of-band identity verification follows Signal's model of comparing a key fingerprint over a channel the server does not control [4]. Its choice of hybrid post-quantum primitives follows Signal's PQXDH [5]. Its approach to subscription without identity follows Mullvad [6]. Where we depart from these systems, we say so and explain why.

### 1.1 Execution environments

The client is a web application, delivered over HTTPS and running in a browser on desktop and mobile, with native mobile packaging planned. All cryptographic operations execute on the client. The server is a TypeScript service backed by Postgres. It is self-hostable, and the hosted instance is not privileged relative to a self-hosted one.

This environment is the source of the design's most significant residual risk, discussed in Section 10: a web application is delivered by the same party that operates the server, and code delivery is not something cryptography inside that code can protect.

## 2. Threat model

### 2.1 Adversarial capabilities

We assume an adversary who has **full control of the server**: complete read access to the database, the ability to observe all network traffic reaching it, and the ability to modify the server's own source code. This covers the operator acting in bad faith, an attacker who has compromised the operator's infrastructure, and a state actor compelling the operator's cooperation. These are not distinguished, because to the client they are identical.

We further assume the adversary is **covert**: it wants the data, and it wants to keep getting the data, so it prefers to remain undetected. In particular it does not delete or corrupt data or otherwise degrade the service, because doing so would reveal its presence and end its access. This is not an assumption of honesty — the adversary actively modifies server code in pursuit of plaintext — but of self-interest. It resembles the covert adversary of the secure computation literature [7], who may deviate arbitrarily from the protocol but is deterred by the risk of being caught.

This distinction matters because it determines which properties are worth engineering. Confidentiality must hold against an adversary that has everything and does anything. Availability and data integrity cannot be defended cryptographically against such an adversary at all — it can always drop a row — so they are defended operationally, and by the copies of their data that the users' own devices hold.

We assume users who wish to share a wallet have access to an existing secure channel — a conversation in person, a messaging application they already trust — for the initial verification of each other's identity. Without such a channel, no scheme can distinguish a genuine peer from the server impersonating one.

### 2.2 Desired properties

The design aims at the following Security Properties (SPs). The list is numbered for reference and does not imply ranking.

**SP 1 — End-to-end encryption of all user data.** Everything a user enters — amounts, dates, payees, descriptions, names of accounts and categories — is encrypted on the client before it leaves the device, and is readable only by users the owner has authorised.

**SP 2 — User anonymity.** The service holds no data linking a user account to a real person: no email address, no phone number, no name, no IP address logs. A username is a random, system-assigned identifier with no meaning outside the system.

**SP 3 — Verified identities.** Two users can verify each other over an external secure channel, and that verification persists in the system, so it need not be repeated for every subsequent interaction.

**SP 4 — Shared access.** Every user authorised on a wallet can decrypt its existing data and encrypt new data that all other authorised users can read.

**SP 5 — Revocable access.** After a user's access is revoked, they cannot read anything written to that wallet subsequently, and cannot recover the current contents from a database copy obtained afterwards.

**SP 6 — Tamper-evident key material.** A server that substitutes a public key, alters a verification record, or modifies an access grant cannot do so silently: the substitution is detectable by the client.

**SP 7 — Post-quantum confidentiality.** Data captured today remains confidential against an adversary who later gains a cryptographically relevant quantum computer — the "harvest now, decrypt later" threat. Key agreement and signatures are hybrid, so a break in either the post-quantum or the classical component alone is not sufficient.

**SP 8 — Post-compromise security.** After a password compromise has been remediated by rotating the affected keys, data written subsequently is confidential again, including against an adversary holding a database copy taken at any point once the remediation started, intermediate states included.

### 2.3 Properties explicitly not provided

Being clear about what is out of reach is as important as claiming what is in it.

**Forward secrecy is not achieved and is not achievable here.** A client must be able to reconstruct a wallet's entire history offline, so there is no ratcheting of per-record keys as in a messaging protocol: the keys that decrypt old data must remain derivable. An adversary holding a database copy who later obtains the corresponding password can decrypt the data in that copy. Frequent key rotation bounds this but does not eliminate it.

**Write integrity is not guaranteed against a compromised server.** An adversary controlling the server can drop, reorder, roll back, or refuse writes. It cannot forge readable content, because it cannot encrypt under a key it does not have, and it cannot alter the plaintext columns of an existing row undetectably (Section 6.3) — but it can withhold. The read/write distinction described in Section 8.2 is enforced by the server and is therefore not a cryptographic guarantee.

**Availability and durability are not cryptographic properties.** They rest on the copies of each wallet that its holders' devices keep.

**Metadata is not hidden.** Identifiers, the relationships between rows, who holds which wallet, and the timing of every change are stored in plaintext, so the server sees the complete shape of a user's data: how many wallets they have, who else holds each one, how many accounts and records each holds, which records belong to which account and category, and when any of it last changed. Section 6.2 states exactly what is exposed, and why this trade was made.

**Which accounts exist is not hidden.** A salt lookup for an unknown username, and a published-keys lookup for an unknown user id, answer that no such account exists (Sections 5.3 and 7.1), as the server does for a wallet id that no longer exists. Nor is timing equalised: a login for an unknown username skips `sHASH`, so it is answered faster. We accept both. Usernames and identifiers are random and meaningless (Sections 5.6 and 6.2), so learning that one exists reveals nothing about a person, and the adversary this design is built against holds the database, which always answers these questions.

## 3. Client–server communication

All traffic uses TLS. TLS authenticates the server to the client and protects against network adversaries, but it is not part of the security argument against the server itself: every property in Section 2.2 holds even if TLS is terminated by the adversary, because what it carries is already sealed, wrapped or signed on the client.

Every authenticated request, and every synchronisation connection, carries the session token of Section 5.3. The server uses the session to decide which data a request may read and write. That is access control an honest server enforces, not a cryptographic property, and Sections 6.3 and 8.1 state what the client verifies regardless of it. From the perspective of this paper, synchronisation is a transport that carries opaque rows.

## 4. Notation

Crypto-agility — the ability to substitute a different algorithm for each primitive — is a design goal. It serves portability across execution environments, allows trading performance against security for a given deployment, and allows a primitive to be replaced if it is broken without redesigning the system. Every stored ciphertext and key record therefore carries a `cipherSuite` identifier naming the primitives used to produce it, so a database may contain records made under several suites simultaneously and a rotation to a new suite can be gradual. Three kinds of record carry one: a sealed row (Section 6.3), a user account (Section 5.2), and an access grant (Section 8.1).

A `cipherSuite` names every suite needed to open, unwrap or re-derive what it labels, and nothing else. Where that is more than one, their names are joined with `_` in the order the operations are applied. No individual suite's name contains `_`, so the components are recovered by position.

| Carried by                    | Format                  | Example                                                       | Covers                                                                                                                                                                                        |
| ----------------------------- | ----------------------- | ------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| a sealed row (Section 6.3)    | `SymEnc`                | `xchacha20poly1305`                                           | The payload. Its key is a random domain key, or the known-user key the owner's account suite covers, so it needs no suite of its own                                                          |
| a user account (Section 5.2)  | `PBKDF_KDF_KGenE_KGenS` | `scrypt_hkdf-sha512_ml-kem1024-p521-qsf_ml-dsa87-p521-concat` | Every key derived from the password (Section 5.1), the known-user key included, every signature the account makes, and every encapsulation to it                                              |
| an access grant (Section 8.1) | `KGenE_KDF_SymEnc`      | `ml-kem1024-p521-qsf_hkdf-sha512_xchacha20poly1305`           | The wrapped domain key (Section 6.1). `KGenE` is the grantee's, the suite their `PK_E` was generated under. The grant's signature is verified under the granter's account suite, not this one |

We write byte strings and their encodings as follows.

- `x || y` is the concatenation of `x` and `y`, and `x[i..j]` is bytes `i` through `j` of `x`, inclusive. A string literal such as `"signing-pair"` stands for its UTF-8 bytes.
- `join(x_1, …, x_n)` prefixes each field with its length in bytes, as a 4-byte big-endian unsigned integer, and concatenates the results. Every message signed over several fields is built with it, so an attacker cannot move bytes from one field to the next and obtain a signature for a message the signer never made.
- `JSON{k_1, …, k_n}` is the JSON serialisation, as UTF-8, of an object holding the fields `k_1` to `k_n` in that order. A field with no value is `null`.

The primitives are the following, with their v1 defaults.

- `PRG(L)` — the platform's cryptographically secure pseudo-random generator, returning `L` bytes.
- `PBKDF(password, salt, L)` — password-based key derivation, returning `L` bytes. Memory-hard, so that each guess at a password is expensive. **scrypt** [8] with `N = 2^16`, `r = 8`, `p = 1`.
- `KDF(x, salt, L)` — key derivation for an input that needs no stretching, returning `L` bytes. **HKDF** [9] with SHA-512 [11], taking `x` as input keying material, `salt` as salt, and an empty `info`.
- `sHASH(x)` — server-side password hashing, applied by the server to the value it receives at login. **Argon2id** [10] with `m = 64 MiB`, `t = 3` and `p = 4`, the second recommended option of RFC 9106, and a random salt of the server's own.
- `HASH(x)` — server-side fast hashing, for an input that is already uniformly random. **SHA-256** [11].
- `PRF(K, m)` — a keyed pseudo-random function, for identifiers that must be the same on every device and mean nothing without `K`. **HMAC** [21] with SHA-256 [11]. No `cipherSuite` names it: every device has to derive the same identifier from the same row, so it is fixed, like the identifier format.
- `SymEnc(K, m, ad)` / `SymDec(K, c, ad)` — authenticated encryption with associated data. **XChaCha20-Poly1305** [12, 13], with a fresh 24-byte nonce drawn from `PRG` for every encryption and prepended to the ciphertext. Where `ad` is omitted, it is empty.
- `KGenE(seed) → (PK_E, SK_E)`, `Encap(PK_E) → (secret, cipher)` and `Decap(SK_E, cipher) → secret` — key encapsulation. **ML-KEM-1024** [14] and **ECDH over P-521** [16], combined by the QSF construction of [17] with SHAKE256 and SHA3-256 [18]. `KGenE` expands its 32-byte seed with SHAKE256 into one seed per component. `Encap` encapsulates to both components, `cipher` carries both component ciphertexts, and `secret = SHA3-256(secret_ML-KEM || secret_P-521 || cipher_P-521 || PK_E_P-521 || label)`, where `label` is `"QSF-KEM(ML-KEM-1024,P-521)-XOF(SHAKE256)-KDF(SHA3-256)"`.
- `KGenS(seed) → (PK_S, SK_S)`, `Sign(m, SK_S) → sig` and `Verify(sig, m, PK_S) → bool` — signatures. **ML-DSA-87** [15] and **ECDSA over P-521** [16], combined by concatenation. `KGenS` expands its 32-byte seed with SHAKE256 into one seed per component, `Sign` signs `m` under both and concatenates the two signatures, and `Verify` accepts only if both verify, so forging a signature requires breaking both schemes.

The classical partner in both hybrids is P-521. ML-KEM-1024 and ML-DSA-87 are NIST Category 5; P-384 is Category 3, so the hybrid is only as classically strong as its weaker half. P-521 is the closest NIST curve at matching strength.

A KEM provides no assurance of who produced a ciphertext, so encapsulation is always paired with a signature where the identity of the sender matters. This is why every user holds two keypairs rather than one.

Figure 1 shows the keys of one user, what each protects, and what vouches for it.

```mermaid
flowchart LR
  subgraph own["Derived from the password (5.1)"]
    pw[Password] --> MK & AK
    MK --> E["(PK_E, SK_E)"]
    MK --> S["(PK_S, SK_S)"]
    MK --> KKU[K_KU]
  end
  subgraph peer["Received from a peer (7, 8.1)"]
    link[Greeting link] -->|verifies| PKSp["Peer's PK_S"]
    PKSp -->|verifies| grant[Grant]
  end
  AK -->|"proves the password (5.3)"| srv[Server]
  KKU -->|"seals (7.3)"| KU[Known-users list]
  KU -->|records| PKSp
  grant -->|"carries, wrapped for PK_E (6.1)"| DK[DOM_KEY_W]
  E -->|SK_E unwraps| DK
  DK -->|"seals (6.3)"| rows[Rows of wallet W]
```

_Figure 1: Keys of one user. A wallet's owner holds a grant to themselves, which their own `PK_S` verifies._

## 5. User accounts

### 5.1 Key derivation

A user's entire cryptographic identity is derived from their password and a random salt unique to them. Nothing that could reconstruct it is stored on the server.

```
s    = username || salt
K    = PBKDF(password, s, 128)
MK   = K[0..63]        // master key
AK   = K[64..127]      // authentication key

(PK_E, SK_E) = KGenE( KDF(MK || "encryption-pair", s, 32) )
(PK_S, SK_S) = KGenS( KDF(MK || "signing-pair",    s, 32) )
K_KU         =        KDF(MK || "known-user-key",  s, 32)
```

```mermaid
flowchart TD
  pw[password] --> PBKDF
  s["s = username ‖ salt"] --> PBKDF
  PBKDF -->|"K[0..63]"| MK
  PBKDF -->|"K[64..127]"| AK
  MK --> kE["KDF(MK ‖ 'encryption-pair', s, 32)"] --> KGenE --> E["(PK_E, SK_E)"]
  MK --> kS["KDF(MK ‖ 'signing-pair', s, 32)"] --> KGenS --> S["(PK_S, SK_S)"]
  MK --> kK["KDF(MK ‖ 'known-user-key', s, 32)"] --> KKU[K_KU]
  AK -->|"sent at registration and login"| srv["Server stores sHASH(AK)"]
```

_Figure 2: Derivation of a user's keys from their password. `MK` never leaves the device._

The master key and the authentication key are disjoint halves of one derivation, so learning `AK` — which the server necessarily sees at login — reveals nothing about `MK`. The two keypairs and the known-user key `K_KU` (Section 7.3) are separated by a label mixed into their input, so that none can be derived from another. They use `KDF` rather than `PBKDF`, since `MK` is 64 bytes of `PBKDF` output and needs no further stretching. Each seed is as long as its suite requires, which is 32 bytes for both v1 suites. The salt has a fixed length of 32 bytes, so `username || salt` needs no delimiter.

The username is part of every salt because the server supplies `salt` at login (Section 5.3). Without it, a server handing every account the same salt would receive `AK` values that one `PBKDF` run per guessed password tests all at once. With it, each guess has to be ground against each account separately, whatever salt the server supplies.

Deriving the long-term keypairs from the password, rather than generating them randomly and storing them wrapped under a password-derived key, means there is no key material on the server to attack offline. It also means a password change is necessarily a key change, which we argue is a more transparent design and is stronger against our threat model.

### 5.2 Registration

The client generates `salt = PRG(32)`, derives the values above, and sends to the server:

- the username, a random human-readable identifier the server hands out (Section 5.6);
- `salt`;
- `AK`;
- `PK_E` and `PK_S`;
- `Sign(PK_E, SK_S)`, the user's own signature over their encryption public key;
- `cipherSuite`, naming the `PBKDF` and `KDF` everything above was derived with and the `KGenE` and `KGenS` suites `PK_E` and `PK_S` were generated under (Section 4).

The server stores the username, the salt, the two public keys, the signature and `cipherSuite` as given, and stores `sHASH(AK)` rather than `AK` itself, so that a database dump does not yield a value that can be replayed to log in.

The self-signature is what makes `PK_E` trustworthy to anyone who has verified `PK_S`. It reduces the problem of trusting a user's keys to the problem of trusting a single signing key, which is what Section 7 verifies out of band.

### 5.3 Login

The client sends the username, and the server returns the corresponding salt and the account's `cipherSuite`, since both are needed before anything can be derived. For an unknown username it answers that no such account exists (Section 2.3).

The client refuses a `cipherSuite` whose first component is not a `PBKDF` suite. The server chooses what that name says, and without this check could name a `KDF` suite, which does not stretch its input, and receive an `AK` from which the password is far cheaper to grind. For the same reason the client refuses a `cipherSuite` whose `KGenE` or `KGenS` is not hybrid, so the server can't downgrade the keys the client derives to a classical-only suite and forfeit SP 7, and it refuses a salt that isn't 32 bytes.

The client derives `MK` and `AK` as above and sends `AK`. The server compares `sHASH(AK)` against the stored value and, on success, issues a session token `token = PRG(32)`. `MK` never leaves the device. The server stores only `HASH(token)`, so like `sHASH(AK)` it cannot be replayed from a database dump. A fast hash suffices here because the token, unlike a password, is uniformly random and cannot be guessed. `AK`, our "password", is also random and could use a fast hash, but we chose a memory hard function to keep things standard.

### 5.4 Password rotation

A logged-in user can change their password. Because the keypairs are derived from it, this necessarily replaces them. A password change also means the old password may be compromised, and the attacker could then derive the old `SK_E` and unwrap every domain key the user holds. So a password change rotates the domain key of every wallet the user owns as well. Everything wrapped, signed or sealed under the old key material must be redone:

1. Display, for every wallet the user owns (Section 8.2), the complete list of users who hold access to it, and require the user to confirm it, as in Section 8.3 step 2.
2. Derive the new `salt'`, `MK'`, `AK'`, `(PK_E', SK_E')`, `(PK_S', SK_S')` and `K_KU'`, under the current account suite (Section 4).
3. Rewrap the user's own grants for `PK_E'`, under the domain keys they hold now, and sign them with `SK_S'` (Section 8.1). Grants to peers are left as they are. Signing them again would vouch for key material the server could have swapped since, and step 6 issues them again under the new keys anyway.
4. Re-seal the known-users list under `K_KU'` (Section 7.3), deleted entries included.
5. Send the current `AK`, proving the current password, with `salt'`, `AK'`, `PK_E'`, `PK_S'`, `Sign(PK_E', SK_S')`, the new `cipherSuite`, the grants of step 3 and the list of step 4. In one transaction, the server checks the current `AK`, replaces the account's values, stores those rows, and ends every other session of the user, since those devices hold the old keys.
6. Rotate the domain key of every wallet the user owns, under the new keys, by the procedure in Section 8.3: re-encrypt its rows under a new domain key, and wrap that key for `PK_E'` and for exactly the users confirmed in step 1.

```mermaid
sequenceDiagram
  participant C as Client
  participant S as Server
  Note over C: 1. The user confirms who keeps access to each wallet they own
  Note over C: 2. Derive salt', MK', AK', the new keypairs and K_KU'
  Note over C: 3. Rewrap own grants for PK_E' and sign them with SK_S'
  Note over C: 4. Re-seal the known-users list under K_KU'
  C->>S: 5. Current AK, new public values, grants and known-users list
  Note over S: One transaction. Check AK, replace the keys, store the rows, end other sessions
  loop 6. Each wallet the user owns
    C->>S: New domain key, wrapped for PK_E' and the confirmed users (Section 8.3)
  end
```

_Figure 3: A password change. The account's keys are replaced before any domain key is rotated._

Until step 6 reaches a wallet, peers holding it keep reading it under its current key, and a peer who re-verified the new key finds the old grant no longer verifies. The keys are replaced before any domain key is rotated, so no new domain key is ever wrapped for the old `PK_E`. Someone holding the old password therefore gains nothing from any state the server passes through: step 5 hands them only the domain keys they could already unwrap, and step 6 wraps the new ones for `PK_E'` alone. A rotation interrupted in step 6 resumes like any other (Section 8.3).

Step 3 is what makes rotation visible to a user's peers: a grant signed under `SK_S'` no longer verifies against the signing key their known-users entry recorded (Section 8.1), and their next re-verification (Section 7.4) finds that key changed, so either way they are asked to verify the new fingerprint out of band. This is intentional. A signing key change is indistinguishable, to a peer, from the server substituting a key, and must therefore be treated as requiring re-verification.

A grant the user holds on a wallet someone else owns cannot be carried over. Its signature covers the user's old `PK_S`, so it no longer verifies, and only the owner can sign a new one — once they have verified the new fingerprint, as above. Until then, that wallet is unreadable to the user, who can fork their local copy in the meantime (Section 8.2). The old `SK_E` still unwraps that grant, so the owner gives the wallet a new domain key before the user can read it again (Section 8.3). Once the owner verifies the new fingerprint, their client offers to rotate every wallet they shared with the user's old keys, and sharing one again later rotates it too. The user is among those the owner confirms in step 2, and receives a grant for the new domain key only.

### 5.5 No password recovery

If a user forgets their password and is not logged in anywhere, their data is permanently unrecoverable. There is no reset, no recovery code, no administrator who can intervene.

This follows directly from the design rather than being a gap in it. The keys are a deterministic function of the password, the server holds nothing that could reconstruct them, and there is no privileged role in the system that could be given the power to help, because such a role would by construction be able to read user data and would become the adversary's target. The alternative designs that appear to avoid this — storing the keypair wrapped under the password — have exactly the same outcome when the password is lost, while adding an offline attack target. Recovery keys provide an alternative way to log in, but have the same outcome when they are lost, while adding another secret for the user to manage.

The practical consequence is that the password must be stored the way any irreplaceable secret or recovery phrase is stored: in a password manager, alongside the username. We view this requirement as having a positive impact on the sefety of our user's accounts: the passwords are unique, high-entropy and remembering as well as inputing them is delegated to the appropriate system.

### 5.6 No second factor, and why the username is random

Second-factor authentication protects the login endpoint. Under this threat model, the adversary does not need the login endpoint: it controls the server and therefore already holds every byte the endpoint would return. An attacker who has the password can decrypt a database copy without ever authenticating. Adding a second factor would therefore not protect any data, while requiring either a phone number or a device binding — both of which are exactly the identifying data SP 2 exists to avoid holding.

For the same reason the username is not a security parameter and is not chosen by the user. It is a random, human-readable identifier the server draws for the client at registration: unique, meaningless, and expected to be stored with the password. A self-chosen username is precisely the link to a real person that SP 2 rules out, and a guessable one adds nothing when the password is already required to be strong. Because usernames are random, storing them in plaintext costs nothing: they identify no one. The server does not check where a username came from, so a user who registers one of their own choosing through a modified client gives up SP 2 for themselves alone.

## 6. Data encryption

### 6.1 The wallet as encryption domain

A **wallet** is the unit of sharing and the unit of encryption. Every wallet `W` has a single symmetric domain key `DOM_KEY_W = PRG(32)`, generated on the creating client, and every row in that wallet — the wallet itself, accounts, transaction records, categories, labels, debts, planned payments and the links between them — is encrypted under it.

One key per wallet rather than one per record is a deliberate simplification. With XChaCha20-Poly1305's 192-bit nonce drawn at random for every operation, the probability of a nonce collision remains negligible far beyond any realistic number of records under a single key, so per-record keys would buy no confidentiality while multiplying key-wrapping work and storage by the number of rows. It also makes sharing tractable: granting access to a wallet is a single key-wrapping operation regardless of how much data it contains.

The domain key is never stored unwrapped. For each user `U` authorised on `W`, the system stores a wrapped copy produced by encapsulating to that user's encryption public key, where `salt_W` is `W`'s identifier:

```
(secret, cipher) = Encap(PK_E_U)
K_wrap           = KDF(secret, salt_W, 32)
ENC_DOM_KEY      = SymEnc(K_wrap, DOM_KEY_W)
```

```mermaid
flowchart LR
  PKE["PK_E of U"] --> Encap
  Encap -->|secret| KDF
  W["salt_W, the id of W"] --> KDF
  KDF -->|K_wrap| SymEnc
  DK[DOM_KEY_W] --> SymEnc
  Encap -->|cipher| grant["Grant to U"]
  SymEnc -->|ENC_DOM_KEY| grant
```

_Figure 4: Wrapping a domain key for user `U`. `U` recovers `secret` with `Decap(SK_E_U, cipher)` and runs the chain in reverse._

`Encap` and `Decap` bind `cipher` to `U`'s keypair, not to `W`: the same `PK_E_U` receives every wallet `U` is authorised on, so nothing in the KEM step distinguishes one of `U`'s wraps from another. `salt_W` supplies that missing binding.

Without it, a server could swap the `(cipher, ENC_DOM_KEY)` pair between two of `U`'s own grants. `Decap` would succeed either way, since both target the same keypair, and `U` would recover a genuine domain key — just the wrong wallet's. If the wallet the swapped-in pair actually belongs to happens to hold no records yet, there is nothing for that wrong key to fail against: `U` would go on encrypting new records under it, silently handing them to whoever else holds that other wallet.

The owner's own copy is produced by the same routine against their own public key, so there is exactly one code path for wrapping and one for unwrapping, whether the recipient is oneself or a peer.

### 6.2 Plaintext metadata

Identifiers and synchronisation metadata are stored in plaintext, because the server must be able to act on them:

| Column        | Why the server needs it                                                                                                                                                     |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `id`          | Row identity, for upsert and deduplication                                                                                                                                  |
| foreign keys  | Referential integrity and cascading deletion, enforced server-side as in an ordinary schema. They include the wallet a row belongs to, and the owner of a known-users entry |
| `op_time`     | Last-write-wins ordering                                                                                                                                                    |
| `deleted`     | Soft deletion, so a deletion propagates as an ordinary update                                                                                                               |
| `cipherSuite` | Names the suite the payload was sealed under, which has to be known before it can be opened (Section 4)                                                                     |

The server also records when it stored each row, which it observes anyway.

Grants are not sealed. Every field of a grant is stored in plaintext, its integrity rests on the owner's signature, and the domain key inside it is encrypted for its recipient (Section 8.1). The server therefore sees who holds each wallet, who granted it, at which access level, and since when.

The server refuses an `op_time` more than 5 minutes ahead of its own clock. Last-write-wins trusts `op_time`, so a row dated far in the future would win over every later write until that date: a grantee could make their grant impossible to drop, and a writer could stop a rotation re-encrypting a row.

Identifiers are random UUIDv4 [19] and mean nothing outside the database. UUIDv4 rather than UUIDv7 specifically because a v7 identifier embeds its creation time, which would leak activity timing that the encryption is otherwise hiding.

Two kinds of row take a derived identifier instead, so that two devices creating the same row while offline give it the same identity, and last-write-wins keeps one of them. Each derives under `idKey = PRG(32)`, drawn when its wallet or planned payment is created and sealed inside that row:

- A wallet's default categories, as `PRF(wallet.idKey, "category:" || path)`, where `path` is the category's English path in the default set, such as `Food, drinks/Groceries`.
- The rows a planned payment produces for one of its occurrences, as `PRF(planned.idKey, kind || ":" || date)`, where `kind` says which of the occurrence's rows it is and `date` is the occurrence's date and time in ISO 8601.

The first 16 bytes of the `PRF` output form a UUIDv8 [19]. The server knows the default set and could enumerate occurrence dates, but without `idKey` it can't compute any of these identifiers, so they look as random to it as a UUIDv4. A copy of a wallet or a planned payment, by forking or importing, draws a new `idKey` and derives its rows again, so the server can't link a copy to its source by its identifiers either.

`idKey` never changes, since that would change the identifier of every row derived from it. A revoked holder therefore keeps it. With a copy of the database, they can tell which default category a record written after the revocation is filed under, and the date of each occurrence a planned payment produces after it. The rotation of Section 8.3 still keeps every new payload from them.

Everything else is encrypted: every value the user typed, every amount, every date, every name, colour and description. What the server holds is therefore the _shape_ of a wallet without its content — that some number of records exist, that they hang off some number of accounts under some number of categories, and when each last changed.

Leaving foreign keys readable is a deliberate trade. It concedes the relational graph, which is real metadata: an observer can count a user's accounts, see how many records each holds, and watch that distribution change over time. In exchange the server remains an ordinary relational database that enforces its own integrity — foreign key constraints and cascading deletes work as written, rather than becoming the client's problem to maintain across devices that may be offline and disagreeing. Given that the server already learns row counts and change timing from the routing metadata it cannot do without, hiding the edges between rows would buy a modest amount of privacy for a substantial loss of integrity.

### 6.3 Row encryption

All encrypted columns of a row are serialised together and encrypted as a single payload rather than field by field. A single payload avoids repeating a 24-byte nonce and 16-byte tag for every column, and does not leak the individual field lengths or which optional fields are absent.

Every plaintext column of the row is bound to the payload as associated data, along with the name of the table the row belongs to:

```
ad      = JSON{table, id, <foreign keys>, cipherSuite, opTime, deleted}
payload = SymEnc(K, JSON{<every other column>}, ad)
```

`K` is `DOM_KEY_W` for a row of wallet `W`, and `K_KU` for an entry of the user's known-users list (Section 7.3). The foreign keys are listed in a fixed order per table. For a record, the associated data is `JSON{table, id, accountId, categoryId, debtId, transferId, plannedId, cipherSuite, opTime, deleted}`, with `table` set to `"records"`.

```mermaid
flowchart LR
  row[Row] --> pt["id, foreign keys,<br/>cipherSuite, op_time, deleted"]
  row --> rest[Every other column]
  pt -->|"with the table name"| ad["ad = JSON{…}"]
  rest --> m["JSON{…}"]
  K["DOM_KEY_W or K_KU"] --> enc[SymEnc]
  m --> enc
  ad --> enc
  enc --> payload
  pt -->|as they are| stored[Row the server stores]
  payload --> stored
```

_Figure 5: Sealing a row. The server stores the plaintext columns and the payload, and the payload's tag covers both._

Because the AEAD tag covers `ad`, a server that alters any plaintext column of an existing row — re-parenting a record onto a different account, moving a payload to another wallet, backdating or postdating `op_time` to manipulate conflict resolution, or flipping the deletion flag — produces a row that fails to decrypt. It cannot make such a change silently. The table name stops a row of one table opening as a row of another whose plaintext columns have the same shape, such as an account served as a label.

Every kind of row in a wallet is sealed this way, including one that has no encrypted column of its own, such as a link between a record and a label. Its payload seals an empty object, which exists only to carry the tag over `ad`, so the server can't add, remove or rewire a link without the key.

A deleted row of a wallet seals an empty object too. It stays on the server as a tombstone, with its plaintext columns, so last-write-wins can refuse a stale edit of it, but the server never holds what the user deleted, and neither does anyone given access to the wallet later. A deleted entry of the known-users list keeps its sealed values, because the client needs them to tell a deleted peer from a replayed older entry (Section 7.3).

On opening a row, the client takes only the plaintext columns from what the server sent, and every other column from the payload. Anything else the server adds beside the payload is discarded, so it can't override a sealed value.

The client seals a row under the key of the wallet the row belongs to. So the server can't move a row between wallets by itself, since it can't seal the moved row under the other wallet's key. Someone holding that other wallet's key, working with the server, can. They seal a copy of the victim's row under their wallet's key, with the same id and their wallet as its wallet, and the server delivers it for their wallet. Without a check, the victim's client would treat the row as part of that wallet, and seal every later write to it, or to the rows under it, with a key the attacker holds.

The client therefore refuses a row delivered for one wallet when it belongs to another: when its own wallet column, or the parent it references, names another wallet, or when its stored version already sits in another wallet.

This is what limits the cost of leaving the relational graph readable. The server can _observe_ the edges between rows, but it cannot _rewrite_ them undetectably. It is also what gives SP 6 its force over synchronisation metadata as well as over key material: the alteration is detected, though it cannot be prevented.

## 7. Identity

The server asserts that a given username has the given public keys. Under this threat model that assertion is worthless on its own: a server that wants to read a shared wallet would only need to answer a sharing request with its own public key. Every trust relationship therefore begins with a verification the server cannot influence.

### 7.1 Published keys

Each registered user has, stored server-side and readable by anyone: their signing public key `PK_S`, their encryption public key `PK_E`, `Sign(PK_E, SK_S)` and their account `cipherSuite`. The signing key is the root of trust. Once a peer has been convinced of `PK_S` by the out-of-band verification below, the signature proves `PK_E` belongs to the same person, and no further out-of-band step is needed to encrypt to them. The lookup needs no session, so it is not tied to the account making it.

### 7.2 Greeting links and fingerprint verification

Alice, who wants Bob to share a wallet with her, generates a **greeting link** from her client. It carries, in the URL fragment so that it is never transmitted to a server:

- her user id, which is what Bob's client uses to look up her published keys;
- a nickname `x` of her choosing, which Bob's client will suggest as the local label for her;
- `salt_g = PRG(32)`;
- the fingerprint `h = KDF(join(user_id_alice, PK_S_alice, cipherSuite_alice, x), salt_g, 30)`, where `cipherSuite_alice` is her account `cipherSuite`;
- the name of the `KDF` suite `h` was derived with, so the default can change without invalidating links already sent.

`user_id_alice` is the 36-character text form of her identifier. The whole account `cipherSuite` is bound alongside `PK_S`, all four components included. Bob's client records it, and verifies her signatures under its `KGenS` from then on. Without it, the server could return her genuine `PK_S` under a `KGenS` of its own choosing, and the fingerprint would still match.

She conveys the link — as a link, or as the QR code her client renders from it — to Bob over a channel they both trust: in person or a messaging application they already rely on.

**Conveying the link over that channel is the out-of-band verification.** There is no subsequent step in which the two of them read values to each other and compare. The trusted channel carries the fingerprint itself, so a link that arrives intact has already established what a comparison would have established.

```mermaid
sequenceDiagram
  participant A as Alice's client
  participant B as Bob's client
  participant S as Server
  Note over A: salt_g = PRG(32), h = KDF(join(user_id, PK_S, cipherSuite, x), salt_g, 30)
  A-->>B: Greeting link, over a channel both trust
  B->>S: Published keys of user_id
  S->>B: PK_S, PK_E, Sign(PK_E, SK_S), cipherSuite
  Note over B: Verify Sign(PK_E, SK_S), recompute h and compare
  B->>S: Known-users entry for Alice, sealed under K_KU
```

_Figure 6: Bob verifies Alice. The link never passes through the server, so the server can't make a key of its own match `h`._

Bob's client fetches Alice's published keys by the user id in the link, verifies the self-signature, recomputes `h` over what came back, and compares. A server that returns anything other than what Alice published — a key of its own, another user's genuine key, or her key under another account suite — produces a mismatch, and the client refuses to proceed. The user id is bound into the fingerprint alongside the key so that a fingerprint is only ever valid for the user it was issued for.

The salt prevents an attacker from pre-computing a public key that will collide for a known nickname and user id.

### 7.3 The known-users list

Once verified, a peer is recorded so that the verification does not need to be repeated. Each entry holds the peer's user id, the signing public key `PK_S` and account `cipherSuite` they were verified with, the nickname, the date of verification, and a version. The fingerprint `h` is not kept: every later check compares the recorded key itself.

The first entry for a peer is version 1. When the user verifies a new key for a peer they already know, the new entry takes the next version and the old one is deleted. An entry holds no link to the one it replaced.

The list synchronises through the server like any other data, so a user's verified relationships survive onto a new device — necessary in a local-first application where a device may be replaced. Each entry is sealed under `K_KU` (Section 5.1), a key derived from the owner's master key, so only they can read it. Only the owner's user id stays in plaintext, beside the columns every row has (Section 6.3), so the server learns how many entries a user has but not whom they verified.

Since the entry is sealed with an AEAD under a key nobody else holds, the tag already provides exactly the tamper-evidence a self-signature would: any modification by the server prevents decryption. A separate signature over the same content would be redundant, and is not used.

What the AEAD does not prevent is the server withholding an entry, or serving an older but genuinely authored version of one. That is the attack Section 7.4 addresses, and it is the reason the version and the verification date are part of the entry rather than incidental to it.

### 7.4 Systematic re-verification

Before any operation that depends on a peer's identity — sharing a wallet with them, or rewrapping a domain key for them during rotation — the client re-fetches their published keys, compares `PK_S` and the account's `cipherSuite` byte for byte with those the known-users entry recorded, and re-verifies `Sign(PK_E, SK_S)`. A grant the peer issued is verified against the recorded `PK_S` directly (Section 8.1), which is the same check without the fetch.

A mismatch means either that the peer rotated their password, or that the server is substituting keys. These are indistinguishable from the outside, so the client treats them identically: it warns, and requires the user to verify the new fingerprint out of band before continuing. This is what satisfies the requirement that a change in a verified user's key material forces renewed verification.

If the published keys cannot be fetched from the server, because the device is offline or the server failed, the client tells the user the keys cannot be checked and prevents them from acting on them.

**Stale keys are the harder case.** Verifying a key is, by design, a decision to trust it indefinitely. There is no expiry and no revocation list, because either would require an authority this architecture deliberately does not have. A key therefore remains trusted long after the peer has stopped using it.

This matters precisely when a peer's password is compromised and they rotate in response. Their old keys are exactly the ones the attacker holds, so the attacker's interest is in keeping those keys in circulation: when Bob comes to verify Alice's new fingerprint, the server offers him the old entry he already verified. Nothing cryptographic separates the two. Both are keys Alice genuinely published and signed, and the nickname is almost certainly unchanged, so the familiar name is no signal at all.

The defence is presentational rather than cryptographic. Each known-users entry records its version and the date its key was verified, and the client surfaces both wherever the entry is used. The date alone is a weak signal: if the attacker waits a few months after the re-verification, the old entry and the new one both read as verified some months ago, and nobody remembers the exact day. The version is a small number the user can remember. The AEAD covers it, so a replayed entry still carries the version it was written with: an entry reading version 1 for a peer the user has already re-verified is visibly an old one. Where two entries for the same peer are present, the client uses the one with the higher version, deleted entries included: if the highest version is deleted, the peer counts as not verified, rather than falling back to an older live entry the server still serves. A new entry takes its version only once the list is fully synchronised, so an entry the server withheld can't later outrank it. This still relies on the user remembering the version, and is not foolproof.

A device keeps every known-users entry it has received for as long as the user stays logged in. The server can mark an entry deleted but can't remove it from the device, and can't place an older entry's payload under its row identity, since the identity is bound in as associated data. So a session that has seen the newer entry keeps using it, and a replayed older one never outranks it, with no reliance on the user. The user's memory of the version is the only defence on a device without that history, such as a new one or one that has logged out. No design closes this without some state the server can't roll back, since a device holding only the password acts on whatever the server serves, and a replay of genuinely authored data is indistinguishable from the current state.

## 8. Sharing and access control

### 8.1 Granting access

Bob, who owns wallet `W`, grants Alice access to it. Each of them must have verified the other as in Section 7: Bob to know which key to encrypt to, Alice to know whose signature she is accepting. A greeting link only runs one way, so they exchange one each.

1. Bob's client re-verifies Alice's keys (Section 7.4).
2. It computes `(secret, cipher) = Encap(PK_E_alice)` and wraps the domain key as in Section 6.1, yielding `ENC_DOM_KEY`.
3. It uploads an access grant: `(wallet_id, user_id, granted_by, access_level, granted_at, cipherSuite, cipher, ENC_DOM_KEY, sig)`, where `granted_by` is Bob, `granted_at` is when this grant was issued, `cipherSuite` names the `KGenE`, `KDF` and `SymEnc` suites the domain key was wrapped under (Section 4), `KGenE` being the one Alice's account names, and

   ```
   sig = Sign(join(wallet_id, user_id, PK_S_alice, granted_by, access_level, granted_at, cipherSuite, cipher, ENC_DOM_KEY), SK_S_bob)
   ```

   with `granted_at` in ISO 8601.

4. When Alice's client receives the grant, it verifies `sig` against the signing key and under the signature suite her known-users entry for Bob recorded, recovers the shared secret with `Decap(SK_E_alice, cipher)`, unwraps `DOM_KEY_W`, and can read the wallet. A grant from someone Alice has not verified stays unreadable until she does.

`sig` covers every field of the grant except its row `id`, `op_time` and `deleted`. The signature binds the grant to Alice's _signing key_, not merely to her user id. A server that swapped which user an id refers to, altered the access level, or wrapped a domain key of its own choosing for Alice, which `Encap` lets anyone do with her public `PK_E`, would invalidate the signature. The three fields left out are synchronisation metadata: `deleted` has to stay writable by Alice, who drops a grant to leave the wallet, and none of the three changes which key the grant opens to.

Leaving `op_time` and `deleted` unsigned means the server can serve an old grant again as if it were current. Alice's client therefore keeps two facts about the grant each domain key came from: who issued it, and its signed `granted_at`. It keeps them for as long as she stays logged in on that device, even after that grant is dropped, and accepts a grant that would replace the key only as follows.

| The current key came from | A grant issued by | Is accepted when                                                          |
| ------------------------- | ----------------- | ------------------------------------------------------------------------- |
| no grant yet              | Alice herself     | always                                                                    |
| no grant yet              | a verified peer   | no grant Alice issued to herself is stored for the wallet, deleted or not |
| a grant from Alice        | Alice herself     | it is that same grant, or its `granted_at` is later                       |
| a grant from Alice        | a verified peer   | never                                                                     |
| a grant from peer `P`     | `P`               | it is that same grant, or its `granted_at` is later                       |
| a grant from peer `P`     | Alice herself     | always                                                                    |
| a grant from peer `P`     | another peer      | never                                                                     |

Of several acceptable grants, one Alice issued to herself comes first, and then the latest `granted_at`. A grant Alice issued to herself takes precedence because a wallet she created is hers.

Every time the owner issues a grant for a user on a wallet, rewrapping included, `granted_at` is set later than that grant's previous value. A replayed grant is therefore always older than the one it would replace, and never rolls a holder back to a retired key (Section 8.3). A grant a verified peer issued for a wallet id that belongs to someone else never replaces the key Alice holds for it.

A grant dated more than 5 minutes ahead of a clock is refused, on the same margin as `op_time` (Section 6.2). Without that bound, someone holding Bob's old password could sign a grant dated years ahead and leave every grant Bob issues after it looking older, which would keep the wallet unreadable to Alice. The server refuses to store such a grant, and Alice's client refuses to accept one, which is the check that counts: a server helping the attacker skips its own. A refused grant sets neither fact, so it raises no floor, and Alice's client checks it again later, so a grant dated a few minutes ahead is accepted once her clock reaches it.

On a device that holds nothing for a wallet yet, the first grant that verifies sets these facts. A server that delivers a verified peer's grant for someone else's wallet id first gets its key installed, but every row of the real wallet then fails to open under it, and the wallet appears empty. The covert adversary of Section 2.1 avoids a manipulation this visible.

Once Bob and Alice have verified each other, sharing any further wallet repeats only steps 1–4 and never the out-of-band exchange.

### 8.2 Read and write access

`access_level` is stored in plaintext and is the one access decision the server makes about a wallet's data: it rejects writes to a wallet from a user whose grant is read-only.

A grantee can drop a grant they hold, which is how they leave a wallet. They can change nothing else about it, and they can't restore one that was dropped.

Only a wallet's owner, the user who created it, issues grants on it. A user with write access writes to its data but does not share it further. The server enforces this: it accepts a new grant, or a change to one, only from the wallet's owner. So every grant on a wallet is one its owner can drop, and one the owner's next rotation either rewraps or leaves under the retired key.

When the owner leaves a wallet, the wallet and every grant on it are soft deleted, like any other deletion (Section 6.2). For every other holder this is the same as having their access revoked: their device still holds a decrypted copy, which they can delete or fork.

A user can fork any wallet they hold, their own included, at any time. Their client uploads its copy as a new wallet, under new identifiers and a new domain key, owned by them and shared with no one. This is also how a wallet locked for good by an unfinished rotation (Section 8.3) is recovered: anyone it was shared with forks it, and can then share the fork back with the original owner. The original owner themselves could fork it from another device holding a decrypted copy, although in that case they might prefer taking over the rotation (Section 8.3).

This is server-enforced and not cryptographic. An adversary controlling the server can disregard it, and a read-only user who holds the domain key can produce a validly encrypted row that other clients will decrypt without complaint. We accept this, for a reason specific to this threat model: write integrity is already unattainable against an adversary that controls the server (Section 2.3), since it can delete, roll back or refuse any row regardless of who signed it. A cryptographic write-permission scheme would add a second keypair per wallet and a signature on every row to defend a property the system does not otherwise have. Confidentiality — the property this design does provide — is unaffected either way: a read-only user is a user who has been given the ability to read.

The distinction is therefore honest as a feature and not offered as a defence.

### 8.3 Revocation and key rotation

Removing an access grant does not revoke anything. The revoked user may have kept the domain key, and — being a local-first client — certainly holds a decrypted copy of everything they could previously read. Revocation must therefore change the key.

To revoke:

1. The owner sets a rotation flag on the wallet, naming the one session that will perform the rotation. While the flag is set, the server refuses the wallet to every other session, including those of the owner. It accepts no write from them, so a client that has not yet learned of the rotation cannot write under the superseded key, and it serves them none of the wallet's contents, so they don't download rows re-encrypted under a key they can't open yet. The flag is server-enforced and not cryptographic. The server can set one on a wallet nobody is rotating, or hide one that is set, but both amount to withholding the wallet, which it can do anyway.
2. The client displays the complete list of users who hold access and requires the owner to confirm who keeps it after the rotation, dropping anyone they no longer trust or want to give access to. The client keeps the confirmed list with the rotation, so a rotation that resumes later uses the same one.
3. It generates `DOM_KEY_W' = PRG(32)`.
4. It decrypts every row of the wallet under the old key, deleted rows included, and re-encrypts it under the new one, uploading the results. Until every upload is acknowledged, the server holds rows under both keys, so the client opens a row it receives under either one.
5. It rewraps `DOM_KEY_W'` for exactly the users confirmed in step 2, whatever grants the server serves meanwhile, re-verifying each one's keys first (Section 7.4), and writes the new grants.
6. It clears the rotation flag.

```mermaid
sequenceDiagram
  participant O as Owner's rotating session
  participant S as Server
  participant P as Every other session
  O->>S: 1. Set the rotation flag, naming this session
  S--xP: The wallet is refused, for reads and for writes
  Note over O: 2. The owner confirms who keeps access
  Note over O: 3. DOM_KEY_W' = PRG(32)
  O->>S: 4. Every row, deleted ones included, sealed under DOM_KEY_W'
  O->>S: 5. DOM_KEY_W' wrapped for each confirmed user, after re-verifying them
  O->>S: 6. Clear the flag
  S->>P: The wallet is served again, under DOM_KEY_W'
```

_Figure 7: Rotating the domain key of wallet `W`._

A rotation the owner's device has started is kept on that device until it completes, so it survives the device losing its connection or restarting, and resumes with the same confirmed list. Only the owner can take a rotation over from another of their devices, for example when the first one is lost. That device starts again from step 2, with its own copy of the wallet and a fresh key, and the server moves the flag to its session. Whatever only the lost device held is lost. A client uploading rows under a rotation's new key declares the rotation, and the server stores them only while that client's session holds the flag, so a lost device that comes back can't publish anything under its abandoned key. If none of the owner's devices stores the wallet, the rotation can never complete and the wallet stays locked, as a lost password loses the account. Anyone who holds the wallet can still recover its contents by forking it (Section 8.2).

Re-encrypting the entire wallet, rather than leaving existing rows under the old key, is what gives SP 5 its second half. The revoked user's copy of the old plaintext is beyond recall, but a database dump obtained after the rotation decrypts to nothing under the old key. Without step 4, such a dump would still yield the wallet's entire history to anyone holding a superseded key.

Re-encryption is also what makes replay of a revoked grant to the revoked user a non-issue. An adversary who reinstates a deleted grant row hands the revoked user a correctly signed, correctly wrapped copy of a key that no longer decrypts anything stored. The row is not rejected so much as inert. The confirmation in step 2 closes the next avenue, in which an attacker induces a further rotation in the hope of being silently carried into it: the rotation rewraps the confirmed list, not whatever grants the server serves.

Replaying a remaining holder's own pre-rotation grant to them is the opposite case. It would roll them back to the retired key, which the revoked user holds, and everything they wrote from then on would be readable by the revoked user. The signed `granted_at` stops this: step 5 issues each grant with a later `granted_at` than the one it replaces, and a client never accepts a grant older than the one its current key came from (Section 8.1).

No client ever encrypts under a key that has been retired. A client unwraps the domain key from its own grant again whenever its grants change, and it seals nothing under a wallet's key until it has caught up on the grants it holds, so a client that was offline during a rotation seals what it wrote meanwhile under the new key. Where the new grant does not open — because the owner issued it under keys the client has not verified, such as after the owner changed their password (Section 5.4) — the client keeps what it wrote, sends none of it, and tells the user to verify the owner again.

## 9. Subscription

The service is paid for, and payment is the one point at which a real person would ordinarily become linked to a user account. The approach follows Mullvad's [6]: the user account is never identified to the payment process, and whatever association exists is transient by construction.

### 9.1 Payment

A user account stores only the date until which it is paid. A payment goes through a deposit:

1. The logged-in client asks the server for a deposit, which links a random transaction id to the user account and holds nothing else.
2. The user pays, carrying the transaction id as the payment's reference.
3. When the payment arrives, the server extends the paid-until date in proportion to the amount, plus a random 0 to 6 days, rounded up to the next midnight. It then **hard deletes** the deposit.

A deposit nobody pays is deleted after 90 days. A recurring payment keeps its deposit for as long as it runs, since each later payment has to find the account it pays for.

Each payment also appears in the operator's accounting records, which tax law requires and which are kept outside the service. They hold the payment's day, amount and transaction id, and the payer's country where it is known.

The paid-until date is server-controlled and can be altered by an adversary controlling the server. This is accepted: it affects whether the service can be used, not whether data can be read, and falls under the availability limitation of Section 2.3.

### 9.2 Linking a payment to a person

The database links a user account to a transaction id only while the deposit exists: until the payment arrives, or for as long as a recurring payment runs. A single payment is therefore more private than a recurring one. Once the deposit is deleted, the only trace is the paid-until date. An adversary holding both the database and the accounting records can list the payments whose day and amount could have produced it, but the random days spread that list over a week of payments, and every later payment blurs it further, since the database records no amounts.

Whether a transaction id leads to a real person depends on how the user paid. A card, a mobile payment or a bank transfer goes through a payment processor or a bank, which knows both the transaction id and the payer. An adversary who sees a deposit, in a database copy or live on the server, can learn the payer from that party's records. Cash and cryptocurrencies involve no such party, so they allow full anonymity:

- Cash goes by post, with the transaction id on a slip in the envelope. Posted anonymously, nothing ties the id to the sender, even for an adversary that sees every deposit as it is made.
- A cryptocurrency payment shows which address paid. An address leads to a person only through what its owner did with it, so a user paying from an address never tied to their identity can't be traced through it.

## 10. Residual risks

**Delivery of a modified client.** This is the most significant unmitigated risk. The client is a web application served by the same infrastructure the threat model assumes to be compromised. An adversary can serve modified JavaScript to a targeted user, capture the password as it is typed, and bypass every property in this document. No client-side mitigation is effective, since code that verifies its own integrity can be replaced along with everything else.

This is a consequence of how web applications are delivered rather than of anything in this design, and it cannot be closed from inside the application. Two things are planned to give users who want it a verifiable path. **Native builds** are intended specifically so that the artefact can be signed and checked by the platform, outside the application and outside our control. For the browser, we intend to adhere to **WEBCAT** [20], which brings code signing and transparency to web-delivered applications, so that a client can be checked against a published signature rather than trusted because of where it came from.

Neither will be mandatory. A user who simply opens the site gets the same web application with the same exposure, because requiring otherwise would put the product out of reach of most of the people it is for. Verified delivery is available to users whose risk justifies the friction (we hope the friction will become very small with time thanks to WEBCAT), alongside self-hosting, and this section exists so that the choice is an informed one.

**Compromise of the user's password.** Every property collapses to this one secret. The vectors are the familiar ones — an unattended unlocked device, credentials stored unencrypted, a weak password manager, phishing, coercion, brute force — and only the last is addressed cryptographically, by the memory-hardness of the key derivation. The rest are addressed by user practice: full disk encryption, device locking, a reputable password manager, a unique high-entropy password. Under best practice the realistic residual vectors are coercion and phishing, and neither has a technical remedy. Because there is no administrator, a user who suspects compromise must themselves change their password, which also rotates their wallets' domain keys (Section 5.4). A user who does not realise their password leaked will not, and this is a genuine weakness of a design with no privileged role to notice on their behalf.

**Traffic and timing analysis.** The server observes when each client synchronises and how many rows change. Over time this reveals activity patterns — when a user is awake, when they travel, roughly how heavily they use the application — without revealing content.

**Rollback.** As noted throughout, a server can serve stale but genuinely authored data. Clients hold their own copies and will generally supersede such data on the next write, but the design offers no cryptographic freshness guarantee.

## 11. Conclusion

The design presented here holds a user's financial history in a form the operator cannot read, under an adversary assumed to control the operator's infrastructure entirely. It reaches that position by deriving all key material from a password that never leaves the device, encrypting every meaningful field before it is transmitted, rooting inter-user trust in an out-of-band verification the server cannot influence, and using hybrid post-quantum primitives so that today's ciphertext survives tomorrow's cryptanalysis.

Its cost is a set of limitations we prefer to state plainly rather than paper over: a forgotten password is unrecoverable, forward secrecy is out of reach, write permissions are a convenience rather than a guarantee, and a web application cannot defend against its own compromised delivery. Several of these are consequences of the threat model rather than defects within it — a system that could recover a forgotten password would be a system that could read the data.

## References

1. CryptPad Team, XWiki SAS. _CryptPad: End-to-End Encrypted Collaboration Suite_. Whitepaper. <https://blueprints.cryptpad.org/document/whitepaper/>
2. Filen Cloud Dienste UG. _Security Whitepaper_. August 2021. <https://cdn.filen.io/whitepaper.pdf>
3. Proton AG. _How is the private key stored?_ <https://proton.me/support/how-is-the-private-key-stored>
4. Signal. _Safety number updates_. <https://signal.org/blog/safety-number-updates/>
5. Signal. _The PQXDH Key Agreement Protocol_. <https://signal.org/docs/specifications/pqxdh/>
6. Mullvad VPN. _Cash still king_. <https://mullvad.net/en/blog/cash-still-king>
7. Y. Aumann and Y. Lindell. _Security Against Covert Adversaries: Efficient Protocols for Realistic Adversaries_. TCC 2007. <https://eprint.iacr.org/2007/060>
8. C. Percival and S. Josefsson. _The scrypt Password-Based Key Derivation Function_. RFC 7914. <https://datatracker.ietf.org/doc/html/rfc7914>
9. H. Krawczyk and P. Eronen. _HMAC-based Extract-and-Expand Key Derivation Function (HKDF)_. RFC 5869. <https://datatracker.ietf.org/doc/html/rfc5869>
10. A. Biryukov, D. Dinu, D. Khovratovich and S. Josefsson. _Argon2 Memory-Hard Function for Password Hashing and Proof-of-Work Applications_. RFC 9106. <https://datatracker.ietf.org/doc/html/rfc9106>
11. NIST. _Secure Hash Standard (SHS)_. FIPS 180-4. <https://csrc.nist.gov/pubs/fips/180-4/upd1/final>
12. Y. Nir and A. Langley. _ChaCha20 and Poly1305 for IETF Protocols_. RFC 8439. <https://datatracker.ietf.org/doc/html/rfc8439>
13. S. Arciszewski. _XChaCha: eXtended-nonce ChaCha and AEAD_XChaCha20_Poly1305_. draft-irtf-cfrg-xchacha-03. <https://datatracker.ietf.org/doc/html/draft-irtf-cfrg-xchacha-03>
14. NIST. _Module-Lattice-Based Key-Encapsulation Mechanism Standard_. FIPS 203. <https://csrc.nist.gov/pubs/fips/203/final>
15. NIST. _Module-Lattice-Based Digital Signature Standard_. FIPS 204. <https://csrc.nist.gov/pubs/fips/204/final>
16. NIST. _Digital Signature Standard (DSS)_. FIPS 186-5. <https://csrc.nist.gov/pubs/fips/186-5/final>
17. _Concrete Hybrid PQ/T Key Encapsulation Mechanisms_. draft-irtf-cfrg-concrete-hybrid-kems. <https://cfrg.github.io/draft-irtf-cfrg-concrete-hybrid-kems/draft-irtf-cfrg-concrete-hybrid-kems.html>
18. NIST. _SHA-3 Standard: Permutation-Based Hash and Extendable-Output Functions_. FIPS 202. <https://csrc.nist.gov/pubs/fips/202/final>
19. K. Davis, B. Peabody and P. Leach. _Universally Unique IDentifiers (UUIDs)_. RFC 9562. <https://datatracker.ietf.org/doc/html/rfc9562>
20. Freedom of the Press Foundation. _WEBCAT: Web-based Code Assurance and Transparency_. <https://webcat.tech/>
21. H. Krawczyk, M. Bellare and R. Canetti. _HMAC: Keyed-Hashing for Message Authentication_. RFC 2104. <https://datatracker.ietf.org/doc/html/rfc2104>

## Appendix A — Changelog

**0.1** — Initial draft. Merges previous drafts related to security and access control, incorporating the reference notes written for a related admin-mediated architecture, and records the decisions taken on revocation semantics, access levels, known-user storage, and username handling.
