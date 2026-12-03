// Geometry of capability module `glazing` (docs/vehicles/modules/glazing.md).
// shortcut: no boolean cut in the body; each aperture gets a dark backing + tinted pane + frame on top of
// the body surface. Upgrade to real openings when the `seating` module adds an interior.
import { mergeMeshes } from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';
import { readNumber, readString } from '../../model/assets/parameter-schema';
import { GLAZING_MODULE_ID, GLAZING_MODULE_VERSION, type ApertureSocket } from '../../model/modules/glazing';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, createPaintMaterial, deriveComponentSeed, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import { buildExtrudedOutlineMesh, cross, normalize, type OutlinePoint, type SurfaceFrame } from '../shared/panel';

function apertureFrame(socket: ApertureSocket): { frame: SurfaceFrame; outline: OutlinePoint[] } {
  const [c0, c1] = socket.corners;
  const mean = (axis: 0 | 1 | 2): number => socket.corners.reduce((sum, corner) => sum + corner[axis], 0) / 4;
  const origin: VectorTuple = [mean(0), mean(1), mean(2)];
  const normal = normalize(socket.normal);
  const edge = normalize([c1[0] - c0[0], c1[1] - c0[1], c1[2] - c0[2]]);
  const right = normalize(cross(cross(normal, edge), normal));
  const up = cross(normal, right);
  const frame: SurfaceFrame = { origin, right, up, normal };
  const outline = socket.corners.map((c): OutlinePoint => {
    const d: VectorTuple = [c[0] - origin[0], c[1] - origin[1], c[2] - origin[2]];
    return [d[0] * right[0] + d[1] * right[1] + d[2] * right[2], d[0] * up[0] + d[1] * up[1] + d[2] * up[2]];
  });
  let area = 0;
  for (let k = 0; k < outline.length; k += 1) {
    const [u0, v0] = outline[k] ?? [0, 0];
    const [u1, v1] = outline[(k + 1) % outline.length] ?? [0, 0];
    area += u0 * v1 - u1 * v0;
  }
  return { frame, outline: area < 0 ? outline.reverse() : outline };
}

/** Moves every edge of a convex CCW polygon inward by `distance`. */
export function insetConvexOutline(outline: readonly OutlinePoint[], distance: number): OutlinePoint[] {
  const count = outline.length;
  return outline.map(([u, v], k): OutlinePoint => {
    const [pu, pv] = outline[(k - 1 + count) % count] ?? [u, v];
    const [nu, nv] = outline[(k + 1) % count] ?? [u, v];
    const e1 = normalize([u - pu, v - pv, 0]);
    const e2 = normalize([nu - u, nv - v, 0]);
    const n1: readonly [number, number] = [-e1[1], e1[0]];
    const n2: readonly [number, number] = [-e2[1], e2[0]];
    const bisector = normalize([n1[0] + n2[0], n1[1] + n2[1], 0]);
    const cosine = Math.max(0.2, bisector[0] * n1[0] + bisector[1] * n1[1]);
    return [u + (bisector[0] * distance) / cosine, v + (bisector[1] * distance) / cosine];
  });
}

const FRAME_WIDTH: Readonly<Record<string, number>> = { 'rubber-black': 0.022, 'chrome-trim': 0.012, 'body-color': 0.03, flush: 0 };

export function buildGlazing(context: BuildContext, apertures: readonly ApertureSocket[]): ModuleBuildOutput {
  const frameStyle = readString(context.parameters, 'glazing.frameStyle');
  const frameWidth = FRAME_WIDTH[frameStyle] ?? 0;
  const seed = (component: string): number => deriveComponentSeed(context, GLAZING_MODULE_ID, GLAZING_MODULE_VERSION, component);
  const glass: MeshData[] = [];
  const backing: MeshData[] = [];
  const frames: MeshData[] = [];
  for (const aperture of apertures) {
    const { frame, outline } = apertureFrame(aperture);
    backing.push(buildExtrudedOutlineMesh({ outline, frame, depth: 0, backOffset: 0.0015 }));
    const paneOutline = insetConvexOutline(outline, frameWidth > 0 ? frameWidth * 0.6 : 0.004);
    glass.push(buildExtrudedOutlineMesh({ outline: paneOutline, frame, depth: 0.004, backOffset: 0.002 }));
    if (frameWidth > 0) {
      const inner = insetConvexOutline(outline, frameWidth);
      for (let k = 0; k < outline.length; k += 1) {
        const next = (k + 1) % outline.length;
        const quad = [outline[k], outline[next], inner[next], inner[k]].filter((p): p is OutlinePoint => p !== undefined);
        frames.push(buildExtrudedOutlineMesh({ outline: quad, frame, depth: 0.005, backOffset: 0.0015 }));
      }
    }
  }

  const tags = ['glazing'];
  const parts: AddPartInput[] = [
    {
      partId: 'glazing.backing', label: 'Fundo dos vidros', ownerModule: GLAZING_MODULE_ID, tags, materialSlot: 'glass-backing',
      material: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('backing'), agingScale: 0 }), mesh: mergeMeshes(backing),
    },
    {
      partId: 'glazing.glass', label: 'Vidros', ownerModule: GLAZING_MODULE_ID, tags, materialSlot: 'glass',
      material: createMaterial(context, {
        preset: 'glass-tinted', textureSeed: seed('glass'), color: readString(context.parameters, 'glazing.tintColor'),
        opacity: readNumber(context.parameters, 'glazing.opacity'), agingScale: 0.5,
      }),
      mesh: mergeMeshes(glass),
    },
  ];
  if (frames.length > 0) {
    const material =
      frameStyle === 'chrome-trim'
        ? createMaterial(context, { preset: 'chrome', textureSeed: seed('frame') })
        : frameStyle === 'body-color'
          ? createPaintMaterial(context, context.palette.primary, seed('frame'))
          : createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('frame'), color: context.palette.trim });
    parts.push({ partId: 'glazing.frame', label: 'Molduras', ownerModule: GLAZING_MODULE_ID, tags, materialSlot: 'glass-frame', material, mesh: mergeMeshes(frames) });
  }
  return { parts, pivots: [], occupiedSocketIds: apertures.map((aperture) => aperture.id), groundContacts: [] };
}
