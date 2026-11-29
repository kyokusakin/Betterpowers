## Concurrency, throughput, and connections
Use this when the code serves concurrent requests or holds many connections. It covers high concurrency, throughput, connection counts, response time, long and short connections, and async I/O. Read it before measuring the baseline, because it changes how to measure.

### Measure
- Throughput is completed operations per second at a stated error rate. Response time is measured at the client and reported as percentiles over a stated window: median, p95, p99, and maximum. An average alone hides the tail.
- On average, requests in flight equal throughput times response time (Little's law). Use it to check measurements and to size pools and queues.
- Raise the load in steps and record throughput, percentiles, errors, and resource use at each step. Throughput rises until a resource saturates; past that point response time climbs steeply while throughput flattens or falls. Name the saturated resource: CPU, a lock, a pool, the database, the network, or file descriptors.
- When real clients send requests regardless of how fast earlier ones return, generate load at a fixed arrival rate. A generator that waits for each response before sending the next request slows down with the system and hides the queueing delay.
- Keep the load generator from becoming the bottleneck, and check its own CPU and connection limits. Warm up, and run long enough to include garbage collection, cache churn, and connection churn. Report errors and timeouts with the latency, since fast failures make latency look better.
- Use production-like payloads, data, TLS, keep-alive settings, and numbers of distinct clients.

### Find where requests wait
- A CPU flame graph shows only time on the CPU. When response time grows while the CPU is not saturated, requests are waiting. Profile wall-clock or off-CPU time, or trace requests across services, to find waits on locks, pools, I/O, and downstream calls.
- Check the wait time and depth of every pool and queue: thread pools, connection pools, the accept backlog, and message queues. Requests that wait while every member is busy mark a bottleneck; members that sit idle mark an oversized pool.
- For lock contention, shrink the critical section, split the lock, or give each thread its own state. Never hold a lock across I/O.

### Connections
- Count connections at every hop: client to load balancer, load balancer to service, and service to the database and other backends. Each side has limits on connections, file descriptors, ephemeral ports, and memory per connection. The pools of all instances together must stay under the server's limit.
- Short connections, opened for each request, pay the TCP and TLS handshakes every time. The side that closes first keeps the socket in TIME_WAIT; when that is the connecting side, it runs out of ephemeral ports at high connection rates. Reuse connections through keep-alive, pools, or a protocol that multiplexes requests over one connection.
- Long connections save handshakes but hold memory and a slot for each idle client. Set idle timeouts, and detect dead peers with keep-alive probes or heartbeats. On each hop, give the side that reuses idle connections a shorter idle timeout than its peer, or it sends requests on connections the peer has already closed.
- A long connection stays on the backend it first reached, so load stays uneven after scaling or a deploy. Cap connection lifetime so that clients rebalance.
- Size each pool by measurement. Little's law gives the number in flight from the rate and the hold time. Past the backend's useful parallelism, more connections add contention, not throughput; a database usually peaks at a modest number of active connections. Set an acquire timeout so requests fail fast instead of queueing without limit.

### Async I/O and threads
- Async I/O lets a few threads hold many waiting operations. It raises throughput for I/O-bound work with many connections; it does not speed up CPU-bound work.
- Never block an event loop. Synchronous I/O, CPU-heavy work, or a blocking lock inside an async handler stalls every request on that loop. Move such work to a worker pool, and find it with the runtime's event-loop delay metric or a profile.
- Threads beyond the core count help only while they wait on I/O, and each thread costs memory and context switches.
- Bound every queue and every source of concurrent tasks. An unbounded queue turns overload into memory exhaustion and long tails. When a queue is full, apply backpressure or reject early with a clear error.
- Put a timeout on every remote call, shorter than the caller's own deadline. Retry only idempotent operations, a limited number of times, with exponential backoff and jitter, because retries multiply the load during an outage.
- A request that waits on many parallel calls is as slow as the slowest of them, so tail latency grows with fan-out. Measure the percentiles of the fan-out request itself.

### Throughput levers
- Batching cuts per-call cost but delays the first item of each batch.
- Moving work off the request path into a queue changes when it completes and how its failures surface, so it is the user's call.
- More instances help only when the resource they share is not the bottleneck.

### Keep the results the same
Every cache, pool, or counter added for speed is shared state and needs synchronization. Run the tests under concurrent load, use the language's race detector where one exists, and compare error rates with the baseline.
