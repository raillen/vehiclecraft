// PS1 viewport effect (Fase 4.6): the shader patch lands on the three.js anchors it relies on, and only the retro-ps1
// style gets it. The patch is a string transform, so it is tested on three.js's own physical shader without a GPU.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import * as THREE from 'three';
import { createMaterialFactory } from '../src/rendering/materials/material-factory';
import { applyPs1ViewportShader, PS1_SNAP_LINES } from '../src/rendering/materials/ps1-viewport';
import { generateValid, recipeWith } from './helpers';

function physicalShader(): { vertexShader: string; fragmentShader: string } {
  return { vertexShader: THREE.ShaderLib.physical.vertexShader, fragmentShader: THREE.ShaderLib.physical.fragmentShader };
}

describe('PS1 viewport effect', () => {
  it('snaps vertices to the 240-line grid and samples the base map with affine UVs', () => {
    const shader = physicalShader();
    applyPs1ViewportShader(shader);
    assert.equal(PS1_SNAP_LINES, 240);
    assert.match(shader.vertexShader, /varying float vPs1W;/);
    assert.match(shader.vertexShader, /floor\( gl_Position\.xy \/ gl_Position\.w \* ps1Grid \+ 0\.5 \)/);
    assert.match(shader.vertexShader, /vec2\( 120\.0 \* projectionMatrix/);
    assert.match(shader.vertexShader, /vMapUv \*= vPs1W;/);
    assert.match(shader.fragmentShader, /varying float vPs1W;/);
    assert.match(shader.fragmentShader, /texture2D\( map, \( vMapUv \/ vPs1W \) \)/);
    assert.ok(!shader.fragmentShader.includes('#include <map_fragment>'), 'the map lookup is replaced, not duplicated');
    // The snap runs after the projection it rounds.
    assert.ok(shader.vertexShader.indexOf('ps1Grid') > shader.vertexShader.indexOf('#include <project_vertex>'));
  });

  it('refuses a shader that lost an anchor instead of compiling a half-patched program', () => {
    const shader = physicalShader();
    assert.throws(() => applyPs1ViewportShader({ ...shader, vertexShader: shader.vertexShader.replace('#include <project_vertex>', '') }), /project_vertex/);
    assert.throws(() => applyPs1ViewportShader({ ...shader, fragmentShader: shader.fragmentShader.replace('#include <map_fragment>', '') }), /map_fragment/);
  });

  it('patches only the retro-ps1 style, which also drops the PBR maps', () => {
    const factory = createMaterialFactory({ maxResolution: 64 });
    const spec = generateValid(recipeWith({})).parts.find((part) => part.material.texture === 'paint')?.material;
    assert.ok(spec, 'the default car has a painted part');
    const ps1 = factory.get(spec, 'retro-ps1') as THREE.MeshPhysicalMaterial;
    const pbr = factory.get(spec, 'realistic-pbr') as THREE.MeshPhysicalMaterial;
    assert.equal(ps1.customProgramCacheKey(), 'ps1-viewport');
    assert.equal(ps1.normalMap, null);
    assert.equal(ps1.roughnessMap, null);
    assert.ok(ps1.map, 'the base color map stays (64 px RGB555)');
    assert.equal(ps1.map?.magFilter, THREE.NearestFilter);
    assert.notEqual(pbr.customProgramCacheKey(), 'ps1-viewport');
    factory.dispose();
  });
});
