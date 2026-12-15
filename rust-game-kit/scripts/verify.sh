#!/usr/bin/env bash
# Verificação do kit: formatação, clippy estrito, testes e build.
set -euo pipefail
cd "$(dirname "$0")/.."
cargo fmt --all --check
cargo clippy --workspace --all-targets -- -D warnings
cargo test --workspace
cargo build --workspace
echo "verify: OK"
