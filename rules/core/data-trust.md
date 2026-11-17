## Data trust
Validate once, at the entry boundary: user input, HTTP and RPC requests, CLI arguments, environment and config, external API responses, deserialized messages, a library's public functions, and storage that other systems or people also write.
Parse validated input into the program's own types there.
Past the boundary, data is correct: no re-validation, no null, type, or range guards, no defensive try/except around internal calls, no fallback defaults for states that cannot occur.
Failures are not invalid data and are still handled: I/O and network errors, resource exhaustion, races, anything that can lose data. A missing record is a business state, not invalid data.
