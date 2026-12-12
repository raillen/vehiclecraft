// PS1 viewport effect (Fase 4.6): vertices snap to a 240-line screen grid and the base color map is sampled with affine
// (screen-linear) UVs — the two console traits the CPU bake cannot carry. Viewport only: the GLB keeps exact geometry
// and the 64 px RGB555 textures.
import * as THREE from 'three';

/** Vertical resolution of the snapping grid (the console's 320×240 frame; the horizontal step follows the aspect). */
export const PS1_SNAP_LINES = 240;

const UV_PARS_VERTEX = '#include <uv_pars_vertex>';
const UV_PARS_FRAGMENT = '#include <uv_pars_fragment>';
const PROJECT_VERTEX = '#include <project_vertex>';
const MAP_FRAGMENT = '#include <map_fragment>';

// WebGL2 has no `noperspective`, so the affine lookup is done by hand: the vertex stage multiplies the UV by clip w,
// the rasterizer interpolates both with perspective, and the fragment divides them back — a screen-linear UV.
const VARYING = '\n#ifdef USE_MAP\n\tvarying float vPs1W;\n#endif';
const HALF_LINES = (PS1_SNAP_LINES / 2).toFixed(1);
const SNAP_AND_AFFINE = `
if ( gl_Position.w > 0.0 ) {
\tvec2 ps1Grid = vec2( ${HALF_LINES} * projectionMatrix[ 1 ][ 1 ] / projectionMatrix[ 0 ][ 0 ], ${HALF_LINES} );
\tgl_Position.xy = floor( gl_Position.xy / gl_Position.w * ps1Grid + 0.5 ) / ps1Grid * gl_Position.w;
}
#ifdef USE_MAP
\tvPs1W = gl_Position.w;
\tvMapUv *= vPs1W;
#endif`;

function insertAfter(source: string, anchor: string, addition: string): string {
  if (!source.includes(anchor)) throw new Error(`ps1-viewport: âncora ${anchor} ausente no shader`);
  return source.replace(anchor, `${anchor}${addition}`);
}

/** Patches a three.js standard/physical shader in place; throws when three.js no longer ships one of the anchors. */
export function applyPs1ViewportShader(shader: { vertexShader: string; fragmentShader: string }): void {
  if (!shader.fragmentShader.includes(MAP_FRAGMENT)) throw new Error(`ps1-viewport: âncora ${MAP_FRAGMENT} ausente no shader`);
  shader.vertexShader = insertAfter(insertAfter(shader.vertexShader, UV_PARS_VERTEX, VARYING), PROJECT_VERTEX, SNAP_AND_AFFINE);
  const affineMap = THREE.ShaderChunk.map_fragment.replace('vMapUv', '( vMapUv / vPs1W )');
  shader.fragmentShader = insertAfter(shader.fragmentShader, UV_PARS_FRAGMENT, VARYING).replace(MAP_FRAGMENT, affineMap);
}

/** Turns the effect on for one material; every PS1 material shares one compiled program variant. */
export function enablePs1Viewport(material: THREE.Material): void {
  material.onBeforeCompile = applyPs1ViewportShader;
  material.customProgramCacheKey = () => 'ps1-viewport';
}
