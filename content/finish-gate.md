# Decide when the agent is done

An agent will tell you the work is finished. Make a script decide instead.

## The gate

Save this as `gate.sh` in the root of the repository, or [download it](/agents/gate.sh):

```sh
#!/bin/sh
# Passes only when the project type-checks, lints clean and every test passes.
set -eu
cd "$(git rev-parse --show-toplevel)"
blood check --all-errors
blood lint
blood test
```

You need all three commands:

- `blood test` only checks the code its tests reach. It can pass while `main` doesn't compile.
- `blood check` covers the rest, including types, ownership and capabilities.
- `blood lint` finds risky patterns that compile. It exits with 1 on a warning and 0 on advice. Run `blood lint --dead` now and then to find unused code.

Treat every exit code except 0 as a failure. A failed test exits with 1. A test that can't run, for example because it went over its memory budget, exits with 2.

## The fence

Some changes make the gate easier to pass: skipping a test, dropping a contract, or giving the code more access. [fence.sh](/agents/fence.sh) looks at the staged changes and stops the commit when it finds one:

```text
fence: these changes need a person to review them
-    ensures { pages => pages * size >= rows }
+    caps: [.Fs, .Net, .Stdio]
Reviewed them? Commit again with BLOOD_FENCE=reviewed.
```

## Run both on every commit

```sh
curl -fsSO https://bloody.directory/agents/gate.sh
curl -fsSO https://bloody.directory/agents/fence.sh
mkdir -p .githooks
printf '#!/bin/sh\nsh fence.sh && sh gate.sh\n' > .githooks/pre-commit
chmod +x .githooks/pre-commit
git config core.hooksPath .githooks
```

Read the scripts before you run them. They are short.

Keep the `git config` line. If your computer has a global hooks folder, Git ignores `.git/hooks` without a word, and the gate never runs. Every new clone needs that line once.

An agent can skip a hook with `git commit --no-verify`, so run the gate in CI as well. This [GitHub Actions workflow](/agents/blood.yml) installs the pinned compiler and runs `gate.sh`. Make it a required check on your main branch.
