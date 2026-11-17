## Clean code
Names use domain language; a name that needs a comment is the wrong name.
A function does one thing at one level of abstraction. Extract a block only when it has a domain name, not to shorten a function.
No surprising side effects: a caller reading only the name is not surprised by what changes. Name the domain action whose meaning covers its effects (issue, send, register), not the list of steps. "And" in a name means the wrong verb or two functions.
No flag arguments. No null passed or returned. Queries do not change state; commands do not answer queries.
Domain values are named constants; the name states the rule.
Delete dead and commented-out code. Code a library no longer calls itself is not dead while its users can still call or override it.
Merge duplicated knowledge, not similar-looking code. Abstract on the third occurrence; add an interface only when a second implementation exists.
Clean only code this change touches; report other problems instead of fixing them.
Error handling follows the language's idiom.
