#!/usr/bin/env python3
"""Matriz de capturas sentinela do jogo C++ com folha de contato e comparação contra a base.

Uso:
    python3 game/scripts/capture-matrix.py [--matrix sentinelas] [--compare] [--update-base]
                                           [--captures-dir DIR] [--base-dir DIR]

Saída: captures/jogo/<matriz>/<data-hora>/ (fora do git) com os PNGs e contato.jpg (<= 400 KB).
--compare      compara cada captura PNG com docs/gauntlet/jogo/base/<matriz>/<nome>.jpg;
               falha (código 1) se algum par passar dos limites ou se faltar a base.
--update-base  grava as capturas como JPEG em docs/gauntlet/jogo/base/<matriz>/.
--captures-dir com --compare pula a captura e compara os PNGs existentes (teste de mudança plantada).
"""

import argparse
import collections
import datetime
import os
import re
import subprocess
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

REPO_ROOT = Path(__file__).resolve().parents[2]
DEFAULT_GAME_BINARY = REPO_ROOT / "game" / "build-release" / "vehiclecraft-game"
CAPTURES_ROOT = REPO_ROOT / "captures" / "jogo"
BASE_ROOT = REPO_ROOT / "docs" / "gauntlet" / "jogo" / "base"
CONTACT_MAX_BYTES = 400 * 1024
MATRIX_NAME = "sentinelas"
CARS = ("car.evo-sedan", "car.opala", "car.popular-classico")
STYLES = ("arcade", "simcade")
CAMERAS = ("chase", "hood", "orbit")
WIDTH, HEIGHT = 1280, 720
HUD_WIDTH, HUD_HEIGHT = 2000, 1125

# Limites de comparação (documentados em docs/game/README.md e base/README.md):
# - diferença média absoluta por canal (0-255) <= 3,0: ruído medido entre corridas com JPEG fica <= 1,75,
#   enquanto um desvio uniforme de +4 nos canais dá média >= 4,0 (rejeitado);
# - fração de pixels com diferença máxima de canal > 40/255 <= 1%: ruído medido fica <= 0,16% e uma
#   mudança localizada (carro/HUD/câmera) move essa fração bem acima de 1%.
MAX_MEAN_DIFF = 3.0
MAX_CHANGED_PIXEL_FRACTION = 0.01
PIXEL_DELTA_THRESHOLD = 40
CONSOLE_ERROR_PATTERN = re.compile(
    r"(?i)(^|[\s\[\(:])(error|fatal|erro inesperado|falha ao|assertion failed|uncaught exception|segmentation fault|abort)\b"
)
CONSOLE_WARNING_PATTERN = re.compile(
    r"(?i)\bwarn(?:ing)?\b|sampler parameters not set|Descriptor set .* was set between begin/endRenderPass"
)
DESCRIPTOR_HANDLE_PATTERN = re.compile(r"Descriptor set \(handle=\d+\)")


def capture_specs():
    specs = ["menu", "hud-demo"]
    for car in CARS:
        for style in STYLES:
            for camera in CAMERAS:
                specs.append(("direcao", car, style, camera))
            specs.append(("pausa", car, style))
    return specs


def capture_name(spec):
    if isinstance(spec, str):
        return spec
    if spec[0] == "pausa":
        return f"pausa_{spec[1]}_{spec[2]}"
    return f"direcao_{spec[3]}_{spec[1]}_{spec[2]}"


def capture_command(spec, output_path, game_binary):
    common = ["--backend", "vulkan", "--mute", "--capture", str(output_path)]
    if spec == "menu":
        return [str(game_binary), *common, "--capture-screen", "menu", "--window-size", f"{WIDTH}x{HEIGHT}"]
    if spec == "hud-demo":
        return [str(game_binary), *common, "--hud-demo", "--window-size", f"{HUD_WIDTH}x{HUD_HEIGHT}"]
    if spec[0] == "pausa":
        _, car, style = spec
        return [
            str(game_binary), *common, "--car", car, "--style", style, "--autopilot",
            "--capture-screen", "pause", "--window-size", f"{WIDTH}x{HEIGHT}",
        ]
    _, car, style, camera = spec
    return [
        str(game_binary), *common, "--car", car, "--style", style, "--autopilot", "--capture-seconds", "4",
        "--camera", camera, "--capture-screen", "drive", "--window-size", f"{WIDTH}x{HEIGHT}",
    ]


def normalize_warning_line(line):
    return DESCRIPTOR_HANDLE_PATTERN.sub("Descriptor set (handle=<id>)", line)


def report_console(name, output_dir, console_text, returncode):
    lines = console_text.splitlines()
    errors = [line for line in lines if CONSOLE_ERROR_PATTERN.search(line)]
    warnings = collections.Counter(normalize_warning_line(line) for line in lines if CONSOLE_WARNING_PATTERN.search(line))
    warning_total = sum(warnings.values())
    if warning_total > 0:
        print(f"  [avisos] {name}: {warning_total} ocorrência(s) ({len(warnings)} única(s))", flush=True)
    for warning, count in warnings.items():
        print(f"    [aviso x{count}] {warning}", flush=True)
    if errors or returncode != 0:
        if errors:
            sys.stderr.write("linhas de erro no console:\n" + "\n".join(errors) + "\n")
        raise SystemExit(
            f"falha ao capturar {name} (código {returncode}); console em {output_dir / (name + '.console.log')}"
        )
    return warning_total


def run_captures(output_dir, game_binary):
    if not game_binary.is_file():
        raise SystemExit(f"binário ausente: {game_binary} (rode cmake --build --preset release ou use --game-binary)")
    captured = []
    total_warnings = 0
    for spec in capture_specs():
        name = capture_name(spec)
        target = output_dir / f"{name}.png"
        command = capture_command(spec, target, game_binary)
        print(f"[captura] {name}", flush=True)
        result = subprocess.run(command, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True)
        (output_dir / f"{name}.console.log").write_text(result.stdout, encoding="utf-8")
        total_warnings += report_console(name, output_dir, result.stdout, result.returncode)
        if not target.is_file() or target.stat().st_size == 0:
            raise SystemExit(f"falha ao capturar {name}: PNG ausente ou vazio (código {result.returncode})")
        captured.append((name, target))
    print(f"[console] {len(captured)} captura(s) sem linhas de erro · total de avisos: {total_warnings}", flush=True)
    return captured


def check_hud_demo(output_dir):
    hud_capture = output_dir / "hud-demo.png"
    if not hud_capture.is_file():
        raise SystemExit("captura hud-demo.png ausente para compare-race-hud.py")
    command = [
        sys.executable, str(REPO_ROOT / "game" / "scripts" / "compare-race-hud.py"), str(hud_capture),
        "--out-dir", str(output_dir / "hud-comparacao"),
    ]
    print("[compare-race-hud] hud-demo.png", flush=True)
    result = subprocess.run(command, capture_output=True, text=True)
    (output_dir / "compare-race-hud.log").write_text(result.stdout + result.stderr, encoding="utf-8")
    if result.returncode != 0:
        sys.stderr.write(result.stdout + result.stderr)
        raise SystemExit(f"compare-race-hud.py reprovou o hud-demo (código {result.returncode})")
    print("  compare-race-hud.py: saída 0")


def build_contact_sheet(output_dir, captured):
    columns = 4
    tile_width, tile_height = 320, 180
    label_height = 22
    rows = (len(captured) + columns - 1) // columns
    sheet = Image.new("RGB", (columns * tile_width, rows * (tile_height + label_height)), (20, 22, 26))
    draw = ImageDraw.Draw(sheet)
    for index, (name, path) in enumerate(captured):
        row, column = divmod(index, columns)
        x, y = column * tile_width, row * (tile_height + label_height)
        with Image.open(path) as image:
            thumbnail = image.convert("RGB")
            thumbnail.thumbnail((tile_width, tile_height), Image.LANCZOS)
            sheet.paste(thumbnail, (x + (tile_width - thumbnail.width) // 2, y + label_height))
        draw.text((x + 4, y + 4), name[:44], fill=(230, 230, 230))
    contact_path = output_dir / "contato.jpg"
    for quality in (85, 75, 65, 55, 45, 35, 25, 15):
        sheet.save(contact_path, "JPEG", quality=quality, optimize=True)
        if contact_path.stat().st_size <= CONTACT_MAX_BYTES:
            break
    size = contact_path.stat().st_size
    if size > CONTACT_MAX_BYTES:
        raise SystemExit(f"folha de contato acima de 400 KB ({size} bytes)")
    print(f"[folha de contato] {contact_path} ({size} bytes)")
    return contact_path


def compare_pair(capture_path, base_path):
    with Image.open(capture_path) as capture_image, Image.open(base_path) as base_image:
        capture_rgb = np.asarray(capture_image.convert("RGB"), dtype=np.int16)
        base_rgb = np.asarray(base_image.convert("RGB"), dtype=np.int16)
    if capture_rgb.shape != base_rgb.shape:
        return None, None
    difference = np.abs(capture_rgb - base_rgb)
    mean_diff = float(difference.mean())
    changed_fraction = float((difference.max(axis=2) > PIXEL_DELTA_THRESHOLD).mean())
    return mean_diff, changed_fraction


def compare_against_base(captured, base_dir):
    failed = False
    for name, capture_path in captured:
        base_path = base_dir / f"{name}.jpg"
        if not base_path.is_file():
            print(f"[compare] FALHA {name}: base ausente em {base_path}", file=sys.stderr)
            failed = True
            continue
        mean_diff, changed_fraction = compare_pair(capture_path, base_path)
        if mean_diff is None:
            print(f"[compare] FALHA {name}: resolução diferente da base", file=sys.stderr)
            failed = True
            continue
        limits_exceeded = mean_diff > MAX_MEAN_DIFF or changed_fraction > MAX_CHANGED_PIXEL_FRACTION
        status = "FALHA" if limits_exceeded else "ok"
        print(
            f"[compare] {status} {name}: média={mean_diff:.3f} (limite {MAX_MEAN_DIFF}) "
            f"pixels>40={changed_fraction * 100:.3f}% (limite {MAX_CHANGED_PIXEL_FRACTION * 100:.1f}%)"
        )
        failed = failed or limits_exceeded
    if failed:
        raise SystemExit(1)
    print(f"[compare] {len(captured)} capturas dentro dos limites")


def update_base(captured, base_dir):
    base_dir.mkdir(parents=True, exist_ok=True)
    for name, capture_path in captured:
        with Image.open(capture_path) as image:
            image.convert("RGB").save(base_dir / f"{name}.jpg", "JPEG", quality=90, optimize=True)
    print(f"[base] {len(captured)} JPEGs gravados em {base_dir}")


def main(argv=None):
    parser = argparse.ArgumentParser(description="Matriz de capturas sentinela do jogo C++.")
    parser.add_argument("--matrix", default=MATRIX_NAME)
    parser.add_argument("--compare", action="store_true")
    parser.add_argument("--update-base", action="store_true")
    parser.add_argument("--captures-dir", type=Path, default=None, help="pula a captura e usa PNGs já existentes")
    parser.add_argument("--base-dir", type=Path, default=None)
    parser.add_argument("--game-binary", type=Path, default=None, help="binário do jogo (padrão: build-release ou VEHICLECRAFT_GAME_BINARY)")
    args = parser.parse_args(argv)
    game_binary = args.game_binary or Path(os.environ.get("VEHICLECRAFT_GAME_BINARY", DEFAULT_GAME_BINARY))
    if args.matrix != MATRIX_NAME:
        raise SystemExit(f"matriz desconhecida: {args.matrix} (disponível: {MATRIX_NAME})")
    base_dir = args.base_dir or (BASE_ROOT / args.matrix)

    if args.captures_dir is not None:
        output_dir = args.captures_dir.resolve()
        captured = [
            (capture_name(spec), output_dir / f"{capture_name(spec)}.png")
            for spec in capture_specs()
        ]
        missing = [name for name, path in captured if not path.is_file()]
        if missing:
            raise SystemExit(f"capturas ausentes em {output_dir}: {', '.join(missing)}")
    else:
        timestamp = datetime.datetime.now().strftime("%Y%m%d-%H%M%S")
        output_dir = CAPTURES_ROOT / args.matrix / timestamp
        output_dir.mkdir(parents=True, exist_ok=True)
        captured = run_captures(output_dir, game_binary)
        check_hud_demo(output_dir)
        build_contact_sheet(output_dir, captured)
        print(f"[saída] {output_dir}")

    if args.update_base:
        update_base(captured, base_dir)
    if args.compare:
        compare_against_base(captured, base_dir)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
