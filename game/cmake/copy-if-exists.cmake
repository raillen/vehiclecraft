# Copies a directory when it exists (used for the gitignored exported game assets); silent no-op otherwise.
if(EXISTS "${COPY_FROM}")
  file(COPY "${COPY_FROM}" DESTINATION "${COPY_TO}")
endif()
