#!/usr/bin/env bash
# Prepares the C++ toolchain without root: prebuilt Filament plus LLVM 18 libc++, clang-tidy and clang-format.
set -euo pipefail

readonly TOOLCHAIN_HOME="${VEHICLECRAFT_CPP_HOME:-$HOME/.cache/vehiclecraft-cpp}"
readonly FILAMENT_VERSION="1.82.0"
readonly FILAMENT_SHA256="3812b82ed832a151c4011e3d18c5368e1572633a745fee1e06caea3ff08e1230"
readonly FILAMENT_URL="https://github.com/google/filament/releases/download/v${FILAMENT_VERSION}/filament-v${FILAMENT_VERSION}-linux.tgz"
readonly FILAMENT_DIRECTORY="$TOOLCHAIN_HOME/filament-$FILAMENT_VERSION"
readonly SYSROOT_DIRECTORY="$TOOLCHAIN_HOME/sysroot"
readonly LLVM_PACKAGES=(libc++-18-dev libc++1-18 libc++abi-18-dev libc++abi1-18 libunwind-18-dev libunwind-18 clang-tidy-18 clang-tools-18 clang-format-18)

install_filament() {
  [[ -f "$FILAMENT_DIRECTORY/lib/x86_64/libfilament.a" ]] && return
  local download_directory
  download_directory="$(mktemp -d "$TOOLCHAIN_HOME/download.XXXXXX")"
  curl -fL --retry 3 -o "$download_directory/filament.tgz" "$FILAMENT_URL"
  echo "$FILAMENT_SHA256  $download_directory/filament.tgz" | sha256sum --check --quiet
  tar -xzf "$download_directory/filament.tgz" -C "$download_directory"
  mv "$download_directory/filament" "$FILAMENT_DIRECTORY"
  rm -rf "$download_directory"
}

# apt verifies the package signatures; dpkg -x only unpacks, so neither step needs root.
install_llvm_packages() {
  [[ -f "$SYSROOT_DIRECTORY/usr/lib/llvm-18/lib/libc++.a" && -x "$SYSROOT_DIRECTORY/usr/lib/llvm-18/bin/clang-tidy" ]] && return
  mkdir -p "$TOOLCHAIN_HOME/debs" "$SYSROOT_DIRECTORY"
  (cd "$TOOLCHAIN_HOME/debs" && apt-get download "${LLVM_PACKAGES[@]}")
  local package
  for package in "$TOOLCHAIN_HOME"/debs/*.deb; do dpkg -x "$package" "$SYSROOT_DIRECTORY"; done
}

for tool in clang++-18 cmake ninja curl apt-get dpkg; do
  command -v "$tool" >/dev/null || { echo "setup: falta a ferramenta '$tool'" >&2; exit 1; }
done
mkdir -p "$TOOLCHAIN_HOME"
install_filament
install_llvm_packages
echo "setup: OK ($TOOLCHAIN_HOME)"
