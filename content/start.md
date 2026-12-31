# Set up a Blood project for an agent

Blood is weeks old, so a model has seen little of it. Give the agent the real manual, a fixed compiler version and a short list of rules.

## Install Blood and pin the version

```sh
curl -fsSL https://blood-lang.org/install.sh | sh
export PATH="$HOME/.blood/bin:$PATH"

blood new hello && cd hello
blood toolchain use 0.0.28
```

The last command writes `toolchain: "0.0.28"` into `package.blood`. Releases can break code before 1.0. With the pin, everyone who works on the project, person or agent, gets the same compiler.

## Point the agent at the manual on disk

The compiler ships its own documentation, and it matches the version you installed:

| Command | What it prints |
|---|---|
| `blood guide` | Syntax and the five rules that trip people up |
| `blood guide std` | Exact signatures from the standard library |
| `blood guide list` | Every other topic |
| `blood map --sig 'std.text.*'` | Signatures that match a pattern |
| `blood pkg search retry` | First-party packages, offline |

Tell the agent to trust these over its memory. A model that guesses will write Rust, and the compiler will refuse it.

## Add the rules

`blood new` writes a three-line `AGENTS.md`. Replace it with [our AGENTS.md](/agents/AGENTS.md). It covers how to learn the language, when work counts as finished, and which changes need a person.

Next: [decide when the agent is done](/agents/finish-gate/).
