#!/usr/bin/env bash
# Verification gate of a cpp-game-kit project: format check, configure, build
# with strict warnings, clang-tidy, tests, ASan+UBSan on the tests, and the
# simulation include check. Usage: verify.sh [project-directory]
# Default project: the kit template (or, when this script sits inside a copied
# template, that template itself).
set -euo pipefail

script_directory="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [[ $# -gt 0 ]]; then
  project_directory="$1"
elif [[ -f "$script_directory/../CMakeLists.txt" ]]; then
  project_directory="$script_directory/.."
else
  project_directory="$script_directory/../template"
fi
project_directory="$(cd "$project_directory" && pwd)"

# Locate the kit toolchain: next to this script, next to the project (the
# copied-out layout from the kit README), or through the environment.
kit_directory=""
if [[ -f "$script_directory/../toolchain/dependencies.cmake" ]]; then
  kit_directory="$(cd "$script_directory/.." && pwd)"
elif [[ -f "$project_directory/../toolchain/dependencies.cmake" ]]; then
  kit_directory="$(cd "$project_directory/.." && pwd)"
elif [[ -n "${VEHICLECRAFT_CPP_KIT_ROOT:-}" && \
        -f "$VEHICLECRAFT_CPP_KIT_ROOT/toolchain/dependencies.cmake" ]]; then
  kit_directory="$VEHICLECRAFT_CPP_KIT_ROOT"
else
  echo "verify: toolchain not found; run cpp-game-kit/toolchain/setup.sh or copy toolchain/ next to the project" >&2
  exit 1
fi
toolchain_file="$kit_directory/toolchain/clang-libcxx.cmake"

cpp_home="${VEHICLECRAFT_CPP_HOME:-$HOME/.cache/vehiclecraft-cpp}"
find_tool() {
  local tool_name="$1"
  if command -v "$tool_name" >/dev/null 2>&1; then
    command -v "$tool_name"
  elif [[ -x "$cpp_home/sysroot/usr/lib/llvm-18/bin/$tool_name" ]]; then
    echo "$cpp_home/sysroot/usr/lib/llvm-18/bin/$tool_name"
  else
    echo ""
  fi
}
clang_format_bin="$(find_tool clang-format-18)"
[[ -n "$clang_format_bin" ]] || clang_format_bin="$(find_tool clang-format)"
clang_tidy_bin="$(find_tool clang-tidy-18)"
[[ -n "$clang_tidy_bin" ]] || clang_tidy_bin="$(find_tool clang-tidy)"
if [[ -z "$clang_format_bin" || -z "$clang_tidy_bin" ]]; then
  echo "verify: clang-format/clang-tidy not found; run cpp-game-kit/toolchain/setup.sh" >&2
  exit 1
fi

source_files=()
while IFS= read -r -d '' file; do
  source_files+=("$file")
done < <(find "$project_directory/source" "$project_directory/tests" \
  \( -name '*.cpp' -o -name '*.hpp' \) -print0 | sort -z)
if [[ ${#source_files[@]} -eq 0 ]]; then
  echo "verify: no source files under $project_directory/source" >&2
  exit 1
fi

build_directory="$project_directory/build/verify"
asan_build_directory="$project_directory/build/verify-asan"

echo "verify: [1/6] clang-format check ($project_directory)"
"$clang_format_bin" --dry-run --Werror "${source_files[@]}"

echo "verify: [2/6] configure and build (strict warnings are in CMakeLists.txt)"
cmake -S "$project_directory" -B "$build_directory" -G Ninja \
  --toolchain "$toolchain_file" \
  -DVEHICLECRAFT_CPP_KIT_ROOT="$kit_directory" \
  -DCMAKE_BUILD_TYPE="${BUILD_TYPE:-RelWithDebInfo}"
cmake --build "$build_directory"

echo "verify: [3/6] clang-tidy"
# Why cpp-only: the compile database has entries only for translation units, so
# headers checked standalone fail on missing include paths; every header is
# still checked through the .cpp files that include it.
cpp_files=()
for file in "${source_files[@]}"; do
  [[ "$file" == *.cpp ]] && cpp_files+=("$file")
done
"$clang_tidy_bin" -p "$build_directory" "${cpp_files[@]}"

echo "verify: [4/6] ctest"
ctest --test-dir "$build_directory" --output-on-failure

echo "verify: [5/6] ASan+UBSan build and run of the tests"
cmake -S "$project_directory" -B "$asan_build_directory" -G Ninja \
  --toolchain "$toolchain_file" \
  -DVEHICLECRAFT_CPP_KIT_ROOT="$kit_directory" \
  -DCMAKE_BUILD_TYPE=Debug \
  -DCMAKE_CXX_FLAGS="-fsanitize=address,undefined -fno-sanitize-recover=all" \
  -DCMAKE_EXE_LINKER_FLAGS="-fsanitize=address,undefined"
test_target="${VEHICLECRAFT_VERIFY_TEST_TARGET:-game-simulation-tests}"
cmake --build "$asan_build_directory" --target "$test_target"
"$asan_build_directory/$test_target"

echo "verify: [6/6] simulation and server include check"
# The simulation core is pure: no window, renderer, UI, JSON data, network or
# platform-SDK headers may enter it, and the server links nothing but it.
include_check_directories=()
for candidate in "$project_directory/source/sim" "$project_directory/source/server"; do
  [[ -d "$candidate" ]] && include_check_directories+=("$candidate")
done
if grep -RInE '#include[[:space:]]*[<"][^>"]*(SDL|filament|gltfio|RmlUi|nlohmann|steam|Steam|render/|platform/)' \
    "${include_check_directories[@]}"; then
  echo "verify: forbidden include above" >&2
  exit 1
fi

echo "verify: OK ($project_directory)"
