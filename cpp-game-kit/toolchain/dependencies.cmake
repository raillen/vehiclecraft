# Pinned third-party libraries. Include once from the top-level CMakeLists.txt.
include(FetchContent)

# Why: CMake 3.28's FetchContent populate test step cd's into _deps/<dep>-build,
# which does not exist yet on a fresh configure (fails with "can't cd to ...").
foreach(content_name sdl3 rmlui nlohmann_json catch2)
  file(MAKE_DIRECTORY "${CMAKE_BINARY_DIR}/_deps/${content_name}-build")
endforeach()

set(FILAMENT_ROOT "${VEHICLECRAFT_CPP_HOME}/filament-1.82.0")
set(FILAMENT_MATC "${FILAMENT_ROOT}/bin/matc")
set(FILAMENT_CMGEN "${FILAMENT_ROOT}/bin/cmgen")

function(declare_filament_target)
  set(filament_library_names
    filament backend bluegl bluevk filabridge filaflat filamat shaders utils geometry smol-v ibl abseil
    webgpu_dawn zstd gltfio gltfio_core dracodec meshoptimizer mikktspace ktxreader basis_transcoder
    stb image uberarchive uberzlib filament-iblprefilter filament-generatePrefilterMipmap camutils)
  set(filament_library_files "")
  foreach(library_name IN LISTS filament_library_names)
    list(APPEND filament_library_files "${FILAMENT_ROOT}/lib/x86_64/lib${library_name}.a")
  endforeach()
  add_library(filament_engine INTERFACE)
  add_library(Filament::filament ALIAS filament_engine)
  # SYSTEM: Filament headers emit C++23 deprecation warnings that would break -Werror.
  target_include_directories(filament_engine SYSTEM INTERFACE "${FILAMENT_ROOT}/include")
  target_link_libraries(filament_engine INTERFACE -Wl,--start-group ${filament_library_files} -Wl,--end-group X11 dl pthread)
endfunction()

function(declare_interface_dependencies)
  set(SDL_SHARED OFF CACHE BOOL "" FORCE)
  set(SDL_STATIC ON CACHE BOOL "" FORCE)
  set(SDL_TEST_LIBRARY OFF CACHE BOOL "" FORCE)
  set(BUILD_SHARED_LIBS OFF CACHE BOOL "" FORCE)
  FetchContent_Declare(SDL3 SYSTEM
    URL https://github.com/libsdl-org/SDL/releases/download/release-3.4.22/SDL3-3.4.22.tar.gz
    URL_HASH SHA256=60311d7eb782ba4db8dcf29c01c25e04071973a464a31dd96016dcdbe3ec9427)
  FetchContent_Declare(RmlUi SYSTEM
    URL https://github.com/mikke89/RmlUi/archive/refs/tags/6.3.tar.gz
    URL_HASH SHA256=d977298bb6147610e5984d5db85ddf284020d655a8713913f6982074f1dbdede)
  FetchContent_MakeAvailable(SDL3 RmlUi)
endfunction()

function(declare_data_dependencies)
  FetchContent_Declare(nlohmann_json SYSTEM
    URL https://github.com/nlohmann/json/releases/download/v3.12.0/json.tar.xz
    URL_HASH SHA256=42f6e95cad6ec532fd372391373363b62a14af6d771056dbfc86160e6dfff7aa)
  FetchContent_MakeAvailable(nlohmann_json)
endfunction()

function(declare_test_dependencies)
  FetchContent_Declare(Catch2 SYSTEM
    URL https://github.com/catchorg/Catch2/archive/refs/tags/v3.16.1.tar.gz
    URL_HASH SHA256=d16bd1b8b2364918bd472cb216394acb93bde6784890df0d91bccfb3f28d777d)
  FetchContent_MakeAvailable(Catch2)
endfunction()
