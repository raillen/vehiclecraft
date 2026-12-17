# Atualiza o hash e marcador -dirty do commit a cada build.
if(NOT DEFINED SOURCE_DIR OR NOT DEFINED OUTPUT_HEADER)
  message(FATAL_ERROR "SOURCE_DIR e OUTPUT_HEADER são obrigatórios")
endif()

execute_process(COMMAND git rev-parse --short=12 HEAD
  WORKING_DIRECTORY "${SOURCE_DIR}"
  OUTPUT_VARIABLE git_commit OUTPUT_STRIP_TRAILING_WHITESPACE
  ERROR_QUIET RESULT_VARIABLE git_result)

if(NOT git_result EQUAL 0 OR NOT git_commit)
  set(git_commit "desconhecido")
else()
  execute_process(COMMAND git status --porcelain
    WORKING_DIRECTORY "${SOURCE_DIR}"
    OUTPUT_VARIABLE git_status OUTPUT_STRIP_TRAILING_WHITESPACE
    ERROR_QUIET RESULT_VARIABLE git_status_result)
  if(git_status_result EQUAL 0 AND NOT git_status STREQUAL "")
    string(APPEND git_commit "-dirty")
  endif()
endif()

get_filename_component(output_dir "${OUTPUT_HEADER}" DIRECTORY)
file(MAKE_DIRECTORY "${output_dir}")
set(header_temp "${OUTPUT_HEADER}.tmp")
file(WRITE "${header_temp}" "#pragma once\nnamespace vehiclecraft::app::detail {\ninline constexpr const char* kGeneratedGitCommit = \"${git_commit}\";\n}\n")
execute_process(COMMAND "${CMAKE_COMMAND}" -E copy_if_different "${header_temp}" "${OUTPUT_HEADER}")
file(REMOVE "${header_temp}")
