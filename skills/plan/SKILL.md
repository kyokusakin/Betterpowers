---
name: plan
description: Plan before building when a task is large, ambiguous, spans many files, or is high risk (data, security, public API). Skip for small or clear tasks.
---

Produce the plan the task needs and nothing more. Keep it in chat unless the user asks for a file. When what to build, or why, is still open, settle it first with `/betterpowers:brainstorming`.

1. State the outcome and the acceptance criteria as observable behavior.
2. Separate what is known, and how it was confirmed, from what is unknown. Investigate the unknowns that can be discovered.
3. Read the code the change touches and name the files, flows, and contracts involved. Check the dependency versions, available tools, and external access the approach needs before relying on them.
4. Choose the approach with the ladder in `${CLAUDE_PLUGIN_ROOT}/rules/core/code-amount.md`: reuse before new code, the least new mechanism that meets the criteria and the Done rules in `${CLAUDE_PLUGIN_ROOT}/rules/core/done.md`.
5. Split into steps only where order matters or a step can be verified on its own. Each step names its prerequisites, intended result, and verification command or observation with the expected outcome. Put checks that can disprove the approach before the work that depends on it.
6. Ask the user only about decisions that are theirs: scope, trade-offs, high-risk actions.

Once the plan is agreed, execute it with judgment. A plan is a hypothesis; when the code disproves part of it, adjust and say what changed. Track each step as pending, in progress, verified, or blocked; a written patch alone is not verified. When a prerequisite is blocked, continue independent work and state what is needed to unblock the rest. Before finishing, check every acceptance criterion against the final code and its evidence.
