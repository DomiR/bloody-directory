# Working in this Blood project

## Learn the language first

Blood is new and changes with every release. What you remember about it is probably wrong.

1. Run `blood guide`, then `blood guide std`.
2. Before you write a helper, search for one: `blood pkg search WORD` and `blood map --sig 'std.*WORD*'`.
3. When the compiler refuses something, read its hint. Don't fall back to Rust syntax.

## Work in small steps

- Run `blood test` after each edit.
- For a bug, first write a test that fails because of it. Then fix the code.
- When a property test fails, run the `--replay` command it prints before and after your fix.
- Use `provide { std.sys.MemFs }` and the other test services. Tests must not touch the real machine.

## Finished means `sh guardrails/gate.sh` exits with 0

Run it yourself and show the output. If it fails and you can't fix it, say so.

## Ask a person before you

- widen `caps` or `test_caps`, or add a `Grant`
- add a dependency, or use `ffi`, `allow_ffi`, `allow_callbacks` or `std.Unsafe`
- delete, skip or loosen a test
- remove or weaken `requires`, `ensures` or `@budget`
- change the `toolchain` version
- edit `guardrails/gate.sh`, `guardrails/fence.sh` or the CI workflow

Never commit with `--no-verify`, and never set `BLOOD_FENCE` yourself. A person does that after reading the change.
