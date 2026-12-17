#!/usr/bin/env python3
"""Confere escape hatches registrados e construções proibidas em source/ e tests/.

Uso:
    python3 scripts/check-source-policy.py [--root .] [--registry ../.prumo/escape-hatches.json]
    python3 scripts/check-source-policy.py --self-test

Falha (código 1) quando:
- há anotação PRUMO:ESCAPE_HATCH[<id>] sem registro em .prumo/escape-hatches.json;
- há registro sem anotação correspondente (mesmo id e arquivo) ou linha fora de ±10;
- há reinterpret_cast fora de uma linha coberta por anotação registrada;
- há goto, new/delete crus ou #define nos nossos arquivos.
"""

import argparse
import json
import re
import sys
import tempfile
from pathlib import Path

ANNOTATION_RE = re.compile(r"PRUMO:ESCAPE_HATCH\[([A-Za-z0-9_-]+)\]")
LINE_TOLERANCE = 10
REQUIRED_REGISTRY_KEYS = ("id", "arquivo", "linha_aproximada", "construcao", "motivo", "dono")
SOURCE_SUFFIXES = {".cpp", ".hpp"}


COMMENT_OR_STRING_RE = re.compile(
    r"//[^\n]*|/\*.*?\*/|\"(?:\\.|[^\"\\\n])*\"|'(?:\\.|[^'\\\n])*'",
    re.DOTALL,
)


def blank_comment_or_string(match):
    return "".join("\n" if char == "\n" else " " for char in match.group(0))


def strip_comments_and_strings(text):
    """Troca comentários e literais por espaços preservando as quebras de linha."""
    return COMMENT_OR_STRING_RE.sub(blank_comment_or_string, text)


def collect_source_files(root):
    files = []
    for directory_name in ("source", "tests"):
        directory = root / directory_name
        if directory.is_dir():
            files.extend(
                path for path in sorted(directory.rglob("*")) if path.is_file() and path.suffix in SOURCE_SUFFIXES
            )
    return files


def repo_relative(path, root):
    try:
        return path.resolve().relative_to(root.resolve().parent).as_posix()
    except ValueError:
        return path.resolve().as_posix()


def load_registry(registry_path):
    errors = []
    try:
        document = json.loads(registry_path.read_text(encoding="utf-8"))
    except (OSError, json.JSONDecodeError) as error:
        return None, [f"registro inválido em {registry_path}: {error}"]
    entries = document.get("escape_hatches") if isinstance(document, dict) else None
    if not isinstance(entries, list):
        return None, [f"registro inválido em {registry_path}: falta a lista escape_hatches"]
    normalized = []
    for position, entry in enumerate(entries):
        if not isinstance(entry, dict) or any(not entry.get(key) for key in REQUIRED_REGISTRY_KEYS):
            errors.append(f"registro #{position + 1} incompleto: exige {', '.join(REQUIRED_REGISTRY_KEYS)}")
            continue
        if not isinstance(entry["linha_aproximada"], int):
            errors.append(f"registro #{position + 1} inválido: linha_aproximada precisa ser inteira")
            continue
        normalized.append(entry)
    return normalized, errors


def check_reinterpret_cast(relative, line_number, lines, registry_entries, errors):
    previous_line = lines[line_number - 2] if line_number >= 2 else ""
    current_line = lines[line_number - 1]
    covered = ANNOTATION_RE.search(current_line) or ANNOTATION_RE.search(previous_line)
    registered = False
    if covered:
        hatch_id = covered.group(1)
        registered = any(entry["id"] == hatch_id and entry["arquivo"] == relative for entry in registry_entries)
    if not covered or not registered:
        errors.append(f"{relative}:{line_number}: reinterpret_cast fora de linha anotada e registrada")


def scan_file(path, root, registry_entries, errors):
    relative = repo_relative(path, root)
    lines = path.read_text(encoding="utf-8", errors="replace").splitlines()
    stripped_lines = strip_comments_and_strings("\n".join(lines)).splitlines()
    while len(stripped_lines) < len(lines):
        stripped_lines.append("")
    annotations = []
    for line_number, line in enumerate(lines, start=1):
        if ANNOTATION_RE.search(line):
            annotations.append((relative, line_number, line))
        code_line = stripped_lines[line_number - 1]
        if re.search(r"^\s*#\s*define\b", code_line):
            errors.append(f"{relative}:{line_number}: #define proibido (use inline constexpr)")
        if re.search(r"\bgoto\b", code_line):
            errors.append(f"{relative}:{line_number}: goto proibido")
        if re.search(r"\bnew\b", code_line):
            errors.append(f"{relative}:{line_number}: new cru proibido (use std::make_unique/std::vector)")
        if re.search(r"\bdelete\b", code_line) and not re.search(r"=\s*delete\b", code_line):
            errors.append(f"{relative}:{line_number}: delete cru proibido (use RAII)")
        if "reinterpret_cast" in code_line:
            check_reinterpret_cast(relative, line_number, lines, registry_entries, errors)
    return annotations


def match_registry(annotations, registry_entries, errors):
    matched_entries = set()
    for relative, line_number, line in annotations:
        hatch_id = ANNOTATION_RE.search(line).group(1)
        matches = [
            (abs(int(entry["linha_aproximada"]) - line_number), position, entry)
            for position, entry in enumerate(registry_entries)
            if position not in matched_entries and entry["id"] == hatch_id and entry["arquivo"] == relative
        ]
        if not matches:
            errors.append(f"{relative}:{line_number}: anotação órfã {hatch_id} sem registro")
            continue
        distance, position, entry = min(matches, key=lambda item: (item[0], item[1]))
        if distance > LINE_TOLERANCE:
            errors.append(
                f"{relative}:{line_number}: anotação {hatch_id} fora da linha aproximada {entry['linha_aproximada']} (±{LINE_TOLERANCE})"
            )
            continue
        matched_entries.add(position)
    for position, entry in enumerate(registry_entries):
        if position not in matched_entries:
            errors.append(
                f"{entry['arquivo']}: registro órfão {entry['id']} (linha {entry['linha_aproximada']}) sem anotação no código"
            )


def check_policy(root, registry_path):
    errors, warnings = [], []
    registry_entries, registry_errors = load_registry(registry_path)
    errors.extend(registry_errors)
    registry_entries = registry_entries or []
    annotations = []
    for path in collect_source_files(root):
        annotations.extend(scan_file(path, root, registry_entries, errors))
    match_registry(annotations, registry_entries, errors)
    return errors, warnings, len(annotations)


def policy_self_test_cases():
    # Sem cast: um caso de anotação órfã que também tivesse reinterpret_cast falharia por dois motivos (D-L12).
    orphan_code = "// PRUMO:ESCAPE_HATCH[test-hatch] anotação de teste sem registro\nvoid plain() {}\n"
    base_code = """// PRUMO:ESCAPE_HATCH[test-hatch] cast opaco de teste
void* raw(const int value) { return reinterpret_cast<void*>(static_cast<std::uintptr_t>(value)); }
"""
    valid_registry = {
        "versao": 1,
        "escape_hatches": [
            {
                "id": "test-hatch",
                "arquivo": "game/source/a.cpp",
                "linha_aproximada": 2,
                "construcao": "reinterpret_cast<void*>",
                "motivo": "teste",
                "dono": "teste",
            }
        ],
    }
    empty_registry = {"versao": 1, "escape_hatches": []}
    return [
        ("válido", base_code, valid_registry, []),
        ("anotação órfã isolada", orphan_code, empty_registry, ["anotação órfã test-hatch"]),
        ("registro órfão", "void plain() {}\n", valid_registry, ["registro órfão test-hatch"]),
        (
            "reinterpret_cast sem anotação",
            "void* raw(const int value) {\n  return reinterpret_cast<void*>(static_cast<std::uintptr_t>(value));\n}\n",
            empty_registry,
            ["reinterpret_cast fora de linha anotada"],
        ),
        ("goto", "void a() { goto fim; fim: return; }\n", empty_registry, ["goto proibido"]),
        ("new cru", "void a() { int* p = new int(1); }\n", empty_registry, ["new cru proibido"]),
        ("delete cru", "void a(int* p) { delete p; }\n", empty_registry, ["delete cru proibido"]),
        ("#define de constante", "#define BUFFER_SIZE 1024\n", empty_registry, ["#define proibido"]),
    ]


def run_self_test():
    cases = policy_self_test_cases()
    failures = 0
    with tempfile.TemporaryDirectory(prefix="vehiclecraft-policy-") as temporary:
        root = Path(temporary) / "game"
        (root / "source").mkdir(parents=True)
        registry_path = Path(temporary) / ".prumo" / "escape-hatches.json"
        registry_path.parent.mkdir(parents=True)
        for name, code, registry, expected_fragments in cases:
            (root / "source" / "a.cpp").write_text(code, encoding="utf-8")
            registry_path.write_text(json.dumps(registry), encoding="utf-8")
            errors, _, _ = check_policy(root, registry_path)
            joined = "\n".join(errors)
            # Cada caso declara a lista exata de erros esperados, para provar que isola o defeito plantado.
            passed = len(errors) == len(expected_fragments) and all(fragment in joined for fragment in expected_fragments)
            print(f"  [{'OK   ' if passed else 'FALHA'}] caso plantado: {name}")
            if not passed:
                failures += 1
                print(
                    f"    esperado {len(expected_fragments)} erro(s) {expected_fragments}; obtido {len(errors)}: {errors}",
                    file=sys.stderr,
                )
    if failures:
        print(f"política de código: {failures} caso(s) plantado(s) não detectado(s)", file=sys.stderr)
        return 1
    print(f"política de código: autoteste dos casos plantados passou ({len(cases)} casos)")
    return 0


def main(argv=None):
    parser = argparse.ArgumentParser(description="Confere escape hatches e construções proibidas no jogo C++.")
    parser.add_argument("--root", type=Path, default=Path("."), help="diretório game/ a examinar")
    parser.add_argument("--registry", type=Path, default=Path("../.prumo/escape-hatches.json"))
    parser.add_argument("--self-test", action="store_true", help="roda os casos plantados em arquivo temporário")
    args = parser.parse_args(argv)
    if args.self_test:
        return run_self_test()
    errors, warnings, annotation_count = check_policy(args.root, args.registry)
    for warning in warnings:
        print(f"aviso: {warning}", file=sys.stderr)
    if errors:
        for error in errors:
            print(error, file=sys.stderr)
        print(f"política de código: {len(errors)} violação(ões) encontrada(s)", file=sys.stderr)
        return 1
    print(f"política de código limpa: {annotation_count} escape hatch(es) registrado(s), sem construções proibidas")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
