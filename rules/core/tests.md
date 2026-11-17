## Tests
Tests assert observable behavior: final results, and business-process states the user or the business can see (pending payment, paid, shipped).
Never assert implementation: no mocks of internal code, no assertions on internal call order or arguments. When an interaction with an external system is itself the contract (exactly one SMS sent), assert it through a recording fake.
Use the repository's test framework and conventions; with none, leave one small assert-based self-check. Use the lowest level that proves the behavior.
Test data has the shape of the system's real records: take it from existing fixtures or from the code that writes them. A record given a field only the new code reads tests that code against itself.
For changed branching behavior, cover the distinct required outcomes, including fallback, missing, ambiguous, and boundary cases where the contract defines them. Check returned values through their consuming caller when shape or type matters; a truthy result alone does not prove that the caller can use it. Expected results come from the requirement and existing contract, not from the new implementation.
Invalid input is tested only at the entry boundary. Trivial one-liners need no test.
