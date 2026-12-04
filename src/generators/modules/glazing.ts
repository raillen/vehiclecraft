// Geometry of capability module `glazing` v2 (docs/vehicles/modules/glazing.md, ADR-08, ADR-09).
// Convex windows of any corner count. Glass on a movable panel is emitted as its own parts, in the panel's
// attach group and with the panel hinge as node origin, so it rides with the door, hatch or sunroof.
// Adds crisp ceramic frit perimeter seals on flush glass and recessed 3D depth on framed styles.
import { mergeMeshes, relativeToOrigin } from '../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../model/assets/contract';
import { readNumber, readString } from '../../model/assets/parameter-schema';
import { GLAZING_MODULE_ID, GLAZING_MODULE_VERSION, type ApertureSocket } from '../../model/modules/glazing';
import type { AddPartInput } from '../shared/assembly';
import { createMaterial, createPaintMaterial, deriveComponentSeed, type BuildContext, type ModuleBuildOutput } from '../shared/build-context';
import { buildExtrudedOutlineMesh, cross, normalize, type OutlinePoint, type SurfaceFrame } from '../shared/panel';

function apertureFrame(socket: ApertureSocket): { frame: SurfaceFrame; outline: OutlinePoint[] } {
  const count = socket.corners.length;
  const mean = (axis: 0 | 1 | 2): number => socket.corners.reduce((sum, corner) => sum + corner[axis], 0) / count;
  const origin: VectorTuple = [mean(0), mean(1), mean(2)];
  const normal = normalize(socket.normal);
  const c0 = socket.corners[0] as VectorTuple;
  const c1 = socket.corners[1] as VectorTuple;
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

/** True when every edge of `inset` keeps the direction of the matching edge of `outline` (no fold-over). */
function keepsShape(outline: readonly OutlinePoint[], inset: readonly OutlinePoint[]): boolean {
  return outline.every(([u0, v0], k) => {
    const [u1, v1] = outline[(k + 1) % outline.length] ?? [u0, v0];
    const [a0, b0] = inset[k] ?? [u0, v0];
    const [a1, b1] = inset[(k + 1) % inset.length] ?? [u1, v1];
    return (u1 - u0) * (a1 - a0) + (v1 - v0) * (b1 - b0) > 0;
  });
}

/** Insets by `distance`, falling back to a 2 mm inset when the opening is too small for the requested one. */
function safeInset(outline: readonly OutlinePoint[], distance: number): { readonly outline: OutlinePoint[]; readonly fitted: boolean } {
  const inset = insetConvexOutline(outline, distance);
  if (keepsShape(outline, inset)) return { outline: inset, fitted: true };
  return { outline: insetConvexOutline(outline, 0.002), fitted: false };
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

const FRAME_WIDTH: Readonly<Record<string, number>> = { 'rubber-black': 0.022, 'chrome-trim': 0.013, 'body-color': 0.028, flush: 0.014 };

interface GroupMeshes {
  readonly origin: VectorTuple;
  readonly glass: MeshData[];
  readonly backing: MeshData[];
  readonly frames: MeshData[];
}

export function buildGlazing(context: BuildContext, apertures: readonly ApertureSocket[]): ModuleBuildOutput {
  const frameStyle = readString(context.parameters, 'glazing.frameStyle');
  const isFlush = frameStyle === 'flush';
  const frameWidth = FRAME_WIDTH[frameStyle] ?? 0.014;
  const seed = (component: string): number => deriveComponentSeed(context, GLAZING_MODULE_ID, GLAZING_MODULE_VERSION, component);
  const groups = new Map<string, GroupMeshes>();
  for (const aperture of apertures) {
    const key = aperture.attachGroup ?? 'fixed';
    const group = groups.get(key) ?? { origin: aperture.attachOrigin ?? [0, 0, 0], glass: [], backing: [], frames: [] };
    groups.set(key, group);
    const { frame, outline } = apertureFrame(aperture);
    const isCanopy = aperture.role === 'canopy';
    const baseOffset = isCanopy ? 0.002 : -0.003;
    if (aperture.darkBacking) group.backing.push(buildExtrudedOutlineMesh({ outline, frame, depth: 0, backOffset: baseOffset }));
    const pane = safeInset(outline, isFlush ? 0.002 : frameWidth * 0.45);
    group.glass.push(buildExtrudedOutlineMesh({ outline: pane.outline, frame, depth: 0.004, backOffset: baseOffset }));
    // Perimeter seal / ceramic frit band: flush glass gets a crisp recessed dark ceramic seal;
    // rubber/chrome/body-color frames step subtly proud for clean 3D window depth.
    const trimWidth = aperture.role === 'windshield' || aperture.role === 'rear' ? Math.max(frameWidth, 0.018) : frameWidth;
    const innerFit = safeInset(outline, trimWidth);
    if (trimWidth > 0 && innerFit.fitted) {
      const inner = innerFit.outline;
      const trimDepth = isFlush ? 0.0025 : 0.005;
      const trimBack = isFlush ? baseOffset + 0.0005 : baseOffset + 0.0005;
      for (let k = 0; k < outline.length; k += 1) {
        const next = (k + 1) % outline.length;
        const quad = [outline[k], outline[next], inner[next], inner[k]].filter((p): p is OutlinePoint => p !== undefined);
        group.frames.push(buildExtrudedOutlineMesh({ outline: quad, frame, depth: trimDepth, backOffset: trimBack }));
      }
    }
  }

  const glassMaterial = createMaterial(context, {
    preset: 'glass-tinted', textureSeed: seed('glass'), color: readString(context.parameters, 'glazing.tintColor'),
    opacity: readNumber(context.parameters, 'glazing.opacity'), agingScale: 0.5,
  });
  const frameMaterial =
    frameStyle === 'chrome-trim'
      ? createMaterial(context, { preset: 'chrome', textureSeed: seed('frame') })
      : frameStyle === 'body-color'
        ? createPaintMaterial(context, { color: context.palette.primary, textureSeed: seed('frame'), applyWrap: false })
        : createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('frame'), color: '#111317' });
  const backingMaterial = createMaterial(context, { preset: 'interior-dark', textureSeed: seed('backing'), agingScale: 0 });

  const parts: AddPartInput[] = [];
  for (const [key, group] of groups) {
    const attach = key === 'fixed' ? {} : { attachGroup: key };
    const add = (suffix: string, label: string, slot: string, material: AddPartInput['material'], meshes: readonly MeshData[]): void => {
      if (meshes.length === 0) return;
      parts.push({
        partId: `glazing.${key}.${suffix}`, label, ownerModule: GLAZING_MODULE_ID, tags: ['glazing'], materialSlot: slot, material,
        mesh: relativeToOrigin(mergeMeshes(meshes), group.origin), position: group.origin, ...attach,
      });
    };
    add('backing', 'Fundo dos vidros', 'glass-backing', backingMaterial, group.backing);
    add('glass', `Vidros (${key})`, 'glass', glassMaterial, group.glass);
    add('frame', `Molduras (${key})`, 'glass-frame', frameMaterial, group.frames);
  }
  return { parts, pivots: [], lightChannels: [], occupiedSocketIds: apertures.map((aperture) => aperture.id), groundContacts: [] };
}
