#!/usr/bin/env python3
"""Compara uma captura do HUD de corrida com a referência medida (docs/game/hud-corrida.md).

Uso:
    python3 game/scripts/compare-race-hud.py CAPTURA.png [--out-dir DIR]

Mede as caixas de tinta dos blocos (luminância > 70 nas regiões da especificação,
com tolerância de ±3 px por borda), as cores de cada elemento (ΔE CIE76 < 5) e
grava uma sobreposição, uma diferença e um relatório (texto e JSON) no diretório
de saída. Código de saída 0 quando tudo passa, 1 quando algo reprova.

Calibração: as caixas esperadas são as medidas da especificação, exceto a marcha
e as asas, cuja tinta acima do limiar 70 foi recalibrada nesta referência (o
brilho em volta do dígito e as pontas apagadas das asas não são tinta); os
valores entram na tabela abaixo com o comentário correspondente. As cores
esperadas são as amostradas na especificação; como a referência é JPEG (a
subamostragem de croma desloca o verde do texto pequeno), rodar este script
sobre a própria referência reprova as duas sondas de verde — a entrada prevista
é a captura PNG do jogo, cujos pixels centrais carregam a cor exata do RCSS.
"""

import argparse
import json
import math
import sys
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw

LUMINANCE_THRESHOLD = 70.0
DEFAULT_TOLERANCE_PIXELS = 3
DEFAULT_MAX_DELTA_E = 5.0
REFERENCE_WIDTH = 2000
REFERENCE_HEIGHT = 1125

# (nome, caixa esperada x0, x1, y0, y1, ROI de busca x0, x1, y0, y1)
INK_BLOCKS = [
    ("linha-posicao-volta", (75, 361, 72, 104), (45, 400, 50, 125)),
    ("classificacao-frente", (76, 447, 128, 149), (45, 500, 110, 165)),
    ("classificacao-jogador", (75, 136, 166, 182), (45, 200, 152, 198)),
    ("classificacao-tras-1", (74, 242, 202, 224), (45, 310, 188, 238)),
    ("classificacao-tras-2", (75, 283, 239, 261), (45, 350, 225, 278)),
    ("bandeira-setor", (861, 1138, 66, 89), (830, 1170, 48, 108)),
    ("minimapa", (1533, 1743, 71, 202), (1520, 1760, 55, 220)),
    ("tempo-de-volta", (1770, 1924, 72, 102), (1760, 1950, 55, 112)),
    ("delta", (1811, 1923, 121, 150), (1760, 1950, 112, 165)),
    # Marcha: dígito "5" medido acima do limiar 70 na ROI apertada (a especificação
    # arredonda a caixa do dígito para x 975-1025, y 982-1037, incluindo o brilho).
    ("marcha", (978, 1022, 982, 1033), (955, 1045, 965, 1043)),
    ("velocidade", (940, 1058, 1044, 1066), (900, 1100, 1038, 1080)),
    # Asas: tinta acima do limiar 70 com o centro (marcha e velocidade) mascarado;
    # a geometria apagada chega a x 808-1191, y 976-1040, abaixo do limiar nas pontas.
    ("asas", (830, 1171, 997, 1037), (790, 1210, 965, 1042)),
    ("combustivel-slip", (78, 321, 1037, 1057), (50, 360, 1020, 1080)),
]
MASKED_CENTER_FOR_WINGS = (955, 1045)  # x inicial e final mascarados na ROI das asas


def luminance(image_rgb):
    weights = np.array([0.2126, 0.7152, 0.0722])
    return image_rgb.astype(float) @ weights


def measure_ink_box(luminance_map, block_name, search_region):
    x_start, x_end, y_start, y_end = search_region
    region = luminance_map[y_start : y_end + 1, x_start : x_end + 1] > LUMINANCE_THRESHOLD
    if block_name == "asas":
        mask_start = MASKED_CENTER_FOR_WINGS[0] - x_start
        mask_end = MASKED_CENTER_FOR_WINGS[1] - x_start
        region[:, mask_start : mask_end + 1] = False
    rows, columns = np.where(region)
    if len(columns) == 0:
        return None
    return (int(columns.min() + x_start), int(columns.max() + x_start), int(rows.min() + y_start), int(rows.max() + y_start))


def srgb_to_lab(rgb):
    def linearize(channel):
        channel = channel / 255.0
        if channel > 0.04045:
            return ((channel + 0.055) / 1.055) ** 2.4
        return channel / 12.92

    red, green, blue = (linearize(float(channel)) for channel in rgb)
    x_value = (red * 0.4124 + green * 0.3576 + blue * 0.1805) / 0.95047
    y_value = red * 0.2126 + green * 0.7152 + blue * 0.0722
    z_value = (red * 0.0193 + green * 0.1192 + blue * 0.9505) / 1.08883

    def lab_f(value):
        if value > 0.008856:
            return value ** (1.0 / 3.0)
        return 7.787 * value + 16.0 / 116.0

    fx, fy, fz = lab_f(x_value), lab_f(y_value), lab_f(z_value)
    return np.array([116.0 * fy - 16.0, 500.0 * (fx - fy), 200.0 * (fy - fz)])


def delta_e(first_rgb, second_rgb):
    return float(np.linalg.norm(srgb_to_lab(first_rgb) - srgb_to_lab(second_rgb)))


def median_color_of(image_rgb, region, predicate):
    """Cor do núcleo da tinta: percentil 90 por canal dos pixels selecionados.

    As bordas serrilhadas escurecem a maioria dos pixels do texto; o percentil alto
    aproxima o pixel central que a especificação mediu, sem depender de um único pixel.
    """
    x_start, x_end, y_start, y_end = region
    pixels = image_rgb[y_start : y_end + 1, x_start : x_end + 1].reshape(-1, 3)
    selected = pixels[predicate(pixels.astype(float))].astype(float)
    if len(selected) == 0:
        return None
    core_color = np.percentile(selected, 90, axis=0)
    return tuple(int(round(float(value))) for value in core_color)


# (nome, cor esperada sRGB, região, predicado dos pixels da tinta, descrição)
COLOR_PROBES = [
    (
        "texto-principal",
        (255, 255, 255),
        (1765, 1930, 65, 108),
        lambda pixels: (pixels @ np.array([0.2126, 0.7152, 0.0722])) > 200,
        "tempo de volta em branco",
    ),
    (
        "texto-secundario",
        (198, 199, 203),
        (75, 365, 65, 110),
        lambda pixels: ((pixels @ np.array([0.2126, 0.7152, 0.0722])) > 150)
        & ((pixels @ np.array([0.2126, 0.7152, 0.0722])) < 235),
        "resto da linha de posição em cinza secundário",
    ),
    (
        "jogador-ciano",
        (100, 197, 218),
        (70, 145, 160, 190),
        lambda pixels: (pixels[:, 2] - pixels[:, 0] > 40) & (pixels[:, 1] > 120),
        "linha do jogador em ciano",
    ),
    (
        "bandeira-verde",
        (103, 165, 124),
        (855, 1020, 60, 95),
        lambda pixels: (pixels[:, 1] - pixels[:, 0] > 25) & (pixels[:, 1] - pixels[:, 2] > 8),
        "texto GREEN FLAG em verde",
    ),
    (
        "delta-verde",
        (101, 179, 122),
        (1800, 1930, 115, 158),
        lambda pixels: (pixels[:, 1] - pixels[:, 0] > 30) & (pixels[:, 1] > 100),
        "delta negativo em verde",
    ),
    (
        "marcha-nuclea",
        (198, 246, 250),
        (970, 1030, 975, 1040),
        lambda pixels: (pixels[:, 2] > 200) & (pixels[:, 1] > 200),
        "núcleo da marcha em ciano claro",
    ),
    (
        "velocidade",
        (207, 246, 248),
        (935, 1010, 1040, 1070),
        lambda pixels: (pixels[:, 1] > 180) & (pixels[:, 2] > 180),
        "número da velocidade em ciano claro",
    ),
    (
        "traco-minimapa",
        (163, 165, 170),
        (1525, 1750, 65, 210),
        lambda pixels: (np.abs(pixels[:, 0] - pixels[:, 1]) < 14)
        & (np.abs(pixels[:, 1] - pixels[:, 2]) < 14)
        & (pixels[:, 0] > 110)
        & (pixels[:, 0] < 215),
        "traçado do minimapa em cinza",
    ),
    (
        "ponto-jogador-minimapa",
        (59, 209, 229),
        (1525, 1750, 65, 210),
        lambda pixels: (pixels[:, 2] - pixels[:, 0] > 80) & (pixels[:, 1] > 150),
        "ponto do jogador no minimapa em ciano forte",
    ),
]


def to_text_box(box):
    if box is None:
        return "sem tinta"
    return f"x {box[0]}-{box[1]}, y {box[2]}-{box[3]}"


def main(argv=None):
    parser = argparse.ArgumentParser(description="Compara a captura do HUD de corrida com a referência medida.")
    parser.add_argument("capture", type=Path, help="imagem capturada do jogo (2000x1125)")
    parser.add_argument("--reference", type=Path, default=None, help="referência (padrão: docs/game/referencias/hud/race-hud-only.jpg)")
    parser.add_argument("--out-dir", type=Path, default=Path("race-hud-compare-out"), help="diretório do relatório e das imagens")
    parser.add_argument("--tolerance-px", type=int, default=DEFAULT_TOLERANCE_PIXELS, help="tolerância por borda das caixas de tinta")
    parser.add_argument("--max-delta-e", type=float, default=DEFAULT_MAX_DELTA_E, help="ΔE máximo aceito nas cores")
    args = parser.parse_args(argv)

    repo_root = Path(__file__).resolve().parents[2]
    reference_path = args.reference or (repo_root / "docs" / "game" / "referencias" / "hud" / "race-hud-only.jpg")
    if not reference_path.is_file():
        print(f"referência não encontrada: {reference_path}", file=sys.stderr)
        return 2
    if not args.capture.is_file():
        print(f"captura não encontrada: {args.capture}", file=sys.stderr)
        return 2

    reference_image = Image.open(reference_path).convert("RGB")
    capture_image = Image.open(args.capture).convert("RGB")
    capture_was_resized = capture_image.size != reference_image.size
    if capture_was_resized:
        capture_image = capture_image.resize(reference_image.size, Image.LANCZOS)

    reference_array = np.asarray(reference_image)
    capture_array = np.asarray(capture_image)
    capture_luminance = luminance(capture_array)

    box_results = []
    all_boxes_pass = True
    measured_boxes_by_name = {}
    for block_name, expected_box, search_region in INK_BLOCKS:
        measured_box = measure_ink_box(capture_luminance, block_name, search_region)
        measured_boxes_by_name[block_name] = measured_box
        if measured_box is None:
            edge_errors = None
            is_passing = False
        else:
            edge_errors = tuple(abs(measured - expected) for measured, expected in zip(measured_box, expected_box))
            is_passing = max(edge_errors) <= args.tolerance_px
        all_boxes_pass = all_boxes_pass and is_passing
        box_results.append(
            {
                "bloco": block_name,
                "esperado": list(expected_box),
                "medido": list(measured_box) if measured_box is not None else None,
                "erroPorBordaPx": list(edge_errors) if edge_errors is not None else None,
                "aprovado": is_passing,
            }
        )

    color_results = []
    all_colors_pass = True
    for probe_name, expected_rgb, region, predicate, description in COLOR_PROBES:
        measured_rgb = median_color_of(capture_array, region, predicate)
        if measured_rgb is None:
            color_delta_e = None
            is_passing = False
        else:
            color_delta_e = delta_e(measured_rgb, expected_rgb)
            is_passing = color_delta_e < args.max_delta_e
        all_colors_pass = all_colors_pass and is_passing
        color_results.append(
            {
                "elemento": probe_name,
                "descricao": description,
                "esperadoRgb": list(expected_rgb),
                "medidoRgb": list(measured_rgb) if measured_rgb is not None else None,
                "deltaE": round(color_delta_e, 3) if color_delta_e is not None else None,
                "aprovado": is_passing,
            }
        )

    is_approved = all_boxes_pass and all_colors_pass

    args.out_dir.mkdir(parents=True, exist_ok=True)
    overlay_image = Image.blend(capture_image, reference_image, 0.5).convert("RGB")
    overlay_draw = ImageDraw.Draw(overlay_image)
    for result in box_results:
        expected = result["esperado"]
        overlay_draw.rectangle([expected[0], expected[2], expected[1], expected[3]], outline=(0, 255, 0), width=2)
        if result["medido"] is not None:
            measured = result["medido"]
            overlay_draw.rectangle([measured[0], measured[2], measured[1], measured[3]], outline=(255, 0, 0), width=2)
    overlay_path = args.out_dir / "sobreposicao.png"
    overlay_image.save(overlay_path)

    difference_array = np.clip(np.abs(capture_array.astype(int) - reference_array.astype(int)) * 3, 0, 255).astype(np.uint8)
    difference_path = args.out_dir / "diferenca.png"
    Image.fromarray(difference_array).save(difference_path)

    report = {
        "aprovado": is_approved,
        "captura": str(args.capture),
        "referencia": str(reference_path),
        "capturaRedimensionadaParaReferencia": capture_was_resized,
        "limiarDeLuminancia": LUMINANCE_THRESHOLD,
        "toleranciaPx": args.tolerance_px,
        "deltaEMaximo": args.max_delta_e,
        "caixas": box_results,
        "cores": color_results,
        "sobreposicao": str(overlay_path),
        "diferenca": str(difference_path),
    }
    report_json_path = args.out_dir / "relatorio.json"
    report_json_path.write_text(json.dumps(report, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")

    lines = []
    lines.append(f"HUD de corrida — {'APROVADO' if is_approved else 'REPROVADO'}")
    if capture_was_resized:
        lines.append(f"aviso: a captura foi redimensionada para {reference_image.size[0]}x{reference_image.size[1]} antes de medir")
    lines.append("")
    lines.append("Caixas de tinta (tolerância de ±%d px por borda):" % args.tolerance_px)
    for result in box_results:
        status = "OK   " if result["aprovado"] else "FALHA"
        errors = result["erroPorBordaPx"]
        error_text = ", ".join(str(value) for value in errors) if errors is not None else "sem tinta"
        lines.append(
            f"  [{status}] {result['bloco']}: esperado {to_text_box(tuple(result['esperado']))};"
            f" medido {to_text_box(tuple(result['medido']) if result['medido'] else None)}; erros px {error_text}"
        )
    lines.append("")
    lines.append(f"Cores (ΔE < {args.max_delta_e}):")
    for result in color_results:
        status = "OK   " if result["aprovado"] else "FALHA"
        delta_text = f"{result['deltaE']:.3f}" if result["deltaE"] is not None else "sem pixels"
        lines.append(f"  [{status}] {result['elemento']} ({result['descricao']}): medido {result['medidoRgb']}, ΔE {delta_text}")
    lines.append("")
    lines.append(f"sobreposição: {overlay_path}")
    lines.append(f"diferença: {difference_path}")
    lines.append(f"relatório JSON: {report_json_path}")
    report_text = "\n".join(lines) + "\n"
    (args.out_dir / "relatorio.txt").write_text(report_text, encoding="utf-8")
    print(report_text, end="")

    return 0 if is_approved else 1


if __name__ == "__main__":
    raise SystemExit(main())
