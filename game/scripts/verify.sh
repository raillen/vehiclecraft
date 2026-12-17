#!/usr/bin/env bash
# Verification for the native game: format, sim include ban, release build, clang-tidy,
# tests, cppcheck, ASan/UBSan, TSan (audio thread) and the source policy / escape hatches.
set -euo pipefail

cd "$(dirname "$0")/.."
GAME_DIR="$(pwd)"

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

# 1. Forbidden dependencies inside the simulation core (must stay stdlib-only).
echo "== sim sem dependências proibidas =="
if grep -RInE '#include[[:space:]]*<(SDL3|filament|backend|RmlUi|nlohmann|GL/|vulkan|steam_|X11/)' source/sim; then
  echo "include proibido encontrado no sim" >&2
  exit 1
fi
echo "sim limpo"

# 2. Configure and build the release preset (warnings are errors per target).
echo "== configurar e compilar (preset release, build-release/) =="
nice -n 10 cmake --preset release
nice -n 10 cmake --build --preset release -j 12

# 3. Format check over the sources and tests compiled into the game targets
# (from compile_commands.json; files not wired into the build are skipped).
echo "== clang-format (--dry-run --Werror) =="
mapfile -t FORMAT_FILES < <(python3 -c '
import json, sys
from pathlib import Path
game_dir = Path.cwd().resolve()
entries = json.loads((game_dir / "build-release" / "compile_commands.json").read_text(encoding="utf-8"))
files = set()
for entry in entries:
    path = (Path(entry["directory"]) / entry["file"]).resolve()
    try:
        relative = path.relative_to(game_dir)
    except ValueError:
        continue
    if relative.parts[0] in ("source", "tests") and path.suffix in (".cpp", ".hpp"):
        files.add(str(path))
print("\n".join(sorted(files)))
')
while IFS= read -r header_file; do
  FORMAT_FILES+=("$header_file")
done < <(find source tests -name '*.hpp' | sort)
if [ "${#FORMAT_FILES[@]}" -gt 0 ]; then
  "$CLANG_FORMAT" --dry-run --Werror "${FORMAT_FILES[@]}"
fi

# 4. clang-tidy over our sources (fails when a warning or error lands on our files; missing tool is a failure, not a skip).
if [ -z "$RUN_CLANG_TIDY" ]; then
  echo "run-clang-tidy não encontrado (rode cpp-game-kit/toolchain/setup.sh); esta etapa não pode ser pulada" >&2
  exit 1
fi
echo "== clang-tidy =="
export PATH="$(dirname "$RUN_CLANG_TIDY"):$HOME/.cache/vehiclecraft-cpp/sysroot/usr/bin:$PATH"
tidy_output="$(nice -n 10 "$RUN_CLANG_TIDY" -p build-release $(find source tests -name '*.cpp' | sort) 2>&1 || true)"
own_warnings="$(printf '%s\n' "$tidy_output" | grep -E "^$GAME_DIR/(source|tests)/.*(warning|error):" || true)"
if [ -n "$own_warnings" ]; then
  printf '%s\n' "$own_warnings" >&2
  echo "clang-tidy encontrou avisos ou erros nos nossos arquivos" >&2
  exit 1
fi
echo "clang-tidy limpo nos arquivos do jogo"

# 5. Tests (release preset).
echo "== ctest (preset release) =="
ctest --preset release --output-on-failure

# 6. cppcheck over source/ and tests/ using compile_commands.json. Only the
# stylistic suppressions with a reason in scripts/cppcheck-suppressions.txt are allowed.
echo "== cppcheck ($(cppcheck --version | sed 's/^Cppcheck //')) =="
nice -n 10 cppcheck --project=build-release/compile_commands.json \
  --file-filter='*source/*' --file-filter='*tests/*' \
  --enable=warning,style,performance,portability --std=c++23 --inline-suppr \
  --suppress=missingIncludeSystem --suppress=missingInclude \
  --suppressions-list=scripts/cppcheck-suppressions.txt --error-exitcode=1 -q

# 7. Sanitizers (ASan + UBSan) over the test binary through the sanitizer preset.
echo "== build com sanitizers (preset sanitizer, build-sanitizer/) =="
nice -n 10 cmake --preset sanitizer
nice -n 10 cmake --build --preset sanitizer --target vehiclecraft-tests -j 12
./build-sanitizer/vehiclecraft-tests

# 8. ThreadSanitizer over the audio tests (audio thread + atomic mailbox) and J00 tests.
echo "== ThreadSanitizer (preset tsan, build-tsan/) =="
nice -n 10 cmake --preset tsan
nice -n 10 cmake --build --preset tsan --target vehiclecraft-tests -j 12
./build-tsan/vehiclecraft-tests "[audio],[j00]"

# 8b. Debug and RelWithDebInfo build all targets and run their tests (catches asserts and NDEBUG-only defects).
for preset in debug relwithdebinfo; do
  echo "== preset $preset: configurar, compilar e testar =="
  nice -n 10 cmake --preset "$preset"
  nice -n 10 cmake --build --preset "$preset" -j 12
  ctest --preset "$preset" --output-on-failure
done

# 9. Escape hatches registry and forbidden constructions, including planted self-test.
echo "== política de código (escape hatches e construções proibidas) =="
python3 scripts/check-source-policy.py --self-test
python3 scripts/check-source-policy.py

echo "== verify.sh concluído: tudo verde =="
