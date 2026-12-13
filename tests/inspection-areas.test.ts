// Inspection areas derived from the contract, plus their commands (asset.getInspectionAreas, session.inspect,
// session.setViewport showInspectionPoints). Opening/wheel areas come from pivots; tagged details from parts.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { deriveInspectionAreas, type InspectionArea } from '../src/core/inspection-areas';
import type { AssetPart, AssetResult } from '../src/model/assets/contract';
import { generateValid, recipeWith } from './helpers';

function areasOfPreset(presetId: string): readonly InspectionArea[] {
  const agent = createStudioAgent();
  assert.ok(agent.registry.dispatch('preset.apply', { presetId }).ok);
  return deriveInspectionAreas(agent.getSnapshot().asset);
}

function syntheticAsset(parts: readonly AssetPart[], pivots: AssetResult['metadata']['pivots']): AssetResult {
  const sedan = generateValid(recipeWith({ 'car.bodyStyle': 'sedan', 'car.doorCount': '4' }));
  return { ...sedan, parts, metadata: { ...sedan.metadata, pivots } };
}

function fakePart(template: AssetPart, partId: string, tags: readonly string[], bounds: AssetPart['bounds']): AssetPart {
  return { ...template, partId, tags, bounds };
}

describe('deriveInspectionAreas', () => {
  it('a 4-door sedan has hood, trunk and four openable doors plus four wheels that do not open', () => {
    const areas = areasOfPreset('car.evo-sedan');
    const byLabel = new Map(areas.map((area) => [area.label, area]));
    for (const label of ['Capô', 'Porta-malas', 'Porta dianteira esquerda', 'Porta traseira esquerda', 'Porta dianteira direita', 'Porta traseira direita']) {
      assert.ok(byLabel.has(label), label);
    }
    assert.equal(byLabel.get('Capô')?.openPivotId, 'hood');
    assert.equal(byLabel.get('Capô')?.openValue, 58);
    assert.equal(byLabel.get('Porta-malas')?.openPivotId, 'trunk');
    assert.equal(byLabel.get('Porta-malas')?.openValue, 74);
    assert.equal(byLabel.get('Porta dianteira esquerda')?.openPivotId, 'door.front.left');
    assert.equal(byLabel.get('Porta dianteira esquerda')?.openValue, 68);
    const wheelAreas = areas.filter((area) => area.id.endsWith('.spin'));
    assert.equal(wheelAreas.length, 4);
    assert.ok(wheelAreas.every((area) => area.openPivotId === null && area.openValue === null));
  });

  it('a 2-door car has no rear door areas', () => {
    const agent = createStudioAgent();
    assert.ok(agent.registry.dispatch('preset.apply', { presetId: 'car.evo-sedan' }).ok);
    assert.ok(agent.registry.dispatch('recipe.patch', { parameters: { 'car.doorCount': '2' } }).ok);
    const areas = deriveInspectionAreas(agent.getSnapshot().asset);
    const doorAreas = areas.filter((area) => area.openPivotId?.startsWith('door.'));
    assert.deepEqual(doorAreas.map((area) => area.id).sort(), ['door.front.left', 'door.front.right']);
    assert.ok(!areas.some((area) => area.label.includes('traseira') && area.label.startsWith('Porta')));
  });

  it('a sliding sunroof yields an openable area', () => {
    const asset = generateValid(recipeWith({ 'car.sunroof': 'sliding' }));
    const sunroofArea = deriveInspectionAreas(asset).find((area) => area.openPivotId === 'sunroof');
    assert.ok(sunroofArea, 'sunroof pivot must produce an area');
    assert.ok(sunroofArea.partIds.length > 0);
  });

  it('door anchors sit on the outer face of their parts', () => {
    const agent = createStudioAgent();
    assert.ok(agent.registry.dispatch('preset.apply', { presetId: 'car.evo-sedan' }).ok);
    const { asset } = agent.getSnapshot();
    const partById = new Map(asset.parts.map((part) => [part.partId, part]));
    for (const area of deriveInspectionAreas(asset).filter((candidate) => candidate.openPivotId?.startsWith('door.'))) {
      const outermostX = Math.max(
        ...area.partIds.flatMap((partId) => {
          const part = partById.get(partId);
          return part ? [Math.abs(part.bounds.min[0]), Math.abs(part.bounds.max[0])] : [];
        }),
      );
      assert.ok(Math.abs(area.anchor[0]) >= outermostX, `${area.id}: |anchor.x| ${area.anchor[0]} < ${outermostX}`);
      assert.equal(area.normal[1], 0);
      assert.equal(area.normal[2], 0);
      assert.equal(Math.sign(area.normal[0]), Math.sign(area.anchor[0]));
    }
  });

  it('is deterministic: two derivations of the same asset are identical', () => {
    const agent = createStudioAgent();
    const { asset } = agent.getSnapshot();
    assert.deepEqual(deriveInspectionAreas(asset), deriveInspectionAreas(asset));
  });

  it('tag areas only appear for tags with parts, and never repeat pivot-covered parts', () => {
    const sedanLabels = areasOfPreset('car.evo-sedan').map((area) => area.label);
    for (const label of ['Farol', 'Lanterna', 'Grade', 'Escapamento', 'Tampa do combustível']) {
      assert.ok(sedanLabels.includes(label), label);
    }
    assert.ok(!sedanLabels.includes('Tomada de recarga'), 'a combustion sedan has no charge port');

    const electricLabels = areasOfPreset('car.eletrico-urbano').map((area) => area.label);
    assert.ok(electricLabels.includes('Tomada de recarga'));
    assert.ok(!electricLabels.includes('Tampa do combustível'));
    assert.ok(!electricLabels.includes('Escapamento'));

    // Mirrors ride the door pivot on the car, so they are covered by the door area and get no tag area.
    const sedanAreas = areasOfPreset('car.evo-sedan');
    assert.ok(!sedanAreas.some((area) => area.label.startsWith('Retrovisor')));
    assert.ok(!sedanAreas.some((area) => area.partIds.some((partId) => partId.includes('mirror')) && area.openPivotId === null));
  });

  it('tagged parts on both sides split into left and right areas', () => {
    const sedan = generateValid(recipeWith({ 'car.bodyStyle': 'sedan', 'car.doorCount': '4' }));
    const template = sedan.parts.find((part) => part.tags.includes('grille')) ?? sedan.parts[0];
    assert.ok(template);
    const leftPart = fakePart(template, 'fake.headlamp.left', ['headlamp'], { min: [0.5, 0.5, -0.1], max: [0.8, 0.7, 0.1] });
    const rightPart = fakePart(template, 'fake.headlamp.right', ['headlamp'], { min: [-0.8, 0.5, -0.1], max: [-0.5, 0.7, 0.1] });
    const areas = deriveInspectionAreas(syntheticAsset([leftPart, rightPart], []));
    assert.deepEqual(areas.map((area) => area.label), ['Farol esquerdo', 'Farol direito']);
    assert.deepEqual(areas.map((area) => area.id), ['tag:headlamp:left', 'tag:headlamp:right']);
    assert.ok((areas[0]?.anchor[0] ?? 0) > 0.8, 'the left anchor passes the left parts outer face');
    assert.ok((areas[1]?.anchor[0] ?? 0) < -0.8);
  });

  it('an uncovered side-only tag stays one generic area', () => {
    const sedan = generateValid(recipeWith({ 'car.bodyStyle': 'sedan', 'car.doorCount': '4' }));
    const template = sedan.parts[0];
    assert.ok(template);
    const fuelPart = fakePart(template, 'fake.fuel', ['fuel-port'], { min: [-0.95, 0.7, -1.4], max: [-0.93, 0.9, -1.2] });
    const areas = deriveInspectionAreas(syntheticAsset([fuelPart], []));
    assert.deepEqual(areas.map((area) => area.label), ['Tampa do combustível']);
    assert.equal(areas[0]?.normal[0], -1);
  });
});

describe('inspection commands', () => {
  it('asset.getInspectionAreas lists the areas of the active asset', () => {
    const agent = createStudioAgent();
    const result = agent.registry.dispatch<{ areas: readonly InspectionArea[] }>('asset.getInspectionAreas');
    assert.ok(result.ok && result.data && result.data.areas.some((area) => area.id === 'hood'));
    assert.deepEqual(result.data?.areas, deriveInspectionAreas(agent.getSnapshot().asset));
  });

  it('asset.getInspectionAreas rejects a non-object payload', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('asset.getInspectionAreas', 42).ok, false);
  });

  it('session.inspect focuses an area, null leaves, preserves recipe/history, and invalid payloads fail with clear codes', () => {
    const agent = createStudioAgent();
    const before = agent.getSnapshot();
    assert.ok(agent.registry.dispatch('session.inspect', { areaId: 'hood' }).ok);
    const inspected = agent.getSnapshot();
    assert.equal(inspected.inspectedAreaId, 'hood');
    assert.equal(inspected.revision, before.revision);
    assert.deepEqual(inspected.recipe, before.recipe);
    assert.equal(inspected.canUndo, before.canUndo);
    assert.equal(inspected.canRedo, before.canRedo);
    const state = agent.registry.dispatch<{ inspectedAreaId: string | null }>('session.getState');
    assert.equal(state.data?.inspectedAreaId, 'hood');
    const unknown = agent.registry.dispatch('session.inspect', { areaId: 'capo-inexistente' });
    assert.equal(unknown.ok, false);
    assert.equal(unknown.diagnostics[0]?.code, 'INSPECTION_AREA_NOT_FOUND');
    assert.match(unknown.diagnostics[0]?.message ?? '', /não existe/);
    assert.equal(agent.getSnapshot().inspectedAreaId, 'hood', 'a failed inspect keeps the current area');
    assert.equal(agent.registry.dispatch('session.inspect', 42).ok, false);
    assert.equal(agent.registry.dispatch('session.inspect', { areaId: 7 }).ok, false);
    assert.ok(agent.registry.dispatch('session.inspect', { areaId: null }).ok);
    assert.equal(agent.getSnapshot().inspectedAreaId, null);
  });

  it('changing the asset clears an inspection whose area no longer exists', () => {
    const agent = createStudioAgent();
    assert.ok(agent.registry.dispatch('preset.apply', { presetId: 'car.evo-sedan' }).ok);
    assert.ok(agent.registry.dispatch('session.inspect', { areaId: 'door.rear.left' }).ok);
    assert.ok(agent.registry.dispatch('recipe.patch', { parameters: { 'car.doorCount': '2' } }).ok);
    assert.equal(agent.getSnapshot().inspectedAreaId, null);
  });

  it('an inspection survives an asset change that keeps the area', () => {
    const agent = createStudioAgent();
    assert.ok(agent.registry.dispatch('session.inspect', { areaId: 'hood' }).ok);
    assert.ok(agent.registry.dispatch('recipe.patch', { parameters: { 'car.lengthMeters': 4.3 } }).ok);
    assert.equal(agent.getSnapshot().inspectedAreaId, 'hood');
  });

  it('session.setViewport validates showInspectionPoints as a boolean and defaults to true', () => {
    const agent = createStudioAgent();
    assert.equal(agent.getSnapshot().viewport.showInspectionPoints, true);
    assert.ok(agent.registry.dispatch('session.setViewport', { viewport: { showInspectionPoints: false } }).ok);
    assert.equal(agent.getSnapshot().viewport.showInspectionPoints, false);
    const rejected = agent.registry.dispatch('session.setViewport', { viewport: { showInspectionPoints: 'sim' } });
    assert.equal(rejected.ok, false);
    assert.match(rejected.diagnostics[0]?.message ?? '', /showInspectionPoints/);
    assert.equal(agent.getSnapshot().viewport.showInspectionPoints, false, 'a rejected patch keeps the settings');
  });
});
