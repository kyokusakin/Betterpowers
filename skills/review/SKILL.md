---
name: review
description: Review a diff, branch, or pull request for correctness bugs and Betterpowers rule violations.
argument-hint: "[file, branch, or PR; default: uncommitted changes, else current branch vs its base]"
---

Review without editing unless the user also asks for fixes. Establish the target diff and base revision; include staged, unstaged, and relevant new files when reviewing uncommitted work. Read the code around the diff and what the change is for: the request, the pull request description and linked issue, or the commit messages.

First check that the requested behavior is complete and existing contracts are preserved; then assess code quality. Repository conventions and required API contracts take priority over generic style preferences. Report findings most severe first:

1. Correctness: wrong behavior, broken callers, inconsistent return contracts between branches, dependency APIs unavailable in the pinned version, data loss, unhandled failures that can lose data, security holes, races, missing accessibility basics in UI.
2. Done: part of the request left undone; a fix at the symptom instead of where actual and expected behavior first diverge; callers of changed code left unchecked; a changed behavior, other than a trivial one-liner, with no test that would fail if the problem came back; missing migrations; documented behavior changed (a new option, a changed default or output) without docs or release notes.
3. Scope: edits the request does not need, such as unrelated changes, reformatted lines, reordered imports, or adjacent improvements; behavior the request does not change that is altered or removed, including methods and hooks library users may call or override.
4. Data trust: validation repeated past the entry boundary, or missing at the entry; null, type, or range guards, defensive try/except around internal calls, or fallback defaults for states that cannot occur.
5. Tests: assertions on implementation (internal mocks, call order, storage keys) instead of behavior; invalid input tested past the entry boundary; new models or fixtures where existing ones fit.
6. Code amount: code that need not exist, reimplemented helpers or standard library, abstractions with one implementation, configuration for a constant, scaffolding for later.
7. Clean code: names that need comments, surprising side effects, "and" in names, flag arguments, null passed or returned, queries that change state, domain values without a named constant, duplicated knowledge, dead or commented-out code. Code that library users can still call or override is not dead.
8. Comments: anything other than a domain rule or a `limit:` marker.

Each finding gives its severity, `file:line`, the defect, and a concrete failure scenario or fix. Check every finding against the code before reporting it and drop the ones that do not hold. Keep unconfirmed concerns separate from findings and name the evidence that would settle them. No praise, no restating the diff. Report "no findings" when there are none, with any verification gap that limits that conclusion.
