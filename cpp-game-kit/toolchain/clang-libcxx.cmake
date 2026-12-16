# Clang 18 with a static libc++ 18, the standard library the prebuilt Filament was compiled against.
if(DEFINED ENV{VEHICLECRAFT_CPP_HOME})
  set(VEHICLECRAFT_CPP_HOME "$ENV{VEHICLECRAFT_CPP_HOME}")
else()
  set(VEHICLECRAFT_CPP_HOME "$ENV{HOME}/.cache/vehiclecraft-cpp")
endif()
set(LIBCXX_ROOT "${VEHICLECRAFT_CPP_HOME}/sysroot/usr/lib/llvm-18")

if(NOT EXISTS "${LIBCXX_ROOT}/lib/libc++.a")
  message(FATAL_ERROR "Toolchain ausente. Rode cpp-game-kit/toolchain/setup.sh")
endif()

set(CMAKE_C_COMPILER clang-18)
set(CMAKE_CXX_COMPILER clang++-18)
# Fused multiply-add changes results between CPUs, so contraction stays off for every target.
set(CMAKE_C_FLAGS_INIT "-ffp-contract=off")
set(CMAKE_CXX_FLAGS_INIT "-ffp-contract=off -nostdinc++ -isystem ${LIBCXX_ROOT}/include/c++/v1")
set(CMAKE_EXE_LINKER_FLAGS_INIT "-nostdlib++")
set(CMAKE_SHARED_LINKER_FLAGS_INIT "-nostdlib++")
set(CMAKE_CXX_STANDARD_LIBRARIES_INIT "${LIBCXX_ROOT}/lib/libc++.a ${LIBCXX_ROOT}/lib/libc++abi.a -lpthread -ldl -lm")
# The project uses headers, not C++20 modules; scanning would also require clang-scan-deps.
set(CMAKE_CXX_SCAN_FOR_MODULES OFF)
