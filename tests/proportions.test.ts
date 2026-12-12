// Proportion validator (IMPLEMENTATION_PLAN 2.1, dossier Apêndice C.3): presets sit inside their segment's real-car
// bands or carry a declared exception, and a clearly wrong car gets the didactic warning.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AssetRecipe } from '../src/model/assets/contract';
import { classifyProportionSegment } from '../src/model/families/ground/car';
import { PRESETS, car, generateValid, presetRecipe, recipeWith } from './helpers';

const PROPORTION_CODES = ['CAR_PROPORTION_WHEELBASE', 'CAR_PROPORTION_HEIGHT_TIRE'];

/** Presets allowed outside a band, and why (dossier Apêndice C: stylized cars or measured divergence). */
const DECLARED_EXCEPTIONS: Readonly<Record<string, readonly string[]>> = {
  // Medido pelo validador: altura = 2,26 pneus (coupé real: 1,9–2,1). Rodas do preset pequenas para o corpo; recalibrar
  // aro/perfil muda geometria e goldens, então fica como pendência da Fase 5 (ROADMAP) e não é escondido.
  'car.tuner-rx7': ['CAR_PROPORTION_HEIGHT_TIRE'],
  // Roadster de 1,38 m com capota aberta: a silhueta cai na faixa de coupé, mas o pneu do preset é pequeno demais para ela.
  'car.conversivel-roadster': ['CAR_PROPORTION_HEIGHT_TIRE'],
  // Cupê 2 portas de 1,38 m com pneu de perfil alto de época: mesmo desvio do tuner, mesma pendência de recalibração.
  'car.cupe-classico': ['CAR_PROPORTION_HEIGHT_TIRE'],
  // Preset retrô estilizado (PS1): 2,67 pneus de altura contra 2,5–2,6 do citycar; o excesso é intencional, não erro de medida.
  'car.retro-ps1': ['CAR_PROPORTION_HEIGHT_TIRE'],
};

const proportionCodes = (recipe: AssetRecipe): string[] =>
  car.validateRecipe(recipe).diagnostics.filter((d) => PROPORTION_CODES.includes(d.code)).map((d) => d.code);

const presetById = (id: string) => {
  const preset = PRESETS.find((candidate) => candidate.id === id);
  if (!preset) throw new Error(`${id} missing`);
  return preset;
};

/** A 4,2 m hatch with a 2,31 m wheelbase: 55 %, a sports-car ratio on a hatch body. */
const LONG_OVERHANG_HATCH = recipeWith({ 'car.bodyStyle': 'hatch', 'car.lengthMeters': 4.2, 'car.wheelbaseMeters': 2.31 });

describe('proportion validator', () => {
  it('every preset fits its segment or declares the exception', () => {
    for (const preset of PRESETS) {
      assert.deepEqual(proportionCodes(presetRecipe(preset)), DECLARED_EXCEPTIONS[preset.id] ?? [], preset.id);
    }
  });

  it('the stylized open-cockpit cars have no modern segment', () => {
    for (const id of ['car.formula-1', 'car.pioneiro-1900']) {
      const parameters = car.validateRecipe(presetRecipe(presetById(id))).normalizedRecipe?.parameters ?? {};
      assert.equal(classifyProportionSegment(parameters), null, id);
    }
  });

  it('a hatch with the wheelbase at 55 % of its length is warned, didactically', () => {
    const warning = car.validateRecipe(LONG_OVERHANG_HATCH).diagnostics.find((d) => d.code === 'CAR_PROPORTION_WHEELBASE');
    assert.equal(warning?.severity, 'warning');
    assert.match(warning?.message ?? '', /55 %/);
    assert.ok(warning?.relatedPaths?.includes('car.wheelbaseMeters'));
  });

  it('a warning never blocks generation', () => {
    assert.ok(generateValid(LONG_OVERHANG_HATCH).parts.length > 0);
  });
});

describe('headlamp height (ECE R48 / FMVSS 108)', () => {
  it('a family hatch keeps its lamps in the legal band', () => {
    const codes = generateValid(presetRecipe(presetById('car.compacto-moderno'))).diagnostics.map((d) => d.code);
    assert.ok(!codes.includes('CAR_HEADLAMP_HEIGHT'));
  });

  it('a slammed nose drops the lamps below 55 cm and gets an info note', () => {
    const note = generateValid(presetRecipe(presetById('car.formula-1'))).diagnostics.find((d) => d.code === 'CAR_HEADLAMP_HEIGHT');
    assert.equal(note?.severity, 'info');
    assert.ok(note?.relatedPaths?.includes('car.groundClearanceMeters'));
  });
});
