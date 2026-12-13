import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import type { ParameterGroupId } from '../src/model/assets/parameter-schema';
import type { VehiclePreset } from '../src/model/presets';
import {
  filterPresetsByQuery,
  normalizeSearchText,
  searchStudio,
  type SearchableParameter,
} from '../src/ui/studio-search';

interface FamilyDescribePayload {
  readonly presets: readonly VehiclePreset[];
  readonly parameters: readonly {
    readonly key: string;
    readonly label: string;
    readonly description: string;
    readonly group: ParameterGroupId;
    readonly visible: boolean;
  }[];
}

describe('studio search helper', () => {
  const agent = createStudioAgent();
  const described = agent.registry.dispatch<FamilyDescribePayload>('family.describe', { familyId: 'ground.car' });
  assert.ok(described.ok && described.data);
  const { presets, parameters } = described.data;

  it('normalizes NFD accents, case, and outer spaces deterministically', () => {
    assert.equal(normalizeSearchText('  Sedã Clássico Ângulo '), 'seda classico angulo');
    assert.equal(normalizeSearchText('AEROFÓLIO'), 'aerofolio');
  });

  it('returns empty results for blank queries and ranks matching presets deterministically', () => {
    assert.deepEqual(searchStudio({ query: '   ', presets, parameters }), {
      query: '   ',
      presets: [],
      parameters: [],
    });

    const first = searchStudio({ query: 'seda esportivo', presets, parameters });
    const second = searchStudio({ query: 'seda esportivo', presets, parameters });
    assert.deepEqual(first, second);
    assert.ok(first.presets.length > 0);
    assert.equal(first.presets[0]?.id, 'car.evo-sedan');
  });

  it('finds visible parameters across tabs and excludes hidden parameters', () => {
    const fakeParameters: readonly SearchableParameter[] = [
      { key: 'car.visibleSpoiler', label: 'Aerofólio Visível', description: 'Asa traseira', group: 'body', visible: true },
      { key: 'car.hiddenRoof', label: 'Capota Oculta', description: 'Asa oculta', group: 'body', visible: false },
      { key: 'wheels.rimDiameterInches', label: 'Diâmetro do aro', description: 'Tamanho da roda', group: 'wheels', visible: true },
    ];
    const results = searchStudio({ query: 'aro', presets, parameters: fakeParameters });
    assert.equal(results.parameters.length, 1);
    assert.equal(results.parameters[0]?.key, 'wheels.rimDiameterInches');
    assert.equal(results.parameters[0]?.tabId, 'structure');

    const hiddenResults = searchStudio({ query: 'capota', presets, parameters: fakeParameters });
    assert.equal(hiddenResults.parameters.length, 0);
  });

  it('matches parameters by accent-stripped label, key, or group', () => {
    const results = searchStudio({ query: 'diametro', presets, parameters });
    assert.ok(results.parameters.some((item) => item.key === 'wheels.rimDiameterInches'));

    const byKey = searchStudio({ query: 'lights.headlampShape', presets, parameters });
    assert.equal(byKey.parameters[0]?.key, 'lights.headlampShape');
    assert.equal(byKey.parameters[0]?.tabLabel, 'Equipamentos');
  });

  it('routes every chassis parameter to the Chassi tab', () => {
    const chassisKeys = parameters.filter((parameter) => parameter.group === 'chassis' && parameter.visible).map((parameter) => parameter.key);
    assert.ok(chassisKeys.includes('chassis.massTrimPercent'));
    assert.ok(chassisKeys.includes('suspension.rideFrequencyHertz'));

    const byKey = searchStudio({ query: 'suspension.rideFrequencyHertz', presets, parameters });
    assert.equal(byKey.parameters[0]?.key, 'suspension.rideFrequencyHertz');
    assert.equal(byKey.parameters[0]?.tabId, 'dynamics');
    assert.equal(byKey.parameters[0]?.tabLabel, 'Chassi');
  });

  it('filters presets live by accent-insensitive multi-token queries', () => {
    const filtered = filterPresetsByQuery(presets, 'classico');
    assert.ok(filtered.length >= 2);
    assert.ok(filtered.some((preset) => preset.id === 'car.popular-classico'));
    assert.deepEqual(filterPresetsByQuery(presets, ''), presets);
  });
});
