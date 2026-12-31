# Put the rule next to the code

A rule in a document is easy to miss. Blood can hold rules in the function itself, where a later edit runs into them.

## Say what goes in and what comes out

```text
@budget(max_heap_allocs: 0)
fn page_count(rows: u64, size: u64) -> u64
    requires size > 0
    ensures { pages => pages * size >= rows }
{
    (rows + size - 1) / size
}
```

- `requires` is the caller's side. If `size` is 0, the program stops and names the call that passed it.
- `ensures` is the function's side. If an edit makes the result too small, the program stops and names this function.
- `@budget` limits cost. Here the function may not allocate memory. When we added a `Vec` to it, the test run stopped with `heap_budget_exceeded`.

These are checks that run with the program. They are not proofs, so you still need tests that reach the code.

## Use types for the rest

- Give each failure its own error in `fails { ... }`, and the compiler makes every caller deal with it.
- Use an `enum` with a case for each state in place of several `bool` fields.
- Mark something that must be closed or sent as a `linear struct`. Code that forgets it doesn't compile.

## Check every state

For a protocol or a queue, the first-party `verify` package walks through every state of a small model and shows the shortest path to a broken one:

```sh
blood pkg add verify --test
blood guide testing
```
