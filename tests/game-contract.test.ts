import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCircuitGameContract, buildVehicleGameContract, GAME_CAR_PRESET_IDS } from '../src/export/game-contract';
import { generateValid, PRESETS, presetRecipe } from './helpers';

describe('contrato do jogo C++ (game-contract)', () => {
  it('monta o contrato do veículo com física versionada, limites, pivôs e eixos', () => {
    const preset = PRESETS.find((entry) => entry.id === 'car.evo-sedan');
    assert.ok(preset);
    const asset = generateValid(presetRecipe(preset));
    const contract = buildVehicleGameContract(asset, preset.label);
    assert.equal(contract.contract, 'vehiclecraft.vehicle');
    assert.equal(contract.version, 1);
    assert.equal(contract.id, 'car.evo-sedan');
    assert.equal(contract.displayName, preset.label);
    assert.equal(contract.glbFileName, 'car.evo-sedan.glb');
    assert.ok(contract.physics, 'o sedã esportivo precisa de resumo de física para o jogo');
    assert.equal(contract.physics.version, 1);
    assert.ok(Number.isFinite(contract.physics.massKilograms) && contract.physics.massKilograms > 0);
    assert.ok(contract.physics.engine.torqueCurve.length > 0);
    assert.ok(contract.physics.gearing.gearRatios.length > 0);
    assert.ok(contract.bounds.max[0] > contract.bounds.min[0]);
    assert.ok(contract.pivots.some((pivot) => pivot.role === 'wheel-steer'));
    assert.ok(contract.pivots.some((pivot) => pivot.role === 'wheel-spin'));
    assert.ok(contract.groundContacts.length > 0);
    assert.equal(JSON.stringify(JSON.parse(JSON.stringify(contract))), JSON.stringify(contract), 'o contrato precisa ser JSON puro');
  });

  it('exporta três carros de trações diferentes para o jogo', () => {
    assert.equal(GAME_CAR_PRESET_IDS.length, 3);
    for (const presetId of GAME_CAR_PRESET_IDS) assert.ok(PRESETS.some((entry) => entry.id === presetId), presetId);
    const driven = GAME_CAR_PRESET_IDS.map((presetId) => {
      const preset = PRESETS.find((entry) => entry.id === presetId);
      assert.ok(preset, presetId);
      const contract = buildVehicleGameContract(generateValid(presetRecipe(preset)), preset.label);
      assert.ok(contract.physics, presetId);
      return contract.physics.drivenAxles;
    });
    assert.deepEqual(new Set(driven), new Set(['all', 'front', 'rear']));
  });

  it('monta o contrato do circuito com amostras, muros, terreno e largada coerentes', () => {
    const contract = buildCircuitGameContract();
    assert.equal(contract.contract, 'vehiclecraft.circuit');
    assert.equal(contract.version, 1);
    assert.equal(contract.sampleCount, contract.centerline.length);
    assert.ok(contract.sampleCount > 100);
    assert.equal(contract.tangents.length, contract.sampleCount);
    assert.equal(contract.outwardNormals.length, contract.sampleCount);
    assert.equal(contract.innerEdge.length, contract.sampleCount);
    assert.equal(contract.outerEdge.length, contract.sampleCount);
    assert.equal(contract.guardrailLine.length, contract.sampleCount);
    assert.equal(contract.walls.length, 2);
    for (const ring of contract.walls) assert.equal(ring.length, contract.sampleCount);
    assert.equal(contract.terrain.heights.length, contract.terrain.columns * contract.terrain.rows);
    assert.ok(Number.isFinite(contract.start.x) && Number.isFinite(contract.start.z) && Number.isFinite(contract.start.heading));
    assert.ok(contract.start.x === contract.centerline[0]?.[0] && contract.start.z === contract.centerline[0]?.[1]);
    assert.equal(contract.surfaceBands.surfaces.asphalt.frictionFactor, 1);
    assert.equal(contract.surfaceBands.surfaces.grass.frictionFactor, 0.42);
    assert.ok(contract.lengthMeters > 100);
    assert.equal(JSON.stringify(JSON.parse(JSON.stringify(contract))), JSON.stringify(contract));
  });
});
