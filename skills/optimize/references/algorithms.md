## Algorithms
Use this when the profile shows time spent computing inside the program, not waiting on I/O, locks, or other services.

### Find the cost
- Work out how the hot path's cost grows with input size: loop nesting, calls inside loops, and work repeated for each element. Confirm it by timing the workload at two or three sizes. Cost that grows faster than the input is the first target.
- Use the sizes and value distributions of real use. At small sizes, constant factors, allocation, and memory access decide, and an algorithm with better growth can lose.
- Check what each library and language call in the hot path costs. Some calls that look constant are linear: membership or index lookup in a list, removal from the front of an array, and copying or concatenating immutable strings or arrays inside a loop.

### Fixes, in the order to check
1. Repeated work: move values that do not change out of loops, compute shared results once, and update totals incrementally instead of recomputing them.
2. A data structure that fits the access pattern: a hash map or set for lookups and membership, a heap for repeated minimum or maximum, a sorted structure or tree for ranges and ordered iteration, and an index built once for repeated searches over the same data.
3. Sorting and searching: sort once and search many times, select the top k with a heap or partial selection instead of a full sort, and never re-sort after each insert.
4. Allocation and copying: allocation in a hot loop shows up as allocator and garbage-collector frames. Reuse buffers, preallocate known sizes, skip intermediate collections, and pass views instead of copies.
5. Memory layout: store data that is used together next to each other, and scan contiguous arrays instead of chasing pointers. Before restructuring data for the cache, confirm with hardware counters for cache misses and instructions per cycle that the loop waits on memory.
6. Unneeded work: stop as soon as the answer is known, compute lazily what may go unused, and precompute at build or startup what never changes.
7. Memoization: only for pure functions called repeatedly with the same inputs. Bound the cache, measure its hit rate, and state how it is invalidated. It trades memory for time, which is the user's call when the memory matters.
8. Parallelism: only after the single-threaded algorithm is right. The serial part caps the speedup, so measure on the core count the code will run on. The concurrency reference covers contention.
9. Approximation, sampling, and lower precision change results; they are the user's call.

### Keep the results the same
- A hash-based structure can change iteration order. Keep the order wherever output or callers depend on it.
- Reordering or parallelizing floating-point arithmetic can change the result. Compare with a tolerance the user accepts, or keep the order.
- Compare against the old code on edge inputs: empty, one element, duplicates, ties, already sorted, reverse sorted, and the largest size in use. Sort stability matters when ties exist.

### Measuring a small piece of code
Use a benchmark harness that warms up, repeats, and keeps the compiler from removing the measured work. Vary the inputs so caches and branch predictors do not see one repeated input that real use never sends.
