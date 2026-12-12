// ADR-16: a convenção PBR em teste. Metal é binário por pixel; rugosidade cai nas faixas do dossiê;
// todo metal puro é claro (F0 de metal real); a pintura é a única exceção declarada (flocos parciais).
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { MATERIAL_PRESETS, PAINT_FINISHES, type MaterialPresetId } from '../src/model/assets/contract';
import { bakeMaterialMaps, parseHexColor, type TextureBakeInput } from '../src/core/materials/texture-recipes';
import { generateValid, PRESETS, presetRecipe } from './helpers';

/** Luminância linear (Rec. 709) de uma cor sRGB "#rrggbb". */
function linearLuminance(hex: string): number {
  const [r, g, b] = parseHexColor(hex);
  const lin = (c: number): number => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4);
  return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
}

/** Metal real reflete ≥ ~45% (alumínio, aço, cromo): abaixo disso o "metal" lê como plástico escuro. */
const METAL_LUMINANCE_FLOOR = 0.456;

const preset = (id: MaterialPresetId) => {
  const found = MATERIAL_PRESETS.find((p) => p.id === id);
  assert.ok(found, `preset ${id} existe`);
  return found;
};

function inBand(value: number, min: number, max: number, label: string): void {
  assert.ok(value >= min && value <= max, `${label}: ${value} fora de [${min}, ${max}]`);
}

describe('ADR-16: presets de material', () => {
  it('fora da pintura, metalness é 0 ou 1 e a rugosidade fica em [0, 1]', () => {
    for (const p of MATERIAL_PRESETS) {
      inBand(p.roughness, 0, 1, `${p.id}.roughness`);
      if (p.id.startsWith('paint-')) continue;
      assert.ok(p.metalness === 0 || p.metalness === 1, `${p.id}.metalness = ${p.metalness} não é binário`);
    }
  });

  it('cada preset cai na faixa de rugosidade do dossiê', () => {
    inBand(preset('chrome').roughness, 0, 0.05, 'chrome');
    inBand(preset('aluminum-machined').roughness, 0.2, 0.4, 'alumínio usinado');
    inBand(preset('glass-tinted').roughness, 0, 0.05, 'vidro');
    inBand(preset('lamp-lens').roughness, 0, 0.05, 'lente');
    inBand(preset('rubber-tire').roughness, 0.8, 0.95, 'pneu');
    inBand(preset('seat-leather').roughness, 0.6, 0.68, 'couro');
    inBand(preset('plastic-trim').roughness, 0.7, 0.9, 'plástico preto');
    inBand(preset('interior-plastic').roughness, 0.7, 0.9, 'plástico interno');
    inBand(preset('seat-fabric').roughness, 0.6, 0.9, 'tecido');
  });

  it('todo preset de metal puro tem cor-base acima do piso de luminância', () => {
    for (const p of MATERIAL_PRESETS) {
      if (p.metalness !== 1 || p.id.startsWith('paint-')) continue;
      const lum = linearLuminance(p.defaultColor);
      assert.ok(lum >= METAL_LUMINANCE_FLOOR, `${p.id}: luminância ${lum.toFixed(3)} < ${METAL_LUMINANCE_FLOOR}`);
    }
  });
});

describe('ADR-16: acabamentos de pintura', () => {
  const finish = (id: (typeof PAINT_FINISHES)[number]['id']) => {
    const found = PAINT_FINISHES.find((f) => f.id === id);
    assert.ok(found, `acabamento ${id} existe`);
    return found;
  };

  it('brilho, metálico e perolado são vernizes de rugosidade baixa', () => {
    const gloss = finish('gloss');
    inBand(gloss.roughness, 0, 0.08, 'gloss.roughness');
    inBand(gloss.clearcoat, 0.95, 1, 'gloss.clearcoat');
    inBand(gloss.clearcoatRoughness, 0.03, 0.08, 'gloss.clearcoatRoughness');
    inBand(finish('metallic').roughness, 0.05, 0.15, 'metallic.roughness');
    inBand(finish('pearl').roughness, 0.05, 0.1, 'pearl.roughness');
  });

  it('acetinado tem verniz parcial; fosco não tem verniz', () => {
    const satin = finish('satin');
    inBand(satin.roughness, 0.25, 0.4, 'satin.roughness');
    inBand(satin.clearcoat, 0.3, 0.6, 'satin.clearcoat');
    inBand(satin.clearcoatRoughness, 0.15, 0.3, 'satin.clearcoatRoughness');
    const matte = finish('matte');
    inBand(matte.roughness, 0.5, 0.8, 'matte.roughness');
    assert.equal(matte.clearcoat, 0, 'fosco sem verniz');
  });

  it('cromado é metal puro e espelhado', () => {
    const chrome = finish('chrome');
    assert.equal(chrome.metalness, 1);
    inBand(chrome.roughness, 0, 0.05, 'chrome.roughness');
  });
});

describe('ADR-16: materiais gerados pelos presets de veículo', () => {
  for (const vehicle of PRESETS) {
    it(`${vehicle.id}: peças sem pintura têm metal binário e metal claro`, () => {
      const result = generateValid(presetRecipe(vehicle, 0));
      for (const part of result.parts) {
        const m = part.material;
        if (m.paint !== null || m.preset.startsWith('paint-')) continue;
        assert.ok(m.metalness === 0 || m.metalness === 1, `${part.partId} (${m.preset}): metalness ${m.metalness}`);
        if (m.metalness === 1) {
          const lum = linearLuminance(m.baseColor);
          assert.ok(lum >= METAL_LUMINANCE_FLOOR, `${part.partId} (${m.preset}, ${m.baseColor}): luminância ${lum.toFixed(3)}`);
        }
      }
    });
  }
});

describe('ADR-16: mapas assados', () => {
  const clean: Omit<TextureBakeInput, 'recipe' | 'variant' | 'baseColor' | 'roughness' | 'metalness' | 'paint'> = {
    wear: 0, dirt: 0, rust: 0, seed: 77, resolution: 64, quantizeRgb555: false, saturation: 1, zone: 'detail',
  };
  /** Canal B do mapa metallicRoughness = metalness × 255. */
  const metalBytes = (input: TextureBakeInput): number[] => {
    const mr = bakeMaterialMaps(input).metallicRoughness.data;
    const out: number[] = [];
    for (let i = 2; i < mr.length; i += 4) out.push(mr[i] ?? 0);
    return out;
  };
  const median = (values: number[]): number => [...values].sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? 0;

  for (const variant of ['cast-iron', 'heat-tint'] as const) {
    it(`turned-metal ${variant} assa como metal (sem a faixa proibida de meio-metal)`, () => {
      const bytes = metalBytes({
        ...clean, recipe: 'turned-metal', variant, baseColor: '#3a3c40', roughness: 0.45, metalness: 0, paint: null,
      });
      const forbidden = bytes.filter((b) => b > 26 && b < 190);
      assert.equal(forbidden.length, 0, `${forbidden.length} pixels com metalness entre 0,1 e 0,75`);
      assert.ok(median(bytes) >= 250, `mediana ${median(bytes)} < 250: o disco/escape não lê como metal`);
    });
  }

  it('fibra de carbono é dielétrica (metalness 0 em todo pixel)', () => {
    const bytes = metalBytes({
      ...clean, recipe: 'paint', variant: 'metallic', baseColor: '#202224', roughness: 0.12, metalness: 0.62, zone: 'lower',
      paint: { finish: 'metallic', wrap: 'carbon', secondaryColor: '#111111', clearcoatRoughness: 0.05, iridescence: 0, flake: 0, zone: 'lower' },
    });
    assert.ok(bytes.every((b) => b === 0), `máximo ${Math.max(...bytes)}`);
  });

  it('a fibra de carbono limpa não ganha sujeira no sulco da trama (Fase 4.4)', () => {
    // A trama vai no máximo a 0,30 de rugosidade; sem desgaste nem sujeira a cavidade não pode fosquear o sulco.
    const mr = bakeMaterialMaps({
      ...clean, resolution: 128, recipe: 'paint', variant: 'metallic', baseColor: '#202224', roughness: 0.12, metalness: 0.62, zone: 'lower',
      paint: { finish: 'metallic', wrap: 'carbon', secondaryColor: '#111111', clearcoatRoughness: 0.05, iridescence: 0, flake: 0, zone: 'lower' },
    }).metallicRoughness.data;
    let rough = 0;
    for (let i = 1; i < mr.length; i += 4) if ((mr[i] ?? 0) > Math.ceil(0.3 * 255) + 1) rough += 1;
    assert.equal(rough, 0, `${rough} pixels da fibra limpa com rugosidade acima de 0,30`);
  });

  it('ferrugem completa é óxido dielétrico: B (metal) ≈ 0 e G (rugosidade) ≈ 0,92 (Fase 4.2)', () => {
    // Pintura sobre substrato de aço (metalness > 0,5): o pixel sem ferrugem tem B ≈ 158, então B ≤ 3 só pode ser ferrugem.
    const mr = bakeMaterialMaps({
      ...clean, rust: 1, recipe: 'paint', variant: 'solid', baseColor: '#5d6b78', roughness: 0.06, metalness: 0.62, paint: null, zone: 'lower',
    }).metallicRoughness.data;
    const rustedRoughness: number[] = [];
    for (let i = 0; i < mr.length; i += 4) if ((mr[i + 2] ?? 255) <= 3) rustedRoughness.push(mr[i + 1] ?? 0);
    assert.ok(rustedRoughness.length >= mr.length / 8, `só ${rustedRoughness.length} pixels enferrujados com rust 1`);
    const off = rustedRoughness.filter((g) => Math.abs(g - 0.92 * 255) > 0.02 * 255);
    assert.equal(off.length, 0, `${off.length} pixels enferrujados com rugosidade fora de 0,92 ± 0,02 (ex.: ${off[0]})`);
  });

  it('a exceção da pintura metálica: flocos variam, mas nunca passam de 0,95', () => {
    const bytes = metalBytes({
      ...clean, recipe: 'paint', variant: 'metallic', baseColor: '#5d6b78', roughness: 0.12, metalness: 0.62, zone: 'lower',
      paint: { finish: 'metallic', wrap: 'none', secondaryColor: '#111111', clearcoatRoughness: 0.05, iridescence: 0, flake: 1, zone: 'lower' },
    });
    const max = Math.max(...bytes);
    assert.ok(new Set(bytes).size > 1, 'os flocos variam por pixel');
    assert.ok(max <= Math.round(0.95 * 255), `máximo ${max} > ${Math.round(0.95 * 255)}`);
  });

  it('sujeira e verniz quebrado assentam nas cavidades: rugosidade passa do teto do risco (Fase 4.4)', () => {
    // O risco sozinho leva a rugosidade no máximo a 0,55; só a passada de cavidade (Laplaciano da altura) chega a 0,6.
    const mr = bakeMaterialMaps({
      ...clean, wear: 1, resolution: 256, recipe: 'paint', variant: 'solid', baseColor: '#5d6b78', roughness: 0.06, metalness: 0, paint: null, zone: 'lower',
    }).metallicRoughness.data;
    let above = 0;
    for (let i = 1; i < mr.length; i += 4) if ((mr[i] ?? 0) > 0.57 * 255) above += 1;
    assert.ok(above >= 100, `só ${above} pixels com rugosidade acima de 0,57: a cavidade não acumulou sujeira`);
  });

  it('a ferrugem também nasce na borda de cima do painel, não só na soleira (Fase 4.4)', () => {
    const mr = bakeMaterialMaps({
      ...clean, rust: 0.5, resolution: 256, recipe: 'paint', variant: 'solid', baseColor: '#5d6b78', roughness: 0.06, metalness: 0.62, paint: null, zone: 'lower',
    });
    const size = mr.metallicRoughness.width;
    let top = 0;
    for (let y = Math.ceil(0.92 * size); y < size; y += 1) {
      for (let x = 0; x < size; x += 1) if ((mr.metallicRoughness.data[(y * size + x) * 4 + 2] ?? 255) <= 3) top += 1;
    }
    assert.ok(top >= 100, `só ${top} pixels enferrujados nas linhas de cima (V ≥ 0,92)`);
  });
});

describe('Fase 4.1: pneu', () => {
  it('borracha é cinza-escuro, não preto puro', () => {
    // Dossiê: "base cinza-escuro, não preto puro", sem número. A faixa [0,02; 0,05] de luminância linear é escolha do projeto.
    const lum = linearLuminance(preset('rubber-tire').defaultColor);
    inBand(Number(lum.toFixed(4)), 0.02, 0.05, 'luminância do pneu');
  });
});
