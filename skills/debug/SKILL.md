---
name: debug
description: Find the root cause of a bug, failing test, crash, or unexpected behavior before changing code.
---

1. Read the full error and record the trigger, expected result, actual result, and relevant environment. Reproduce the failure as a regression test where one can be written, and watch it fail. For intermittent failures, record the conditions and frequency. If it cannot be reproduced, say what was tried instead of fixing a different failure.
2. Trace the failing path end to end and find where actual and expected behavior first diverge. Across components, inspect the values, types, and configuration entering and leaving each boundary; redact secrets from diagnostics. Compare with a working path in the same codebase and inspect relevant recent code, dependency, or configuration changes.
3. State a specific hypothesis and the observation that would disprove it. Test it with the cheapest observation: a log line, a debugger, a minimal input. Change one variable per experiment, discard disproved hypotheses, and remove failed experimental edits before trying another.
4. When the user asks whether something really happened, or says to stop guessing, you assumed without checking: go back to step 1. After three disproved hypotheses, stop patching. Re-check the assumptions and the design, and tell the user what is known.
5. Fix at the root, in the code every caller goes through. Check every caller of what you change.
6. Prove the fix on the current code: the reproduction that failed now passes, and so do the affected test suites. Exercise changed fallback paths and their consumers, not only the path that first exposed the bug. Remove temporary diagnostics and investigation files.
7. Report the cause, the fix, and the evidence. For concurrency, async, and I/O-wait bugs, show a timeline waterfall and a state transition diagram; for memory leaks and allocation, a memory growth trend and an object dominator tree. Build each chart from real traces, samples, or heap snapshots, and give it inline or by path or link. If the root cause is not confirmed, say so.
