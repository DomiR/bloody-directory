# bloody.directory

Libraries and apps written in [Blood](https://github.com/anomalyco/blood), and guardrails for coding agents that write it. The site is written in Blood too, with [blood-web](https://github.com/anomalyco/blood-web).

This is an independent project. Anomaly doesn't run it.

## Add or fix a project

- Add `owner/name` to `data/submitted.txt` to list a project with fewer than 3 stars.
- Change its line in `data/types.tsv` to fix the type or topic.
- Add it to `data/rewrites.tsv` if it rebuilds a known product. The site then shows that product's logo, bleeding.
- Add repositories you saw somewhere to `data/found.txt`. The next refresh checks them.

The full rules are on the [submit page](content/submit.md). Listed projects are not reviewed for safety.

## Build the site

You need Blood 0.0.28 and `wasm-ld` on your PATH. `wasm-ld` comes with LLVM's lld.

```sh
curl -fsSL https://blood-lang.org/install.sh | sh -s -- --version 0.0.28
./build.sh
wrangler dev
```

`build.sh` writes the site to `dist/`. `wrangler deploy` puts it on Cloudflare.

## Refresh the list

```sh
bun scripts/refresh.mjs
```

The script needs [bun](https://bun.sh) and a signed-in `gh`. It collects candidates from community lists and GitHub search, measures how much of each repository is Blood, and writes `data/projects.tsv`.

## Where things are

| Path | What it holds |
|---|---|
| `catalog/` | The data model and the search island, compiled to WebAssembly. No capabilities. |
| `site/` | The static pages and the build program. May use files and output. |
| `content/` | The agent guides and the submit page, in Markdown |
| `guardrails/` | `AGENTS.md`, `gate.sh`, `fence.sh` and `blood.yml`, ready to copy |
| `data/` | The project list and the files that shape it |

## License

The code is MIT. The Archivo font is under the [SIL Open Font License](site/public/fonts/archivo-OFL.txt). The logos come from [Simple Icons](https://simpleicons.org) (CC0) and stay trademarks of their owners. Project names and descriptions belong to their owners.
