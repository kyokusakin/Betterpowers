## Database
Use this when the profile or a trace shows time in queries, in the database driver, or waiting for the database.

### Find the costly queries
- A CPU flame graph of the application shows little of the time spent waiting for the database. Use a wall-clock profile or request tracing for that time, and the database's own statistics for what happens inside it.
- Rank queries by total time, calls times mean time, from the database's per-statement statistics or from a slow query log with a low threshold during the workload. A fast query that runs thousands of times often costs more than the slowest one.
- Count the queries that one request or job sends. Many near-identical small queries are the N+1 pattern.
- For each costly query, read the actual execution plan with real row counts and timings, not only the estimate. Look for full scans of large tables, row estimates far from actual rows, sorts or hashes that spill to disk, and nested loops over large inputs.
- Plan analysis that reports actual timings runs the statement. Analyze writes inside a transaction that you roll back, or on a copy.
- Run experiments on a copy with production-like volume and distribution, never on production. Plans change with table size and skew, and a query that is fast on a small table can scan a large one. State whether each measurement ran with a cold or a warm cache.

### Fixes, in the order to check
1. Fewer round trips: replace N+1 with a join or one batched load, batch inserts and updates, and use the bulk load path for large imports. Each round trip pays the network latency, however cheap the query.
2. Less data: select only the columns that are used, filter and aggregate in the database instead of in the application, and page with keyset pagination instead of large offsets, because an offset still reads and discards every skipped row.
3. Indexes: index the columns of selective filters, joins, and sort orders. In a composite index, put equality columns first and the range or sort column after them. A covering index answers the query without reading the table. A function or type conversion on an indexed column keeps an ordinary index from being used unless an index on that expression exists, and a pattern with a leading wildcard cannot use an ordinary B-tree index. Confirm in the plan that the index is used.
4. Index costs: every index slows writes and takes space. Check write-heavy tables, and drop duplicate or unused indexes. Building an index on a large table can block writes; use the database's online build.
5. Statistics: when estimates are far from actual rows, refresh the statistics before rewriting the query.
6. Transactions and locks: keep transactions short, and never wait on the network or on a user inside one. Take locks in a consistent order. When throughput drops under concurrency, check lock waits; a row that every request updates serializes those requests.
7. ORM: read the SQL it generates. Lazy loading inside a loop is N+1, and eager loading of large relations fetches rows that nothing uses.
8. Precomputed and cached results: summary tables, materialized views, and caches in front of the database help read-heavy work but add write cost and staleness, so they are the user's call. Define the invalidation, measure the hit rate, and keep many requests from recomputing the same expired entry at once.
9. Connections: the concurrency reference covers pool sizes, connection limits, and timeouts.

### Keep the results the same
- Compare query results before and after on the same data: row counts, contents, and order where callers rely on it. Without ORDER BY, SQL guarantees no order, and a new index or plan can change it.
- Ship schema and index changes through the project's migration process.
