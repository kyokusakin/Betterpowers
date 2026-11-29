---
name: optimize
description: Make existing code faster or lighter without changing its behavior. Measure, profile, change only what the profile shows, and report with charts.
argument-hint: "[code path, operation, or goal]"
allowed-tools: Read(${CLAUDE_SKILL_DIR}/references/*)
---

Change only what a measurement shows, and keep behavior the same. Follow the Evidence rules in `${CLAUDE_PLUGIN_ROOT}/rules/core/evidence.md` throughout.

Read each reference when it applies:
- `${CLAUDE_PLUGIN_ROOT}/skills/optimize/references/algorithms.md` when the time is spent computing.
- `${CLAUDE_PLUGIN_ROOT}/skills/optimize/references/database.md` when the time goes to queries or to waiting for the database.
- `${CLAUDE_PLUGIN_ROOT}/skills/optimize/references/concurrency.md` when the code serves concurrent requests or holds many connections. Read it before step 3, because it changes how to measure.

1. Settle the target: the operation, the metric (wall time, CPU, memory, latency percentile, or throughput), the workload that stands for real use, and the goal. Take them from the request, the issue, and existing benchmarks. Ask only about what those leave open and would change the work.
2. Pin the behavior before touching the code. Run the tests that cover the path. Where a change could alter behavior the tests do not cover, add the smallest test that would catch it. Save the workload's output to compare against later.
3. Measure the baseline in the build configuration that ships, with the project's benchmark harness when it has one. Warm up, repeat the runs, and record the median, the spread, and the environment. A difference smaller than the run-to-run spread is noise.
4. Profile the workload with tooling that fits the language and the problem, preferring tooling the project already uses, and chart what it records: a flame graph from CPU samples; a timeline waterfall and a state transition diagram from traces of concurrent, async, or I/O-bound work; a memory growth trend and an object dominator tree from memory samples and heap snapshots. Find where the time or memory goes. Never optimize code the profile does not show as hot.
5. For each hot spot, state a hypothesis, the gain you expect, and the measurement that would disprove it. Make one change per experiment and measure again. Keep a change only when it beats the noise and the tests still pass; revert the rest. Prefer removing repeated work and choosing a better algorithm or data structure over micro-tuning. Add caching, concurrency, or a dependency only when the profile shows the need.
6. Stop when the goal is met, or when the next gain needs a trade-off only the user can make: more memory, lower precision, a changed interface, or a new dependency. Present that trade-off with its measured cost and gain.
7. Prove the result on the final code: the tests pass, the workload's output matches the saved output, and the final measurement uses the same machine, build, and workload as the baseline. Remove temporary instrumentation and profiling files, but keep the charts and the data they were built from.
8. Report the before and after charts, inline or by path or link, the baseline and final numbers with their spread, each kept change and its gain, the discarded experiments, and the hot spots that remain.
