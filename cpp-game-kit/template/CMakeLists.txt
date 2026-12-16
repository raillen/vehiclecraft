cmake_minimum_required(VERSION 3.28)
project(game-template LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

# The toolchain (Filament, libc++) lives in the kit directory. Inside this
# repository it is the parent of this template; copied out of the repository,
# pass -DVEHICLECRAFT_CPP_KIT_ROOT=<directory-that-contains-toolchain/>.
set(VEHICLECRAFT_CPP_KIT_ROOT "${CMAKE_CURRENT_SOURCE_DIR}/.." CACHE PATH
  "Directory that contains the toolchain/ folder of cpp-game-kit")
set(vehiclecraft_cpp_dependencies_file
  "${VEHICLECRAFT_CPP_KIT_ROOT}/toolchain/dependencies.cmake")
if(NOT EXISTS "${vehiclecraft_cpp_dependencies_file}")
  message(FATAL_ERROR
    "toolchain/dependencies.cmake not found under VEHICLECRAFT_CPP_KIT_ROOT="
    "${VEHICLECRAFT_CPP_KIT_ROOT}. Copy cpp-game-kit/toolchain/ next to this "
    "project or pass -DVEHICLECRAFT_CPP_KIT_ROOT=<that-parent-directory>.")
endif()
include("${vehiclecraft_cpp_dependencies_file}")
declare_filament_target()
declare_interface_dependencies()
declare_data_dependencies()
declare_test_dependencies()

set(game_warning_options
  -Wall -Wextra -Wpedantic -Wconversion -Wshadow -Werror)

# --- simulation: pure, deterministic, no platform includes -------------------
add_library(game-simulation STATIC
  source/sim/simulation.cpp)
target_include_directories(game-simulation PUBLIC source)
target_compile_options(game-simulation PRIVATE ${game_warning_options})

# --- platform boundary: Steam stays behind this interface --------------------
add_library(game-platform STATIC
  source/platform/platform-services.cpp)
target_include_directories(game-platform PUBLIC source)
target_compile_options(game-platform PRIVATE ${game_warning_options})

# --- render: Filament behind a RAII wrapper ----------------------------------
add_library(game-render STATIC
  source/render/render-engine.cpp)
target_include_directories(game-render PUBLIC source)
target_link_libraries(game-render PUBLIC Filament::filament)
target_compile_options(game-render PRIVATE ${game_warning_options})

# --- application: SDL3 window plus the steps above ---------------------------
add_executable(game-app
  source/app/main.cpp)
target_link_libraries(game-app PRIVATE
  game-simulation game-render SDL3::SDL3)
target_compile_options(game-app PRIVATE ${game_warning_options})

# --- server: headless loop over the simulation only --------------------------
add_executable(game-server
  source/server/main.cpp)
target_link_libraries(game-server PRIVATE game-simulation)
target_compile_options(game-server PRIVATE ${game_warning_options})

enable_testing()
add_executable(game-simulation-tests
  tests/simulation-test.cpp)
target_link_libraries(game-simulation-tests PRIVATE
  game-simulation Catch2::Catch2WithMain)
target_compile_options(game-simulation-tests PRIVATE ${game_warning_options})
add_test(NAME simulation COMMAND game-simulation-tests)
