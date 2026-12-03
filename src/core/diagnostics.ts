import {
  GEOMETRY_EPSILON,
  type AssetPart,
  type Diagnostic,
} from '../model/assets/contract';

function formatPartDisplayName(part: AssetPart): string {
  return part.label.trim().length > 0 ? `${part.label} (${part.partId})` : part.partId;
}

export function inspectPartsGeometry(parts: readonly AssetPart[]): readonly Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  const seenIds = new Set<string>();

  for (const part of parts) {
    const partName = formatPartDisplayName(part);

    if (seenIds.has(part.partId)) {
      diagnostics.push({
        code: 'GEOM_DUPLICATE_PART_ID',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `A peça "${partName}" foi gerada em duplicidade na cena 3D.`,
        hint: 'Tente desfazer o último ajuste ou alternar o preset para recriar a estrutura limpa.',
      });
    }
    seenIds.add(part.partId);

    const { positions, normals, uvs, indices } = part.mesh;
    const vertexCount = positions.length / 3;

    if (vertexCount === 0 || indices.length === 0) {
      diagnostics.push({
        code: 'GEOM_EMPTY_MESH',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `A peça "${partName}" ficou sem volume visível com a combinação atual de medidas.`,
        hint: 'Aumente a espessura, altura ou dimensões principais para que a peça possa ser modelada.',
      });
      continue;
    }

    if (normals.length !== positions.length) {
      diagnostics.push({
        code: 'GEOM_NORMAL_LENGTH_MISMATCH',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `Os dados de iluminação (normais) da peça "${partName}" ficaram inconsistentes com os vértices.`,
        hint: 'Ajuste levemente o último parâmetro modificado ou restaure o campo para o valor padrão.',
      });
    }

    if (uvs.length !== vertexCount * 2) {
      diagnostics.push({
        code: 'GEOM_UV_LENGTH_MISMATCH',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `O mapeamento de textura (UV) da peça "${partName}" não corresponde à quantidade de vértices gerados.`,
        hint: 'Tente ajustar o último parâmetro alterado para gerar uma superfície válida.',
      });
    }

    let nonFiniteFound = false;
    for (let i = 0; i < positions.length; i += 1) {
      if (!Number.isFinite(positions[i])) {
        nonFiniteFound = true;
        break;
      }
    }
    if (!nonFiniteFound) {
      for (let i = 0; i < normals.length; i += 1) {
        if (!Number.isFinite(normals[i])) {
          nonFiniteFound = true;
          break;
        }
      }
    }
    if (!nonFiniteFound) {
      for (let i = 0; i < uvs.length; i += 1) {
        if (!Number.isFinite(uvs[i])) {
          nonFiniteFound = true;
          break;
        }
      }
    }

    if (nonFiniteFound) {
      diagnostics.push({
        code: 'GEOM_NON_FINITE_ATTRIBUTE',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `O cálculo da peça "${partName}" gerou uma medida inválida (divisão extrema ou valor fora de escala).`,
        hint: 'Revise o último campo editado e use um valor menos extremo dentro da faixa permitida.',
      });
    }

    if (indices.length % 3 !== 0) {
      diagnostics.push({
        code: 'GEOM_INDICES_NOT_TRIANGLES',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `A malha da peça "${partName}" ficou incompleta (triângulos mal formados).`,
        hint: 'Altere o último ajuste realizado ou restaure o parâmetro para o valor padrão.',
      });
      continue;
    }

    let outOfRange = false;
    let degenerateCount = 0;
    let invertedNormalCount = 0;

    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] ?? -1;
      const b = indices[i + 1] ?? -1;
      const c = indices[i + 2] ?? -1;
      if (a < 0 || b < 0 || c < 0 || a >= vertexCount || b >= vertexCount || c >= vertexCount) {
        outOfRange = true;
        break;
      }
      const ax = positions[a * 3] ?? 0;
      const ay = positions[a * 3 + 1] ?? 0;
      const az = positions[a * 3 + 2] ?? 0;
      const bx = positions[b * 3] ?? 0;
      const by = positions[b * 3 + 1] ?? 0;
      const bz = positions[b * 3 + 2] ?? 0;
      const cx = positions[c * 3] ?? 0;
      const cy = positions[c * 3 + 1] ?? 0;
      const cz = positions[c * 3 + 2] ?? 0;

      const abx = bx - ax;
      const aby = by - ay;
      const abz = bz - az;
      const acx = cx - ax;
      const acy = cy - ay;
      const acz = cz - az;
      const fx = aby * acz - abz * acy;
      const fy = abz * acx - abx * acz;
      const fz = abx * acy - aby * acx;
      const areaTwice = Math.hypot(fx, fy, fz);

      if (areaTwice <= 1e-10) {
        degenerateCount += 1;
        continue;
      }

      const avgNx = ((normals[a * 3] ?? 0) + (normals[b * 3] ?? 0) + (normals[c * 3] ?? 0)) / 3;
      const avgNy = ((normals[a * 3 + 1] ?? 0) + (normals[b * 3 + 1] ?? 0) + (normals[c * 3 + 1] ?? 0)) / 3;
      const avgNz = ((normals[a * 3 + 2] ?? 0) + (normals[b * 3 + 2] ?? 0) + (normals[c * 3 + 2] ?? 0)) / 3;
      const windingDot = fx * avgNx + fy * avgNy + fz * avgNz;
      if (windingDot < -GEOMETRY_EPSILON) {
        invertedNormalCount += 1;
      }
    }

    if (outOfRange) {
      diagnostics.push({
        code: 'GEOM_INDEX_OUT_OF_RANGE',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `A peça "${partName}" tentou conectar vértices inexistentes durante a construção da malha.`,
        hint: 'Tente desfazer o último ajuste ou escolher uma combinação diferente de estrutura.',
      });
    }

    if (degenerateCount > 0) {
      diagnostics.push({
        code: 'GEOM_DEGENERATE_TRIANGLES',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `A peça "${partName}" ficou esmagada em ${degenerateCount} triângulo(s) com área zerada nessa combinação de medidas.`,
        hint: 'Aumente a espessura, altura ou espaçamento entre os elementos envolvidos para evitar sobreposição.',
      });
    }

    if (invertedNormalCount > 0) {
      diagnostics.push({
        code: 'GEOM_WINDING_MISMATCH',
        severity: 'error',
        path: `parts.${part.partId}`,
        message: `A peça "${partName}" dobrou sobre si mesma (${invertedNormalCount} face(s) ficaram voltadas para dentro) com essa combinação de medidas ou ângulos.`,
        hint: 'Suavize o ângulo, altura ou proporção alterada por último para que a superfície 3D feche corretamente.',
      });
    }
  }

  return diagnostics;
}
