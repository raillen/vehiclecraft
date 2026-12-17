cmake_minimum_required(VERSION 3.28)
project(vehiclecraft-game LANGUAGES C CXX)

set(CMAKE_CXX_STANDARD 23)
set(CMAKE_CXX_STANDARD_REQUIRED ON)
set(CMAKE_CXX_EXTENSIONS OFF)
set(CMAKE_EXPORT_COMPILE_COMMANDS ON)

# Release is -O2 -DNDEBUG (CMake's default is -O3). The toolchain keeps -ffp-contract=off in every preset.
set(CMAKE_C_FLAGS_RELEASE "-O2 -DNDEBUG")
set(CMAKE_CXX_FLAGS_RELEASE "-O2 -DNDEBUG")

option(VEHICLECRAFT_SANITIZER "Build with AddressSanitizer and UndefinedBehaviorSanitizer" OFF)
option(VEHICLECRAFT_TSAN "Build with ThreadSanitizer" OFF)
if(VEHICLECRAFT_SANITIZER AND VEHICLECRAFT_TSAN)
  message(FATAL_ERROR "VEHICLECRAFT_SANITIZER e VEHICLECRAFT_TSAN não podem ser usados juntos")
endif()
if(VEHICLECRAFT_SANITIZER)
  # -fno-sanitize=vptr: libc++'s std::ostringstream in Catch2 trips a false vptr report.
  add_compile_options(-fsanitize=address,undefined -fno-sanitize=vptr -fno-sanitize-recover=all)
  add_link_options(-fsanitize=address,undefined)
elseif(VEHICLECRAFT_TSAN)
  add_compile_options(-fsanitize=thread)
  add_link_options(-fsanitize=thread)
endif()
if(NOT CMAKE_BUILD_TYPE AND NOT CMAKE_CONFIGURATION_TYPES)
  message(WARNING "CMAKE_BUILD_TYPE está vazio: configure com um preset (por exemplo --preset release) ou defina -DCMAKE_BUILD_TYPE.")
endif()

if(CMAKE_BUILD_TYPE)
  set(VEHICLECRAFT_BUILD_TYPE "${CMAKE_BUILD_TYPE}")
else()
  set(VEHICLECRAFT_BUILD_TYPE "desconhecido")
endif()
# Report the actual optimization flag reaching the compiler, not the build-type name.
set(VEHICLECRAFT_BUILD_OPTIMIZATION "-O0")
string(TOUPPER "${CMAKE_BUILD_TYPE}" vehiclecraft_build_type_upper)
if(vehiclecraft_build_type_upper)
  set(vehiclecraft_effective_cxx_flags "${CMAKE_CXX_FLAGS} ${CMAKE_CXX_FLAGS_${vehiclecraft_build_type_upper}}")
  string(REGEX MATCHALL "(^| )-O[0-9A-Za-z]+( |$)" vehiclecraft_optimization_matches "${vehiclecraft_effective_cxx_flags}")
  if(vehiclecraft_optimization_matches)
    list(GET vehiclecraft_optimization_matches -1 vehiclecraft_optimization_match)
    string(STRIP "${vehiclecraft_optimization_match}" VEHICLECRAFT_BUILD_OPTIMIZATION)
  endif()
endif()
set(VEHICLECRAFT_GIT_INFO_HEADER "${CMAKE_CURRENT_BINARY_DIR}/generated/build-git-info.hpp")
execute_process(COMMAND "${CMAKE_COMMAND}"
  "-DSOURCE_DIR=${CMAKE_CURRENT_SOURCE_DIR}"
  "-DOUTPUT_HEADER=${VEHICLECRAFT_GIT_INFO_HEADER}"
  -P "${CMAKE_CURRENT_SOURCE_DIR}/cmake/update-git-commit.cmake")
add_custom_target(vehiclecraft-git-info
  COMMAND "${CMAKE_COMMAND}"
    "-DSOURCE_DIR=${CMAKE_CURRENT_SOURCE_DIR}"
    "-DOUTPUT_HEADER=${VEHICLECRAFT_GIT_INFO_HEADER}"
    -P "${CMAKE_CURRENT_SOURCE_DIR}/cmake/update-git-commit.cmake"
  BYPRODUCTS "${VEHICLECRAFT_GIT_INFO_HEADER}"
  COMMENT "atualizando hash de commit do build")

# Pinned dependencies (Filament package in the cache, SDL3/RmlUi/json/Catch2 via FetchContent with hashes).
include("${CMAKE_CURRENT_SOURCE_DIR}/../cpp-game-kit/toolchain/dependencies.cmake")
declare_filament_target()
declare_interface_dependencies()
declare_data_dependencies()
declare_test_dependencies()

# Strict warnings for our own targets only (-Werror). The toolchain already sets -ffp-contract=off.
function(apply_strict_warnings target_name)
  target_compile_options(${target_name} PRIVATE
    -Wall -Wextra -Wpedantic -Wconversion -Wshadow -Wold-style-cast -Werror)
endfunction()

# --- Deterministic simulation core: standard library only, no window/GPU/clock/files/JSON/network. ---
add_library(vehiclecraft-sim STATIC
  source/sim/src/terrain.cpp
  source/sim/src/ring-index.cpp
  source/sim/src/engine-curve.cpp
  source/sim/src/drive-dynamics.cpp
  source/sim/src/drive-dynamics-step.cpp
  source/sim/src/drive-physics.cpp
  source/sim/src/body-attitude.cpp
  source/sim/src/chase-camera.cpp)
target_include_directories(vehiclecraft-sim PUBLIC source/sim/include)
apply_strict_warnings(vehiclecraft-sim)

# --- Race HUD data: pure deterministic race model, pace rivals, fuel, delta, tire thermal, minimap projection. ---
add_library(vehiclecraft-race STATIC
  source/race/src/race-format.cpp
  source/race/src/race-state.cpp
  source/race/src/race-consumables.cpp
  source/race/src/race-minimap.cpp)
target_include_directories(vehiclecraft-race PUBLIC source/race/include)
apply_strict_warnings(vehiclecraft-race)

# --- Contract loading: vehicle/circuit JSON into domain types (depends on sim). ---
add_library(vehiclecraft-world STATIC
  source/world/src/vehicle-contract.cpp
  source/world/src/circuit-contract.cpp)
target_include_directories(vehiclecraft-world PUBLIC source/world/include)
target_link_libraries(vehiclecraft-world PUBLIC vehiclecraft-sim nlohmann_json::nlohmann_json)
apply_strict_warnings(vehiclecraft-world)

# --- Driving session: fixed-step loop, lap timing, cameras, autopilot (depends on world and sim). ---
add_library(vehiclecraft-session STATIC
  source/session/src/driving-session.cpp
  source/session/src/driving-session-autopilot.cpp
  source/session/src/driving-session-camera.cpp)
target_include_directories(vehiclecraft-session PUBLIC source/session/include)
target_link_libraries(vehiclecraft-session PUBLIC vehiclecraft-world vehiclecraft-sim)
apply_strict_warnings(vehiclecraft-session)

# --- Procedural drive audio: pure synthesizer (sim types only) plus the thin SDL3 output bridge. ---
add_library(vehiclecraft-audio STATIC
  source/audio/src/drive-audio.cpp
  source/audio/src/sdl-audio-output.cpp)
target_include_directories(vehiclecraft-audio PUBLIC source/audio/include)
target_link_libraries(vehiclecraft-audio PUBLIC vehiclecraft-sim SDL3::SDL3)
apply_strict_warnings(vehiclecraft-audio)

# --- Visual settings: pure JSON model, persistence and bounds (no Filament, no windowing). ---
add_library(vehiclecraft-settings STATIC
  source/settings/src/visual-settings.cpp)
target_include_directories(vehiclecraft-settings PUBLIC source/settings/include)
target_link_libraries(vehiclecraft-settings PUBLIC nlohmann_json::nlohmann_json)
apply_strict_warnings(vehiclecraft-settings)

# --- Platform boundary: interface plus stub only (no Steam SDK in this version). ---
add_library(vehiclecraft-platform STATIC
  source/platform/src/platform-services.cpp)
target_include_directories(vehiclecraft-platform PUBLIC source/platform/include)
apply_strict_warnings(vehiclecraft-platform)

# --- Filament materials compiled with matc at build time. ---
# The Filament tools may need a newer glibc than the system one; fall back to the newest flatpak runtime loader when present.
set(VEHICLECRAFT_MATC_COMMAND "${FILAMENT_MATC}")
execute_process(COMMAND "${FILAMENT_MATC}" --version RESULT_VARIABLE vehiclecraft_matc_probe_result OUTPUT_QUIET ERROR_QUIET)
if(NOT vehiclecraft_matc_probe_result EQUAL 0)
  file(GLOB vehiclecraft_flatpak_loaders
    "$ENV{HOME}/.local/share/flatpak/runtime/org.gnome.Platform/x86_64/*/active/files/lib64/ld-linux-x86-64.so.2"
    "$ENV{HOME}/.local/share/flatpak/runtime/org.freedesktop.Platform/x86_64/*/active/files/lib64/ld-linux-x86-64.so.2")
  if(vehiclecraft_flatpak_loaders)
    list(SORT vehiclecraft_flatpak_loaders)
    list(GET vehiclecraft_flatpak_loaders -1 vehiclecraft_flatpak_loader)
    get_filename_component(vehiclecraft_flatpak_libdir "${vehiclecraft_flatpak_loader}" DIRECTORY)
    get_filename_component(vehiclecraft_flatpak_filesdir "${vehiclecraft_flatpak_libdir}" DIRECTORY)
    set(VEHICLECRAFT_MATC_COMMAND "${vehiclecraft_flatpak_loader}" "--library-path" "${vehiclecraft_flatpak_filesdir}/lib/x86_64-linux-gnu:${vehiclecraft_flatpak_filesdir}/lib" "${FILAMENT_MATC}")
  endif()
endif()

set(vehiclecraft_material_sources
  source/render/materials/lit-textured.mat
  source/render/materials/ui-unlit.mat
  source/render/materials/blur-post.mat)
set(vehiclecraft_material_outputs "")
foreach(material_source IN LISTS vehiclecraft_material_sources)
  get_filename_component(material_name "${material_source}" NAME_WE)
  set(material_output "${CMAKE_CURRENT_BINARY_DIR}/materials/${material_name}.filamat")
  add_custom_command(
    OUTPUT "${material_output}"
    COMMAND "${CMAKE_COMMAND}" -E make_directory "${CMAKE_CURRENT_BINARY_DIR}/materials"
    COMMAND ${VEHICLECRAFT_MATC_COMMAND} --api all -o "${material_output}" "${CMAKE_CURRENT_SOURCE_DIR}/${material_source}"
    DEPENDS "${CMAKE_CURRENT_SOURCE_DIR}/${material_source}"
    COMMENT "matc ${material_name}.mat"
    VERBATIM)
  list(APPEND vehiclecraft_material_outputs "${material_output}")
endforeach()
add_custom_target(vehiclecraft-materials DEPENDS ${vehiclecraft_material_outputs})

# --- Filament render layer: scene, car GLB, RmlUi render interface (reads state by value). ---
add_library(vehiclecraft-render STATIC
  source/render/src/render-engine.cpp
  source/render/src/mesh-builder.cpp
  source/render/src/track-scene.cpp
  source/render/src/car-model.cpp
  source/render/src/rml-render-interface.cpp
  source/render/src/race-hud-elements.cpp
  source/render/src/render-counters.cpp)
target_include_directories(vehiclecraft-render PUBLIC source/render/include PRIVATE source/render/src)
target_link_libraries(vehiclecraft-render PUBLIC vehiclecraft-world vehiclecraft-sim vehiclecraft-race vehiclecraft-settings Filament::filament)
target_link_libraries(vehiclecraft-render PRIVATE RmlUi::RmlUi)
apply_strict_warnings(vehiclecraft-render)
add_dependencies(vehiclecraft-render vehiclecraft-materials)
target_compile_definitions(vehiclecraft-render PRIVATE
  "VEHICLECRAFT_MATERIALS_DIR=\"${CMAKE_CURRENT_BINARY_DIR}/materials\"")

# --- Application: SDL window, input, RmlUi documents, composition root. ---
add_executable(vehiclecraft-game
  source/app/src/main.cpp
  source/app/src/game-application.cpp
  source/app/src/command-line.cpp
  source/app/src/benchmark.cpp
  source/app/src/benchmark-assets.cpp
  source/app/src/benchmark-measure.cpp
  source/app/src/benchmark-report.cpp)
target_include_directories(vehiclecraft-game PRIVATE "${CMAKE_CURRENT_BINARY_DIR}/generated")
add_dependencies(vehiclecraft-game vehiclecraft-git-info)
target_link_libraries(vehiclecraft-game PRIVATE
  vehiclecraft-race
  vehiclecraft-settings
  vehiclecraft-session
  vehiclecraft-render
  vehiclecraft-audio
  vehiclecraft-platform
  SDL3::SDL3
  RmlUi::RmlUi
  Filament::filament)
target_compile_definitions(vehiclecraft-game PRIVATE
  "VEHICLECRAFT_BUILD_TYPE=\"${VEHICLECRAFT_BUILD_TYPE}\""
  "VEHICLECRAFT_BUILD_OPTIMIZATION=\"${VEHICLECRAFT_BUILD_OPTIMIZATION}\"")
apply_strict_warnings(vehiclecraft-game)

# Runtime assets next to the executable: exported cars/circuit, documents, font, IBL from the Filament package.
# PRE_BUILD (not POST_BUILD) so document/style edits refresh on every build, not only on relink.
add_custom_command(TARGET vehiclecraft-game PRE_BUILD
  COMMAND "${CMAKE_COMMAND}" -E make_directory "$<TARGET_FILE_DIR:vehiclecraft-game>/assets"
  COMMAND "${CMAKE_COMMAND}" -E copy_directory "${CMAKE_CURRENT_SOURCE_DIR}/assets/documents" "$<TARGET_FILE_DIR:vehiclecraft-game>/assets/documents"
  COMMAND "${CMAKE_COMMAND}" -E copy_directory "${CMAKE_CURRENT_SOURCE_DIR}/assets/fonts" "$<TARGET_FILE_DIR:vehiclecraft-game>/assets/fonts"
  COMMAND "${CMAKE_COMMAND}" "-DCOPY_FROM=${CMAKE_CURRENT_SOURCE_DIR}/assets/generated" "-DCOPY_TO=$<TARGET_FILE_DIR:vehiclecraft-game>/assets" -P "${CMAKE_CURRENT_SOURCE_DIR}/cmake/copy-if-exists.cmake"
  COMMENT "copiando ativos do jogo para a pasta do executável"
  VERBATIM)

# --- Tests (Catch2): handling acceptance, determinism, contract validation. ---
enable_testing()
add_executable(vehiclecraft-tests
  source/app/src/command-line.cpp
  source/app/src/benchmark-assets.cpp
  source/app/src/benchmark-measure.cpp
  source/app/src/benchmark-report.cpp
  source/app/src/benchmark.cpp
  tests/handling.test.cpp
  tests/sim-determinism.test.cpp
  tests/world-contract.test.cpp
  tests/drive-audio.test.cpp
  tests/race-hud.test.cpp
  tests/j00-audio-tsan.test.cpp
  tests/j00-infrastructure.test.cpp
  tests/j00-benchmark-session.test.cpp
  tests/visual-settings.test.cpp)
target_link_libraries(vehiclecraft-tests PRIVATE vehiclecraft-session vehiclecraft-world vehiclecraft-sim vehiclecraft-audio vehiclecraft-race vehiclecraft-settings vehiclecraft-render RmlUi::RmlUi Catch2::Catch2WithMain)
target_include_directories(vehiclecraft-tests PRIVATE source/app/src "${CMAKE_CURRENT_BINARY_DIR}/generated")
add_dependencies(vehiclecraft-tests vehiclecraft-git-info)
target_compile_definitions(vehiclecraft-tests PRIVATE
  "VEHICLECRAFT_GENERATED_DIR=\"${CMAKE_CURRENT_SOURCE_DIR}/assets/generated\""
  "VEHICLECRAFT_SOURCE_DIR=\"${CMAKE_CURRENT_SOURCE_DIR}\""
  "VEHICLECRAFT_BUILD_TYPE=\"${VEHICLECRAFT_BUILD_TYPE}\""
  "VEHICLECRAFT_BUILD_OPTIMIZATION=\"${VEHICLECRAFT_BUILD_OPTIMIZATION}\""
  "VEHICLECRAFT_MATERIALS_DIR=\"${CMAKE_CURRENT_BINARY_DIR}/materials\"")
apply_strict_warnings(vehiclecraft-tests)
add_test(NAME vehiclecraft-tests COMMAND vehiclecraft-tests)
