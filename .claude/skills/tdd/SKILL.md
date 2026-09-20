---
name: tdd
description: Drive a change through spec, tests and implementation — clarify the design with the user until no edge case is left, write the tests from that spec before the code, explore competing designs with subagents, then implement and verify. Use when fixing a bug, implementing a new feature of any complexity, changing behaviour the rest of the system depends on, or whenever the user asks for test-driven development.
---

# Test-driven development

Write the spec first, the tests second, the code third. The tests exist to prove the spec holds, so a spec you never wrote down gives you tests that only prove the code does what it already does.

This skill is generic. Read the project's own documentation for its test commands, file layout and conventions, and follow those over anything here.

## When to use it

Use the whole workflow for a bug fix, a new feature, a change to a security, permission or data-integrity path, and anything the user calls complex.

Skip to the last phase for a change that cannot break behaviour: formatting, renames a compiler verifies, documentation, comments.

## Phase 1 — Interrogate the design

Do not write anything until you can state what the change does in every case. Ask the user, and keep asking until you and they describe the same behaviour. This is the phase that pays for itself: a design question answered now costs one message, and answered after the implementation costs a rewrite.

Ask about, at minimum:

- **The goal behind the request.** What the user wants to be true afterwards, not the change they proposed. The proposed change is a hypothesis about how to get there.
- **Inputs and their bounds.** Empty, one, many, huge. Null, missing, malformed. Duplicates. Wrong types from an untrusted source.
- **Ordering and concurrency.** Two callers at once, a retry, an out-of-order arrival, a partial failure halfway through.
- **State transitions.** What happens when the operation runs twice. What happens when it runs against state that is already in the target state.
- **Failure.** What the user sees, what is rolled back, what is left behind.
- **Boundaries with the rest of the system.** What existing behaviour must not change, and who else reads or writes the same data.
- **Scope.** What is explicitly out of scope for this change.

Ask several questions at once rather than one per message. Propose the answer you would pick and ask the user to confirm or correct it — that is faster for them than an open question, and it surfaces where your reading differs from theirs.

Stop asking when a new question no longer changes what you would build.

Then write the spec down, in the scratchpad or in the conversation: one line per rule, each one a statement that is either true or false about the finished system. Show it to the user before moving on. That list is what the tests will assert.

## Phase 2 — Explore competing designs

Your first design is the one you thought of first, not the best one. For anything beyond a small, local change, get alternatives before you commit.

Spawn two or three `general-purpose` subagents in parallel. Give each the spec and the relevant files, and ask for a design: the shape of the change, the files it touches, the trade-offs it accepts, and what it makes hard later. Do not tell any of them what you would do — a leading prompt gets you agreement, not an alternative.

If they all converge on the same design, it is settled and you can move on quickly.

Where they differ from each other or from your own design, do not pick yet. Your context is what produced your design, so choosing on your own reading just re-runs the same bias. Make the designs argue instead: send each subagent the competing proposals, yours included and unlabelled, and ask it to say where its own design is wrong, where the others are wrong, and what it would have to see to change its mind. Read the rebuttals, then pick.

What you are after is the arguments, not a vote. A rebuttal that names a concrete case the other design breaks on is evidence; a rebuttal that restates a preference is not. Taking the best part of each design is usually the right answer; say which parts came from where, and say which objection you accepted and which you overruled.

Do the same for the implementation when the change is large or the approach is genuinely uncertain: let subagents build competing versions, read them, and take the one that is simplest to test.

Read every subagent result yourself before acting on it. A subagent's confidence is not evidence.

## Phase 3 — Choose the tests

Pick the fewest tests that prove the spec holds. Every rule from Phase 1 that is worth defending gets exactly one test; a rule that no test covers is a rule you have decided not to defend, which is a legitimate choice you should state.

Before adding a test, weigh three things:

- **Cost of a regression.** Crypto, permissions, money and data integrity rank highest. A cosmetic detail ranks lowest.
- **Likelihood of a regression.** Permissions and business logic change often. Low-level code whose behaviour is obvious from reading it rarely does.
- **Maintenance cost.** A test that is hard to read or fragile gets disabled when it fails, not fixed.

### Which level to test at

Aim for two levels, and be suspicious of everything between them.

- **The low level**, for critical functions: crypto, permission checks, parsers, money and date arithmetic, anything whose behaviour is hard to read off the code. These get direct unit tests, including their edge cases.
- **The highest level the project can actually test**, for flows: a test that drives a whole user-visible operation end to end and asserts the state it leaves behind.

Work out where that ceiling is for this project before choosing, from its architecture and its tooling, not from what testing would be ideal. A project with no browser driver cannot assert on rendered DOM, so its ceiling is the composable, the store or the API call underneath the component. Say out loud what the ceiling is and why, so the choice is reviewable.

A test in between — one that covers several units but not a whole flow — has to earn its place. For each one, ask whether it could be replaced by extending a higher-level test, or by a couple of lower-level tests on the pieces it spans. Keep it only when neither works: usually when the interaction between the units is itself the risk and the full flow is too slow or too awkward to reach it.

### Existing tests are part of the change

Read the tests that already cover the area before writing new ones, at every level, and judge them by the same rules. Then:

- A new test that overlaps an existing one → extend the existing test rather than adding a second.
- Several existing tests covering pieces of one flow the project can test end to end → merge them into that flow's test.
- An existing test that asserts incidental detail, tests a copy of the logic, or covers a rule nobody would defend → fix it or delete it.
- An existing test that your change makes obsolete → delete it, and say so.

Deleting a test is a reportable decision. Name each one and why it went.

### Rules for a test at any level

A test must call the real function it covers. A hand-written copy of the logic only proves the copy behaves as written. When a function needs real infrastructure — a database, a clock, a network peer — to answer for it, give it that infrastructure in the suite the project reserves for those, rather than mocking away the thing under test.

Prefer one test per rule over one test with many assertions: a failure then names the rule that broke.

## Phase 4 — Write the tests first

Write them before the implementation exists. Use stubs and `TODO:` notes where the code they call is not written yet. Name each test after the rule it proves, in the spec's own words.

A bug found by hand gets a failing test that reproduces it before it is fixed, as long as that test is worth keeping by Phase 3's criteria. When it passes after the fix, it proves both that the bug is gone and that the diagnosis was right.

## Phase 5 — Implement

Write the code. Follow the project's conventions over your own habits.

Keep the tests as they are. If implementing shows a test was wrong, say which spec rule was wrong and fix the rule first — that is a design change, and it belongs in the report. Never edit a test only to make it pass.

## Phase 6 — Run and diagnose

Turn the tests into runnable code and run them. For each failure, find which assumption was wrong before changing anything, then fix the code or the spec accordingly.

Then run the project's full test suite, its type checker and its formatter. A change that passes its own tests and breaks someone else's is not finished.

## Phase 7 — Report

Report what changed, what the tests prove, and what broke. Say which existing tests you merged, rewrote or deleted, and why. Skip the narration.

End with the **edge cases found along the way**: every case the implementation surfaced that Phase 1 did not settle, with the choice you made for it. Do not stop work to ask about one of these — pick the behaviour that fits the spec best, note it, and carry on. This matters most when you are working unsupervised for a long stretch.

The exception is a case where every available choice could lose data, break a security property or contradict a rule the user gave you. Stop and ask about that one.

## Pitfalls

- Writing the tests after the code. They will then assert what the code does, including its bugs.
- Testing the mock instead of the function. If the test would still pass with the function's body deleted, it proves nothing.
- One giant test for the whole feature. It tells you something broke, not what.
- Asserting on incidental detail — a message's wording, a key's order, a timestamp — which makes the test fail on changes that are not regressions.
- Treating a green suite as proof the spec holds. It proves the rules you wrote tests for hold.
- Letting Phase 1 become an interview the user did not want. Ask everything that changes the work, in as few messages as possible, and then build.
