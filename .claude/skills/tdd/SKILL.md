---
name: tdd
description: Drive a change through spec, tests and implementation — clarify the design with the user until no edge case is left, write the tests from that spec before the code, explore competing designs with subagents, implement and verify, then have those subagents review the code. Use when fixing a bug, implementing a new feature of any complexity, changing behaviour the rest of the system depends on, or whenever the user asks for test-driven development.
---

# Test-driven development

Write the spec first, the tests second, the code third. The tests exist to prove the spec holds, so a spec you never wrote down gives you tests that only prove the code does what it already does.

This skill is generic. Read the project's own documentation for its test commands, file layout and conventions, and follow those over anything here.

## When to use it

Use the whole workflow for a bug fix, a new feature, a change to a security, permission or data-integrity path, and anything the user calls complex.

Skip to the last phase for a change that cannot break behaviour: formatting, renames a compiler verifies, documentation, comments.

## Prompting subagents against your own belief

A subagent asked "is this correct?" tends to agree, and agrees more when it can tell you think so. So every prompt that asks a subagent to judge something states the opposite of what you believe, as a fact to explain:

- You think the design works → "This design does not work. Find why."
- You think the code is correct → "This code has a bug that breaks the spec. Find it."
- You think a test proves its rule → "This test would still pass with the rule broken. Show how."
- You think something is broken → "This is correct. Explain why the apparent problem cannot happen."

The subagent then starts out certain there is something to find, and searches until it finds it or runs out of places to look. Do not add a hint that the claim might be false, and do not reveal your own view.

The framing produces more false positives, so the evidence rule does not change: a finding counts only with a concrete case that goes wrong. Ask for that case every time. Ask the subagent to list what it tried when it found none, so a "nothing found" still tells you what was covered.

## Working with subagents

A subagent starts cold, and rediscovering what you already read is where most of its tokens go. It can also easily spend a lot of tokens deep thinking, so orient it on precise tasks and ask it to be concise: you do the bulk of the work.

- **Give it a context brief, not a list of files.** Before spawning the first one, write a brief to the scratchpad: the files involved, the functions that matter with their signatures and line ranges, and excerpts of any input document such as an audit or a ticket, the invariants the change relies on, the existing tests and what each test double can and cannot simulate. Every subagent gets the brief and the spec, and opens source files only to check a claim. Tell each subagent to read only line ranges, never whole files. Keep the brief up to date, since Phase 7 reuses it.
- **Make its work survive an interruption.** Ask each subagent to append its findings to its own file in the scratchpad as it goes. A rate limit or a crash then loses minutes, not the whole run.
- **Resume rather than respawn.** Continue an interrupted or finished subagent with `SendMessage`, so it keeps what it already read.
- **Ask for things you will then explore yourself, don't let it explore things deeply.** You might ask multiple subagents to, for exemple, look for flaws. It's better to get a false positive that you refute yourself than having each subagent dive deep to confirm the flaws, then having you also do it to confirm their findings which likely converged.

## Working efficiently yourself

- **Read by range.** Map a large file first by searching it for its declarations, such as function names or `describe(` and `it(`, then read only the line ranges you need. Reading a whole large file usually means reading it twice.
- **Format once as the very last step.** Write valid code and don't spend effort on its style. Run the project-specific formatter in each workspace you touched once, as the very last step of the task: after the last typecheck and tests run, right before reporting back. Never format in between. The formatter rewrites files in ways you can't predict, and a later edit that matches the pre-format text then fails. Do not run tests, then format, then run tests again: trust the formatter to produce valid code as output from valid code as input.
- **Run the smallest suite that answers the question.** While iterating, run only the affected test file, filtered to the tests concerned. Run the full suite, the type checker and the formatter once at the end of a phase.

## Phase 1 — Interrogate the design

Do not write anything until you can state what the change does in every case. Ask the user, and keep asking until you and they describe the same behaviour. This is the phase that pays for itself: a design question answered now costs one message, and answered after the implementation costs a rewrite.

Ask about, at minimum:

- **For a bug, how it was reproduced.** Which screen, which user did what, in which order, and what they saw. A reproduction guessed from the code tests the scenario you imagined, not the one that failed.
- **The goal behind the request.** What the user wants to be true afterwards, not the change they proposed. The proposed change is a hypothesis about how to get there.
- **Inputs and their bounds.** Empty, one, many, huge. Null, missing, malformed. Duplicates. Wrong types from an untrusted source.
- **Ordering and concurrency.** Two callers at once, a retry, an out-of-order arrival, a partial failure halfway through.
- **State transitions.** What happens when the operation runs twice. What happens when it runs against state that is already in the target state.
- **Failure.** What the user sees, what is rolled back, what is left behind.
- **Boundaries with the rest of the system.** What existing behaviour must not change, and who else reads or writes the same data.
- **Scope.** What is out of scope for this change. When the request holds several problems, state the rough cost of fixing each and ask which to fix now, before designing any of them.

Ask several questions at once rather than one per message. Send the first round after a short read of the code, not after a full diagnosis: one answer can make most of the diagnosis unnecessary. Propose the answer you would pick and ask the user to confirm or correct it — that is faster for them than an open question, and it surfaces where your reading differs from theirs.

Stop asking when a new question no longer changes what you would build.

Write the spec to a scratchpad file early, with your proposed answers marked, and ask your questions about that file, so it is written once rather than first in the conversation and again afterwards. One line per rule, each one a statement that is either true or false about the finished system. Show it to the user before moving on. That list is what the tests will assert.

For a change made of several fixes, add a rule for each place two of them meet: each operation run against the state another fix leaves stored, and each value the new code takes from another party. When the change removes code, name the rule that now covers the case it handled. For each piece of state the change adds or alters, add a rule for each existing mechanism that reads it, and for what the user sees before that state settles.

Settle every schema change in this phase and the next. A schema change found later ripples through migrations, fixtures and test doubles, so treat one a review brings as a design change and send it through Phase 2's check before any code.

## Phase 2 — Explore competing designs

Your first design is the one you thought of first, not the best one. For anything beyond a small, local change, get alternatives before you commit. A change that spans several modules, or alters state that existing code reads, is not small. When you do skip this phase, still send the spec to one subagent, framed as broken, before Phase 4.

Ask only about the parts whose shape is genuinely open. For a change made of many independent fixes, most rules have an obvious implementation; list those as settled in the spec and send the subagents the rest.

Spawn two `general-purpose` subagents in parallel. Give each the spec and the context brief (see "Working with subagents"), and ask for a design: the shape of the change, the trade-offs it accepts, and what it makes hard later. Do not tell any of them what you would do — a leading prompt gets you agreement, not an alternative.

If they all converge, resume one of them with `SendMessage` and send it the converged design framed as broken. It already holds the context, so this costs a message, not a spawn. Move on once it cannot name a failing case.

Where they differ from each other or from your own design, do not pick yet. Your context is what produced your design, so choosing on your own reading just re-runs the same bias. Make the designs argue instead: send each subagent one of the competing proposals, yours included and unlabelled, and ask them why their own design is better and where the other is wrong. Read the rebuttals, then pick. Then rewrite the affected spec rules to the chosen design rather than appending the design below them, since Phase 4 and Phase 7 read the rules.

What you are after is the arguments, not a vote. A rebuttal that names a concrete case the other design breaks on is evidence; a rebuttal that restates a preference is not. Taking the best part of each design is usually the right answer; say which objection you accepted and which you overruled.

A point only one subagent raised has not been argued yet, however convincing it reads. Before adopting it, send it to one other subagent as a short message framed as broken. Arguing one point costs a fraction of a design round, and a point adopted unargued is where the review finds a flaw after the code, the tests and the docs are built on it.

Read every subagent result yourself before acting on it. A subagent's confidence is not evidence.

Keep the id of every design subagent. Phase 7 sends them the finished code to review.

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

Write them before the implementation exists. Use stubs and `TODO:` notes where the code they call is not written yet. Name each test after the rule it proves, using a plain-English sentence, without stacked clauses, ambiguous pronouns, or implementation jargon. When an existing test already contains comments, prefer stipping them and writing new ones from the latest understanding of what the test is doing, instead of adding to the existing comments. Only add additional comments when necessary for comprehension.

Extend the test doubles the tests need first, in one pass, from the brief's list of what they cannot simulate, rather than discovering each gap while writing a test.

Then run the new tests once against the unchanged code, filtered to them, and check that each one fails for the reason its name gives. A test that passes now, or fails for another reason such as a typo, proves nothing about the rule. Doing this before implementing is far cheaper than proving the tests afterwards by putting the old behaviour back.

A bug found by hand gets a failing test that reproduces it before it is fixed, as long as that test is worth keeping by Phase 3's criteria. When it passes after the fix, it proves both that the bug is gone and that the diagnosis was right.

## Phase 5 — Implement

Write the code. Follow the project's conventions over your own habits.

Keep the tests as they are. If implementing shows a test was wrong, say which spec rule was wrong and fix the rule first — that is a design change, and it belongs in the report. Never edit a test only to make it pass.

## Phase 6 — Run and diagnose

Turn the tests into runnable code and run them. For each failure, find which assumption was wrong before changing anything, then fix the code or the spec accordingly.

Then run the project's full test suite, its type checker and its formatter. A change that passes its own tests and breaks someone else's is not finished.

## Phase 7 — Review with the design subagents

The subagents from Phase 2 argued over the design, so they know what the code is supposed to do without having written it. That makes them the right reviewers. Resume each one with `SendMessage` rather than spawning a fresh agent, so it keeps its understanding of the design and the arguments it lost.

Send each one the final spec, the design you chose and a slice of the diff, written to its own scratchpad file. Give each reviewer a disjoint slice and its own angle, such as security against an attacker, divergence from the design, and the tests, and ask for one short cross-check of the other slices. Multiple reviewers reading the whole diff with the same questions mostly find the same things. Frame the diff as broken/imperfect: tell them it does not implement the design correctly and that their job is to find where. Ask each one to point out:

- **Divergence from the design.** Code that does something other than what the agent understood the chosen design to be, including cases the spec settled that the code handles differently.
- **Unclear comments and names.** A comment that is wrong, restates the code, or leaves out the one thing a reader needs. A name that says something other than what the thing does.
- **Fragile implementations.** Code that depends on an ordering, a timing, a caller's discipline or an undocumented invariant, and would break silently if someone changed an unrelated part.
- **Untested rules.** A spec rule no test covers, or a test that would still pass with the code under it broken.
- **Anything else it thinks could be done better.** To make the code more maintainable, easier to read, faster, have less dependencies, etc.

Ask for concrete findings, each with the file, the line and the case that goes wrong / could be improved. Tell them not to repeat design objections that were already settled in Phase 2 unless the code shows the objection was right.

If Phase 2 was skipped, spawn one `general-purpose` reviewer with the spec and the diff instead, and ask the same questions.

Judge each finding as you judged the rebuttals in Phase 2: a finding that names a failing case is evidence, a preference is not. Fix what holds up, going back through Phase 4 when a finding reveals a missing test, and rerun Phase 6. When a finding shows the design itself was wrong rather than the code, that is a spec change: fix the rule first and report it.

## Phase 8 — Report

Update the design documentation after Phase 7's fixes, once review can no longer change the design. A document the user asks for up front gets only the rules Phase 1 settled, and is revisited here.

Report what changed, what the tests prove, and what broke. Say which existing tests you merged, rewrote or deleted, and why. Say which review findings you fixed and which you overruled, with the reason for each overruled one. Skip the narration.

End with the **edge cases found along the way**: every case the implementation surfaced that Phase 1 did not settle, with the choice you made for it. Do not stop work to ask about one of these — pick the behaviour that fits the spec best, note it, and carry on. This matters most when you are working unsupervised for a long stretch.

The exception is a case where every available choice could lose data, break a security property or contradict a rule the user gave you. Stop and ask about that one.

## Pitfalls

- Writing the tests after the code. They will then assert what the code does, including its bugs.
- Testing the mock instead of the function. If the test would still pass with the function's body deleted, it proves nothing.
- One giant test for the whole feature. It tells you something broke, not what.
- Asserting on incidental detail — a message's wording, a key's order, a timestamp — which makes the test fail on changes that are not regressions.
- Treating a green suite as proof the spec holds. It proves the rules you wrote tests for hold.
- Letting Phase 1 become an interview the user did not want. Ask everything that changes the work, in as few messages as possible, and then build.

## Self-improvement

Skills are developed with experience. Experience is the repetition of a similar task. Each time you use this skill, take note of:

- how your approach, in practice, divereged from the skill's rules and why
- edge cases related to the specific task you worked on this time and you had to decide on the spot how to approach
- inefficient steps you had to take

Reflect on your use of the skill, and if pertinent, make a concrete proposition to the user of how to improve the skill for future uses.
The idea is not to bloat the skill, but to refine it so next time you use it, you converge to a high quality result faster and more efficiently.
The user will decide if they act on your proposition, and possibly propose their own adjustments based on your feedback.
