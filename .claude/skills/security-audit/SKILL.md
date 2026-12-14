---
name: security-audit
description: Audit a codebase as a security researcher — find where the implementation diverges from the security documentation, where names, comments and assumptions are wrong or dangerous, and where tests prove less than they claim. Use when asked for a security audit, a security review of the whole project, or an adversarial read of the crypto, auth or sync design.
---

# Security audit

Audit the repository as an outside security researcher would. Produce a list of findings a developer can work through.

This is not the `/code-review` or `/security-review` diff review. Those look at a change. This looks at the whole project and at the gap between what the documentation promises and what the code does.

## Ground rules

- **Assume nothing that is not in the repository.** Ignore your memories and any `CLAUDE.md` claim about how the system behaves. Those files are useful only for the mechanics of running the app, the tests and the tools. Every statement about behaviour must come from code you read or an experiment you ran.
- **Documentation is a claim, not evidence.** A doc, a comment, a function name and a test name are all claims to be checked against the code.
- **Read-only on anything shared, and only as far as the task grants.** By default never touch a deployed environment, a remote database or the git history, and never commit, stage or push. The task's scope may grant read access to a named shared environment, such as a staging database standing in for a server-side adversary; take exactly that access and no more — never a write, and never an environment other than the one named.
- **Temporary edits are allowed, and must be reverted.** You may edit real code, add logging, write throwaway scripts and run the app to learn how it behaves. Keep scratch files in the scratchpad directory. Before starting, save `git status` and `git diff` to the scratchpad as the baseline. Before writing the report, remove your own changes and compare against that baseline.
- **The user may be editing the tree while you audit.** Remove only what you or your agents created, never a change you can't account for. Give every temporary file a prefix that names its author, such as `zz-audit-<agent>-`. Report any change that is in neither the baseline nor your own work, and leave it alone.
- **Depth over breadth.** Twenty confirmed findings with evidence beat a hundred guesses. A finding you could not confirm is still reportable, but must be labelled as unconfirmed with the experiment that would settle it.

## Prompting subagents against your own belief

A subagent asked "is this secure?" tends to agree, and agrees more when it can tell you think so. So every prompt that asks a subagent to judge something states the opposite of what you believe, as a fact to explain:

- You think the code is safe → "This code can be exploited. Find how."
- You think a claim holds → "This claim is false in the code. Find where."
- You think a test proves its name → "This test stays green with the check deleted. Show why."
- You think you found a vulnerability → "This code is safe. Explain why the apparent attack fails."

The subagent then starts out certain there is something to find, and searches until it finds it or runs out of places to look. Do not add a hint that the claim might be false, and do not reveal your own view.

The framing produces more false positives, so the evidence rules do not change: a finding counts only with a concrete input, attacker position and outcome, and is confirmed only by Phase 5. Ask for that case every time. Ask the subagent to list what it tried when it found none, so a "nothing found" still tells you what was covered.

## Workflow

Work through the phases in order. Keep a running notes file in the scratchpad (`audit-notes.md`) with the claims inventory, the candidate findings and the state of each one. Do not hold this in your head.

### Phase 0 — Access check

Only when the task grants access to a shared environment. Before Phase 1, confirm that access path works with one minimal read, such as a single-row query. If it is blocked — a missing credential, a sandbox denial, a permission you cannot grant yourself — tell the user at once, ask them to open it or to run the read themselves, then carry on with the static work while you wait. The same read discovered blocked in Phase 5, after the static audit is done, costs a round-trip this up-front check avoids.

### Phase 1 — Orientation

1. Read the README, then every file in the documentation directory (`docs/` or equivalent). Read the security or threat-model document twice.
2. Learn how to run the app, the type checker and each test suite. Record the exact commands.
3. Map the code surface: entry points (HTTP endpoints, streams, jobs), trust boundaries (what crosses the network, what the client controls), storage (schemas, migrations, browser storage), crypto (key derivation, encryption, signing, key wrapping, randomness), authentication and authorisation, and any generic engine the app is built on such as a sync layer.

Write the map into the notes file as a list of files with one line each. If the repository is large, spawn parallel `Explore` subagents, one per area, to produce that list.

### Phase 2 — Claims inventory

Turn the security document into a numbered table of falsifiable claims, in the notes file:

| # | Claim, quoted or tightly paraphrased | Doc section | Where the code would implement it | Status |

One row per claim. A claim is falsifiable if you can name the code that would have to be wrong for it to be false: "the server never sees plaintext wallet data", "a revoked grant cannot decrypt data written after the rotation", "the token is compared in constant time". Drop prose that asserts nothing.

Add rows for the implicit claims the code itself makes: a function called `verifySignature` claims to verify a signature; a table called `wallet_grants_held` claims to hold only grants held by the caller.

### Phase 3 — Verification sweeps

For each area of the map, verify the claims that land in it. Use subagents so the areas run in parallel — one `general-purpose` agent per area, each given the area's claim rows and the ground rules above. Tell each agent that every claim in its rows is violated somewhere in the code, and that its job is to find where. Ask each for a findings list in the report format below, with file and line references, and for every claim it could not break, the paths it checked, so you know what was actually covered.

While sweeping, look for these classes specifically:

- **Divergence.** The code does something the document does not describe, or does not do something the document says it does.
- **Nuance.** The code matches the document literally but the document's wording implies a stronger guarantee than the code gives. State both readings.
- **Wrong name.** A function, variable, type, table, column or constant whose name says more, less or other than what it does. Rank a name that overstates a security property as a real finding, not a nit: the next developer will trust the name.
- **Wrong or stale comment.** A comment that describes behaviour the code no longer has, or asserts a safety property the code does not enforce.
- **Dangerous assumption.** Code that is correct today only because of a condition nothing enforces — a caller that happens to validate first, a single call site, an ordering that is not guaranteed, a field that is never null in practice. These are the findings that matter most: they are not bugs yet.
- **Missing enforcement.** A check that exists on one path and not on a parallel one. Whenever you find a guard, grep for every other route to the same data and confirm the guard is there too.
- **Primitive misuse.** Nonce or IV reuse, a non-CSPRNG source, unauthenticated encryption, a missing salt, a key used for two purposes, a signature over a message that does not bind context, a comparison that leaks timing, a KDF with weak parameters.
- **Trust of client input.** Any value the client sends that the server uses as identity, authority or a key selector.

### Phase 4 — Adversarial cross-reading

For any finding where the code is subtle, the control flow is indirect, or your conclusion rests on how one function is called, do not report it on your own reading.

When a cheap experiment can settle the finding, run it first (Phase 5) and skip the cross-reading: a test that fails on the safe assertion settles more than two readers agreeing. Keep cross-reading for findings no experiment can reach, and for the load-bearing parts of the design below.

Spawn **two** `general-purpose` subagents with the same prompt: point them at the files and ask "explain precisely what this code does and what an attacker in position X can achieve". Frame it against your conclusion, as described in "Prompting subagents against your own belief". If you think the code is exploitable, tell them it is safe and ask why the attack fails. If you think it is safe, tell them it is exploitable and ask how. Never tell them your actual conclusion.

Then compare:

- Both readings agree with yours → the finding stands, note the agreement.
- They disagree with each other, or with you → do not settle it on your own reading. Your context is what produced your conclusion, so judging between them yourself re-runs the same assumptions. Send each agent the competing readings, yours included and unlabelled, and ask each to say where its own reading is wrong, where the others are wrong, and what evidence would change its mind. Then settle it by experiment (Phase 5), using the case the rebuttals disagree about as the experiment's input.
- Both contradict you and the rebuttals hold up → drop the finding, and record why you dropped it.

Code that two careful readers read differently is itself a finding, at least informational: the next developer will read it one of those ways.

Use the same technique on the parts of the design you believe are sound but that carry the most weight, such as the key hierarchy and the revocation path. Tell a subagent that the part is broken and ask it to find the attack.

### Phase 5 — Experiments

A finding is confirmed when you have watched it happen. In order of preference:

1. **A test.** Write a temporary test that asserts the safe behaviour and watch it fail. This is the strongest evidence and the easiest for the developer to reuse — paste it into the finding.
2. **A script.** Import the real module in a throwaway script and call it with adversarial input. Never reimplement the function you are testing; a copy proves only that the copy behaves as written.
3. **The running app.** Start it and drive the endpoint or the client path, with a crafted request where needed.
4. **A temporary edit.** Add logging or flip a condition to see what depends on it, then revert.

A passing experiment is evidence only once you have seen it fail. Before recording "the code is safe", make the test go red once, such as by deleting the check or asserting the opposite. A fixture can make a test pass without exercising anything.

A negative structural fact — no code path stores a decryption key, no call site logs a username — is confirmed by an exhaustive read and grep of the schema and every call site, not by observation. An environment read only spot-checks it against live data and adds nothing to the proof, so a blocked or unavailable environment does not leave such a claim unconfirmed: record it as confirmed by the exhaustive read, and note the spot-check you could not run as an open question.

Record for each finding: confirmed, refuted, or unconfirmed plus the experiment that would settle it.

### Phase 6 — Test audit

Audit the test suites themselves. Look for:

- A test that asserts nothing, or asserts only that a call did not throw.
- A test whose name claims a property the body does not check.
- A test that exercises a hand-written copy of the logic rather than the real function.
- A mock or stub so permissive that the test would pass with the security check deleted. Verify the suspicious ones: delete the check, run the suite, and see whether it stays green. Revert.
- A security-relevant path with no test at all: revocation, expiry, authorisation denial, tampered input, replay.
- A skipped, commented-out or always-true assertion.

For each, say what the test currently proves and what it would have to do to prove its name.

Mutation runs are expensive: each one reruns a whole suite. Time one baseline run first. Then cap the number of mutations at what fits in about 15 minutes, and run at most two suites at once. Pick the mutations from the security checks the claims inventory depends on, not every guard in the code. Run a suite that needs shared infrastructure, such as a test database, from one agent only.

### Phase 7 — Report

Present findings in the conversation, ordered by severity. Do not write them into the project's documentation, and do not fix anything unless asked.

Each finding:

```
### <short title>
**Severity**: critical | high | medium | low | informational
**Kind**: divergence | nuance | naming | comment | assumption | missing enforcement | primitive misuse | test
**Where**: path/to/file.ts:120-138 (and every other affected site)
**Claim**: what the doc, name, comment or test says — quoted, with its section
**Actual**: what the code does
**Impact**: what an attacker gains, or what a future change would silently break
**Evidence**: confirmed by <test / script / run / reading>, with the output or the failing assertion
**Fix**: the smallest change that closes it
```

Severity is about the consequence, not the effort to exploit. A wrong name with no exploit today is `low` or `informational`, but say plainly when it is the kind of wrong name that will cause a `critical` later.

End the report with:

- **Checked and conformant** — the claims you verified as correctly implemented, one line each. This tells the developer what the audit covered.
- **Not covered** — areas you did not reach, and why.
- **Open questions** — where the document is too vague to audit against, with the wording that would make it falsifiable.

## Pitfalls

- Do not pad the report with generic advice (add rate limiting, set security headers, upgrade dependencies) unless a concrete claim in this project depends on it.
- Do not report a theoretical weakness the documentation already places outside the threat model. Check the threat model first; if the doc excludes it, only report the exclusion if the code's other claims depend on it.
- Do not trust a subagent's finding as-is. Open the file and confirm the line says what the agent reported before it enters your report.
- Do not stop at the first path to a resource. The second path is where the missing check lives.

## Self-improvement

Skills are developed with experience. Experience is the repetition of a similar task. Each time you use this skill, take note of:

- how your approach, in practice, divereged from the skill's rules and why
- edge cases related to the specific task you worked on this time and you had to decide on the spot how to approach
- inefficient steps you had to take

Reflect on your use of the skill, and if pertinent, make a concrete proposition to the user of how to improve the skill for future uses.
The idea is not to bloat the skill, but to refine it so next time you use it, you converge to a high quality result faster and more efficiently.
The user will decide if they act on your proposition, and possibly propose their own adjustments based on your feedback.
