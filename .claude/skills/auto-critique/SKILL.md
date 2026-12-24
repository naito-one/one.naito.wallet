---
name: auto-critique
description: Look back at the work just done in this session and find where time or rework were wasted, meaning tokens where wasted (inefficient work), then have a fresh-context subagent find the causes and propose concrete improvements to the skills used, to CLAUDE.md, to the README's conventions, to memory, or a new skill for work that had none. Use when the user asks for a critique, a retrospective or a post-mortem of the work, or invokes it after a task is done.
---

# Auto-critique

Find what made the work just done cost more than it had to, and change what caused it, so the next task of the same kind converges to the same result faster. A critique that ends in "I'll be more careful" changes nothing. Every finding ends in an edit someone can review. The goal of the auto-critique is to take advantage of the fresh context to sharpen your skills or create new ones, all in order to become more efficient while achieving the same quality of result.

## 1. Reconstruct what happened

Go through the session from the first request to the last reply. List:

- The skills invoked, and the phase or rule of each one you were following at each step.
- Every step that was repeated, undone or thrown away: a file read twice, an edit redone, a test rewritten, a subagent restarted, a design reversed, a migration regenerated.
- Every correction from the user, and every question you had to ask that the documentation could have answered.
- Every finding a review or a test surfaced late, that an earlier step could have caught.
- Where subagents spent their tokens, from what they reported doing: rereading what you already knew, overlapping each other, losing work to an interruption.

Estimate the cost of each, even roughly: tokens, wall time, or the number of steps redone. Rank by cost. Small waste not worth a rule is left out.

## 2. Hand the list to a subagent

Your context is the one that made the mistakes, so it can't judge them: it remembers why each choice looked right at the time. Give the list to one subagent with a fresh context, in the foreground, and let it find the causes and the fixes. Its brief holds:

- Your list from step 1, with the costs, written as facts. Leave out your excuses and your guesses at causes.
- The path to this session's transcript when you can find it (Claude Code keeps it as a `.jsonl` under `~/.claude/projects/`), so it can check your list against what happened and add what you left out.
- The paths of the skills used, the project's instruction files, and the memory directory, so it reads them itself rather than trusting your summary.
- Sections 3 and 4 of this skill, verbatim, as its instructions.
- The output it returns: one entry per finding, with what happened, its cost, the cause, the quoted sentence that caused it when there is one, and the fix as exact wording with the file and section where it goes.

## 3. Find the cause of each

For each item, decide which of these caused it:

- **A skill's wording.** The skill told the agent to do it this way, or left it open and the obvious reading was the expensive one. Quote the sentence.
- **The agent's own decision on the spot.** No rule covered it, and the agent chose badly. State what it chose and the approach that would have worked, in terms general enough to apply to another task.
- **Missing project knowledge.** A command, a convention, a gotcha or a layout fact the agent had to discover, which the next session will have to discover again.
- **A user preference the agent didn't know.** The user corrected how the agent wrote, what it asked, or what it touched.
- **Outside causes.** A rate limit, a flaky tool, a slow suite. Say so, and look for the mitigation that is in the agent's control, such as saving partial work.

A cause is concrete when you can point at the step that would have gone differently.

## 4. Propose the improvement where it belongs

Put each fix in the one place that will change the next session's behaviour:

- **A skill that was used** → a wording change to that skill, placed in the phase where the waste happened. Prefer rewriting or removing a rule that caused the waste over adding one beside it. Keep the skill generic: no names, files or facts of this project in a skill meant for any project.
- **Project knowledge any developer needs** → the README or the docs it indexes, following the project's own rule for where conventions go. Commands, layout and gotchas specific to working as an agent → CLAUDE.md.
- **A preference of this user that applies across sessions** → memory, following the rules for what memory may hold: applicable, durable, legible. A lesson the agent worked out itself, rather than one the user taught, doesn't go to memory; it goes in a skill or the docs.
- **Work done without a skill, of a kind that will come back** → a proposal for a new skill: its name, when it triggers, and the phases it would impose, drawn from what worked and what didn't this time. Propose it when the work had repeatable steps, a cost that a fixed order of steps would have cut, or a quality bar the agent had to hold by hand. Don't propose one for a one-off.

A fix that is really two fixes goes in two places. A rule the project documentation already holds but the agent didn't follow is not a documentation fix: say so, and look for why it was missed.

## 5. Report, then apply on request

Report the subagent's findings as it gave them. Its causes and its placements stand. Don't reclassify a finding, soften its wording or drop one you disagree with. If you hold a fact it lacked, add it under the finding as a note, and leave the verdict to the user.

Report each finding as:

- **What happened**, in one or two sentences, with its rough cost.
- **Cause**, one of the categories above.
- **Fix**, as the proposed wording, quoted, and where it goes.

Group the findings by where the fix goes. Lead with the costliest. Skip what went well unless it explains a fix.

Then ask whether to apply them. Apply only what the user approves, and keep the edits to what was approved: a critique is not a licence to rewrite a skill. A memory the user explicitly approves is written in the same turn. After applying, list each file changed and what changed in it, in one line each.

## Pitfalls

- Critiquing the output instead of the process. Bugs in the result belong to a review; this is about how the result was reached.
- Proposing rules that restate good intentions, such as "read files carefully". A rule must say what to do differently at a specific step.
- Bloating a skill. Each added sentence costs every future run a read. Merge, replace or delete before adding.
- Writing project facts into a generic skill, or generic lessons into memory.
- Blaming the tools for waste a different approach would have avoided.
- Explaining away the subagent's findings. Your context is the one it is correcting.
