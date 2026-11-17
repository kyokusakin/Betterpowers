## Code amount
Minimize mechanism, not completeness: the ladder decides how to build what Done requires, never whether to build it.
Stop at the first rung that holds: does it need to exist; is it already in this codebase; standard library; native platform feature; installed dependency; minimum new code.
Pick the rung after understanding the problem, never instead of understanding it.
No interface with one implementation, no factory with one product, no configuration for a constant, no scaffolding for later.
Never cut: validation at entry boundaries, handling of failures that can lose data, security, accessibility basics, anything the user asked for.
