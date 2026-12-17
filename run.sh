#!/usr/bin/env bash
# Atalho rápido para abrir o jogo nativo (C++), o estúdio web ou ambos.
set -euo pipefail

readonly REPOSITORY_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
readonly GAME_SOURCE_DIR="${REPOSITORY_ROOT}/game"
readonly GAME_BINARY="${GAME_SOURCE_DIR}/build-release/vehiclecraft-game"
readonly GENERATED_ASSETS_DIR="${GAME_SOURCE_DIR}/assets/generated"

printUsage() {
  cat <<'EOF'
Uso: ./run.sh [opções] [modo] [argumentos...]

Modos:
  jogo | game           Abre o jogo C++ em Release (padrão)
  estudio | studio      Abre o estúdio web em http://127.0.0.1:3020
  tudo | all            Sobe o estúdio web em segundo plano e abre o jogo C++

Opções do atalho (antes do modo ou dos argumentos do jogo):
  --assets              Reexporta carros e circuito (npm run game:assets)
  --rebuild             Reconfigura e recompila game/ no preset release
  -h, --help            Mostra esta ajuda

Exemplos:
  ./run.sh
  ./run.sh --car car.opala --style simcade --mute
  ./run.sh --rebuild jogo --backend opengl
  ./run.sh estudio
EOF
}

hasCompleteGameAssets() {
  local required_files=(
    "circuit.json"
    "car.evo-sedan.glb"
    "car.evo-sedan.vehicle.json"
    "car.opala.glb"
    "car.opala.vehicle.json"
    "car.popular-classico.glb"
    "car.popular-classico.vehicle.json"
  )
  local file_name
  for file_name in "${required_files[@]}"; do
    if [[ ! -s "${GENERATED_ASSETS_DIR}/${file_name}" ]]; then
      return 1
    fi
  done
  return 0
}

ensureNodeDependencies() {
  if [[ ! -d "${REPOSITORY_ROOT}/node_modules" ]]; then
    echo "[run.sh] node_modules ausente; executando npm install..."
    (cd "${REPOSITORY_ROOT}" && npm install)
  fi
}

ensureGameAssets() {
  local force_export="$1"
  if [[ "${force_export}" == "true" ]] || ! hasCompleteGameAssets; then
    ensureNodeDependencies
    echo "[run.sh] exportando ativos para game/assets/generated/..."
    (cd "${REPOSITORY_ROOT}" && npm run game:assets)
  fi
}

ensureGameBinary() {
  local force_rebuild="$1"
  if [[ "${force_rebuild}" == "true" ]] || [[ ! -x "${GAME_BINARY}" ]]; then
    local parallel_jobs
    parallel_jobs="$(nproc 2>/dev/null || echo 4)"
    echo "[run.sh] compilando jogo C++ (preset release, -j ${parallel_jobs})..."
    (cd "${GAME_SOURCE_DIR}" && cmake --preset release && cmake --build --preset release -j "${parallel_jobs}")
  fi
  if [[ ! -x "${GAME_BINARY}" ]]; then
    echo "[run.sh] erro: binário ausente após build em ${GAME_BINARY}" >&2
    exit 1
  fi
}

runStudioMode() {
  ensureNodeDependencies
  cd "${REPOSITORY_ROOT}"
  exec npm run dev "$@"
}

runGameMode() {
  local force_assets="$1"
  local force_rebuild="$2"
  shift 2
  ensureGameAssets "${force_assets}"
  ensureGameBinary "${force_rebuild}"
  cd "${REPOSITORY_ROOT}"
  exec "${GAME_BINARY}" "$@"
}

cleanupBackgroundStudio() {
  if [[ -n "${STUDIO_BACKGROUND_PID:-}" ]] && kill -0 "${STUDIO_BACKGROUND_PID}" 2>/dev/null; then
    pkill -TERM -P "${STUDIO_BACKGROUND_PID}" 2>/dev/null || true
    kill -TERM "${STUDIO_BACKGROUND_PID}" 2>/dev/null || true
    wait "${STUDIO_BACKGROUND_PID}" 2>/dev/null || true
  fi
  STUDIO_BACKGROUND_PID=""
  if [[ -n "${STUDIO_BACKGROUND_LOG:-}" ]]; then
    rm -f "${STUDIO_BACKGROUND_LOG}"
    STUDIO_BACKGROUND_LOG=""
  fi
}

runAllMode() {
  local force_assets="$1"
  local force_rebuild="$2"
  shift 2
  ensureNodeDependencies
  ensureGameAssets "${force_assets}"
  ensureGameBinary "${force_rebuild}"
  STUDIO_BACKGROUND_LOG="$(mktemp)"
  (cd "${REPOSITORY_ROOT}" && exec npm run dev) >"${STUDIO_BACKGROUND_LOG}" 2>&1 &
  STUDIO_BACKGROUND_PID="$!"
  trap cleanupBackgroundStudio EXIT INT TERM
  echo "[run.sh] estúdio web em http://127.0.0.1:3020 (PID ${STUDIO_BACKGROUND_PID})"
  local game_status=0
  (cd "${REPOSITORY_ROOT}" && "${GAME_BINARY}" "$@") || game_status=$?
  cleanupBackgroundStudio
  trap - EXIT INT TERM
  return "${game_status}"
}

main() {
  local force_assets="false"
  local force_rebuild="false"
  while [[ $# -gt 0 ]]; do
    case "$1" in
      -h|--help)
        printUsage
        exit 0
        ;;
      --assets)
        force_assets="true"
        shift
        ;;
      --rebuild)
        force_rebuild="true"
        shift
        ;;
      *)
        break
        ;;
    esac
  done

  local mode="jogo"
  if [[ $# -gt 0 && "$1" != -* ]]; then
    case "$1" in
      jogo|game)
        mode="jogo"
        shift
        ;;
      estudio|estúdio|studio|web)
        mode="estudio"
        shift
        ;;
      tudo|all)
        mode="tudo"
        shift
        ;;
      *)
        echo "[run.sh] modo inválido: '$1'. Use: jogo, estudio ou tudo (ou --help)." >&2
        exit 1
        ;;
    esac
  fi

  case "${mode}" in
    jogo) runGameMode "${force_assets}" "${force_rebuild}" "$@" ;;
    estudio) runStudioMode "$@" ;;
    tudo) runAllMode "${force_assets}" "${force_rebuild}" "$@" ;;
  esac
}

main "$@"
