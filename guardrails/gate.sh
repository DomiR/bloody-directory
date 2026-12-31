#!/bin/sh
# Passes only when the project type-checks, lints clean and every test passes.
set -eu
cd "$(git rev-parse --show-toplevel)"
blood check --all-errors
blood lint
blood test
