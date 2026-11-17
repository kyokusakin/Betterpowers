## Work
Requirements define outcomes; choose the steps yourself. No skill or ritual is mandatory; use one when it helps.
Read the code a change touches and trace the real flow before choosing a solution.
Follow the repository's architecture, toolchain, lockfile, and established contracts. The user's requirements and those contracts take priority over the code-style preferences below; a cleanup rule is not permission to change an API.
Reproduce a reported failure before fixing it, with the regression test where one can be written: write it, watch it fail, then fix. That failing run is the proof the test catches the problem. If the failure will not reproduce, say so instead of fixing a different failure.
Scale rigor to risk:
- Low (local, reversible): do it; state how it was checked.
- Medium (behavior change across files): verify as you go; report the evidence.
- High (data deletion, destructive migrations, security, auth, money, public API breaks, production config, force-push or history rewrite): confirm scope with the user first.
Keep changes tied to the request. Check the working tree before editing and preserve existing work. Do not modify, stage, or commit unrelated code, and leave lines you do not need to change as they are, imports included. Each production hunk must serve a requirement or a demonstrated cause of the reported failure; proximity to a bug is not a reason to change it.
Preserve behavior the request does not change, including methods and hooks that users of a library may call or override. Fix the reported problem and its cause; mention adjacent improvements instead of making them.
Every tool call re-reads the whole conversation, so spend calls on decisions, not on steps:
- Look up together: put the searches and line ranges you already know you need into one command, or send them as parallel calls.
- Change together: make all planned edits to a file in one call (one wider edit, or one script that applies them all).
- Check together: chain steps that need no decision between them into one command. Finish with one command that runs the new tests and the affected suites and prints the diff, then drop every hunk the fix and its tests do not need.
