#!/bin/sh
# Builds the search island, then the site into dist/. Needs Blood 0.0.28 and wasm-ld on PATH.
set -eu
cd "$(dirname "$0")"
mkdir -p target
blood build catalog.bw_call -o target/search.wasm --emit cdylib --target wasm32-unknown-unknown --opt z --lto full
blood build site.main -o target/build-site
./target/build-site
