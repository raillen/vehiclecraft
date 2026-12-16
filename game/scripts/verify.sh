#!/usr/bin/env bash
# Verification for the native game: format check, strict build, clang-tidy, tests, sanitizers, sim include ban.
set -euo pipefail

cd "$(dirname "$0")/.."
GAME_DIR="$(pwd)"
REPO_DIR="$(dirname "$GAME_DIR")"
TOOLCHAIN_FILE="$REPO_DIR/cpp-game-kit/toolchain/clang-libcxx.cmake"

find_tool() {
  local tool_name="$1"
  local versioned_name="$2"
  if command -v "$versioned_name" >/dev/null 2>&1; then
    command -v "$versioned_name"
  elif [ -x "$HOME/.cache/vehiclecraft-cpp/sysroot/usr/lib/llvm-18/bin/$tool_name" ]; then
    echo "$HOME/.cache/vehiclecraft-cpp/sysroot/usr/lib/llvm-18/bin/$tool_name"
  else
    command -v "$tool_name" || true
  fi
}

CLANG_FORMAT="$(find_tool clang-format clang-format-18)"
RUN_CLANG_TIDY="$(find_tool run-clang-tidy run-clang-tidy-18)"
if [ -z "$CLANG_FORMAT" ]; then
  echo "clang-format não encontrado (rode cpp-game-kit/toolchain/setup.sh)" >&2
  exit 1
fi

# 1. Format check over our own sources.
echo "== clang-format (--dry-run --Werror) =="
find source tests -name '*.cpp' -o -name '*.hpp' | sort | xargs "$CLANG_FORMAT" --dry-run --Werror

# 2. Forbidden dependencies inside the simulation core (must stay stdlib-only).
echo "== sim sem dependências proibidas =="
if grep -RInE '#include[[:space:]]*<(SDL3|filament|backend|RmlUi|nlohmann|GL/|vulkan|steam_|X11/)' source/sim; then
  echo "include proibido encontrado no sim" >&2
  exit 1
fi
echo "sim limpo"

# 3. Configure and build with -Werror (already set per target in CMakeLists.txt).
echo "== configurar e compilar (build/) =="
nice -n 10 cmake -S . -B build -G Ninja --toolchain "$TOOLCHAIN_FILE"
nice -n 10 cmake --build build -j 12

# 4. clang-tidy over our sources (fails when a warning lands on our files).
if [ -n "$RUN_CLANG_TIDY" ]; then
  echo "== clang-tidy =="
  export PATH="$(dirname "$RUN_CLANG_TIDY"):$HOME/.cache/vehiclecraft-cpp/sysroot/usr/bin:$PATH"
  tidy_output="$(nice -n 10 "$RUN_CLANG_TIDY" -p build $(find source tests -name '*.cpp' | sort) 2>&1 || true)"
  own_warnings="$(printf '%s\n' "$tidy_output" | grep -E "^$GAME_DIR/(source|tests)/.*warning:" || true)"
  if [ -n "$own_warnings" ]; then
    printf '%s\n' "$own_warnings" >&2
    echo "clang-tidy encontrou avisos nos nossos arquivos" >&2
    exit 1
  fi
  echo "clang-tidy limpo nos arquivos do jogo"
else
  echo "run-clang-tidy não encontrado; pulando esta etapa" >&2
fi

# 5. Tests.
echo "== ctest =="
ctest --test-dir build --output-on-failure

# 6. Sanitizers (ASan + UBSan) over the test binary (sim, world, session).
# The flags go through *_FLAGS_INIT (with the toolchain's libc++ part repeated) because -DCMAKE_CXX_FLAGS
# would suppress the toolchain's own INIT flags.
echo "== build com sanitizers (build-sanitizer/) =="
LIBCXX_INCLUDE_DIR="$HOME/.cache/vehiclecraft-cpp/sysroot/usr/lib/llvm-18/include/c++/v1"
nice -n 10 cmake -S . -B build-sanitizer -G Ninja --toolchain "$TOOLCHAIN_FILE" \
  -DCMAKE_CXX_FLAGS_INIT="-ffp-contract=off -nostdinc++ -isystem $LIBCXX_INCLUDE_DIR -fsanitize=address,undefined -fno-sanitize-recover=all" \
  -DCMAKE_C_FLAGS_INIT="-ffp-contract=off -fsanitize=address,undefined -fno-sanitize-recover=all" \
  -DCMAKE_EXE_LINKER_FLAGS_INIT="-nostdlib++ -fsanitize=address,undefined" \
  -DCMAKE_SHARED_LINKER_FLAGS_INIT="-nostdlib++ -fsanitize=address,undefined"
nice -n 10 cmake --build build-sanitizer --target vehiclecraft-tests -j 12
./build-sanitizer/vehiclecraft-tests

echo "== verify.sh concluído: tudo verde =="
