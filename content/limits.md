# What Blood does not protect yet

Blood is early pre-alpha software. The guardrails in this guide catch mistakes. They are not a security boundary.

The Blood team lists these gaps in its [security policy](https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md):

- **Ownership:** the checker still accepts some unsafe programs. If safe code crashes or corrupts memory, report it to them privately.
- **Cryptography and TLS:** nobody independent has audited them. Put Caddy, nginx or Cloudflare in front of a server and let that handle TLS.
- **Native code:** `allow_ffi: true` is full trust. It is not a sandbox.
- **Contracts:** `requires` and `ensures` run with the program. They prove nothing about paths you never run.
- **Maps:** `std.Map` has a predictable hash, so chosen keys can make it slow. Use `std.SecureMap` for keys that come from users.
- **Windows:** support is experimental.

## What that means for an agent

- Run it in a container or a virtual machine when it builds code you don't trust. A capability limits a Blood package. It doesn't limit the agent, which has a shell.
- Keep production secrets out of the environment it works in.
- Upgrade on purpose. Read `blood guide upgrading`, preview with `blood rewrite --to VERSION`, and run [the gate](/agents/finish-gate/) before you commit the new pin.

A listing in this directory is not a review. We check that a repository contains Blood code. We don't check that it is safe.
