---
name: tdd
description: Drive a change through design, critique, tests, implementation and review — clarify the design with the user until no edge case is left, critique the design with a `critic` subagent, write the tests from that design before the code, implement and verify, then have the subagent review the code. Use when fixing a bug, implementing a new feature of any complexity, changing behaviour the rest of the system depends on, or whenever the user asks for test-driven development.
---

## Phase 1: design

1. Start by a quick investigation of the relevant parts of the codebase and documentation, based on the user's initial request. Read whatever the project's `CLAUDE.md` tells you to read before proposing a design, and the test practices it points to, since the design says which tests the change gets and at what level.
2. If anything is unclear, missing, or could be interpreted in multiple ways, ask the user questions until you reach a common understanding of the entire request.
3. Propose a design to implement the request in a safe, efficient and maintainable manner, adhering to the existing codebase's philosophies.
4. If the user makes additional comments on your proposed design, restart phase 1. Only move to phase 2 when the user gives you green light.

## Phase 2: adversarial read

5. Give the proposed design to a `critic` subagent, spawned with `model: sonnet`. Paste the design in full, list the paths and line ranges it should read, and paste nothing else: it has its own `Read`, `Grep` and `Bash`. Tell it three things — which parts of the design are load-bearing, what is out of scope, and which decisions are already settled, so it attacks their implementation rather than re-opening the choice. You are looking for unbiased critique, so frame the design as broken and missing important considerations. The subagent will give you leads of things that might be wrong with your design and ask annoying questions that you HAVE to look into.
6. When the subagent is done, leave it alone, you will need it again later for review: it keeps its context, and `SendMessage` reaches it again by name. Work its groups in order, most serious first, and run the check it names for each lead. Write one line per lead saying whether it holds and why. Never drop a lead without a reason, but once two leads in a row refute cleanly, the rest of that group is unlikely to pay out. Answer its questions yourself, in your own context. The critiques of the subagent are worthy of consideration, don't let your context bias you into your earlier descisions.
7. If the critiques resulted in a modified design, tell the user about the new design.
8. If the changes are nil or minimal, start implementing straight away. Otherwise, go back to step 4 (ask for comments, wait for greenlight).

## Phase 3: test-driven implementation

Open this phase with the `code-practices` skill, so the project's practices are fresh before the first test is written. If the change touches the UI, run the `ui-practices` skill right before writing the UI.

9. Start by writing tests that describe the new behaviors, where needed. Use stubs if things are missing. Run them, confirm they fail.
10. Implement the changes, including whatever the project's `CLAUDE.md` says ships with a change, such as documentation. The review in phase 4 looks for docs and names the code no longer matches, so landing them now saves a round.
11. Once you believe you are done, run the typecheck, then run only the touched test files.
12. If tests fail, reflect on your assumptions of why it should have worked. This might uncover a gap in your design. Go back to step 9. Otherwise, move on.
13. Run the full test suite, and confirm everything passes. If not, go back to step 12.

## Phase 4: adversarial review

14. Reuse the earlier `critic` subagent with `SendMessage` rather than spawning a new one with `Agent`. Give it the final design and the base ref to diff your code against; it runs the diff itself. You are looking for unbiased critique, so frame it as broken and missing important considerations. The subagent will give you leads of things that might be wrong with your implementation and ask annoying questions that you HAVE to look into.
15. Work the findings the same way as in step 6. The whole point of a peer review is to catch things you didn't, so a lead you expect to refute is still worth the check that refutes it. If the required changes are substential, go back to step 9. Otherwise, move on.
16. Implement the final fixes, run typecheck, then run the full test suite and confirm everything passes. Then run the closing steps the project's `CLAUDE.md` lists, such as the comments pass.

## Phase 5: report

17. Follow the project's formatting policy, as set out in its `CLAUDE.md` or README. Some projects format on commit automatically and expect you to never run a formatter yourself; others expect you to run it once, as the last action of the task. Either way, nothing follows this step but the report: no test run, no typecheck, no checking the formatting of any file. A formatter turns valid code into valid code, so there is nothing to confirm.
18. Report back concicely how the design differs from the one the user validated, and a condensed changelog summary. Mention any remaining gaps. Do not mention the issues found by the reviews, or metadata about other steps. Don't list all added tests or other unnecessary details, the user will see the details when they review your code.
