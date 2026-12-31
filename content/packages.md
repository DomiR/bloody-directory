# Add packages without opening a hole

Blood has no central registry. A dependency is a Git repository and a commit, and it gets no access until you grant it.

## Look before you write

Agents rewrite things that exist. Have them search first:

```sh
blood pkg search retry
blood map --sig 'std.*gzip*'
```

Then check [the libraries here](/projects/?type=O). A plus sign after the blood type means the repository has a `package.blood`.

## Pin the exact commit

```sh
blood pkg add csv
blood pkg add github:owner/repo@FULL_COMMIT_SHA --name NAME --dry-run
```

The first line adds one of Blood's own packages, at the version that matches your compiler. For anyone else's code, use the full commit SHA, because a tag can move. `NAME` is the name in that project's `package.blood`. `package.lock` records the commit and a hash of the contents. Commit that file.

## Let the refusal do its job

This project allows `.Fs` and `.Stdio`. Here is what happens when an agent tries to add the HTTP package:

```text
cannot grant 'http' capabilities .Clock, .Net, .Process, .Random, .Scheduler:
package 'guard' own caps ceiling does not include them
```

The agent will want to widen `caps` so the message goes away. That decision belongs to you, so list it in `AGENTS.md` as a change that needs a person.

## Ask these questions first

- Does it need `allow_ffi`? Then it runs native code with all of your program's privileges. Only say yes to code you have read.
- Does it handle passwords, tokens or TLS? Blood's own cryptography is unaudited, and so is anything built on it.
- Did the repository arrive with a `.blood/` folder? Delete it and let Blood rebuild its cache.
