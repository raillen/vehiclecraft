// Geometry of capability module `wheel-set` (docs/vehicles/modules/wheel-set.md).
// Each wheel = tire part + rim part, both with node origin at the hub center (= spin/steer pivot origin).
import { mergeMeshes, mirrorMeshX } from '../../core/geometry/mesh-math';
import type { MeshData, NamedPivot, VectorTuple } from '../../model/assets/contract';
import { readBoolean, readNumber, readString } from '../../model/assets/parameter-schema';
import {
  computeWheelDimensions,
  WHEEL_SET_MODULE_ID,
  WHEEL_SET_MODULE_VERSION,
  type AxleSocket,
  type WheelDimensions,
} from '../../model/modules/wheel-set';
import type { AddPartInput } from '../shared/assembly';
import {
  createMaterial,
  deriveComponentSeed,
  resolveSegments,
  type BuildContext,
  type ModuleBuildOutput,
} from '../shared/build-context';
import { buildLatheMesh, type LatheProfilePoint } from '../shared/lathe';
import { buildExtrudedOutlineMesh, createSurfaceFrame, ellipseOutline, type OutlinePoint } from '../shared/panel';

function buildTireMesh(dims: WheelDimensions, segments: number, detailed: boolean): MeshData {
  const hw = dims.tireWidth / 2;
  const s = dims.sidewallHeight;
  const r0 = dims.rimRadius;
  const R = dims.tireRadius;
  // Clockwise in (x right, r up): left sidewall up, tread toward +x, right sidewall down.
  const profile: LatheProfilePoint[] = detailed
    ? [
        [-hw * 0.86, r0],
        [-hw * 0.98, r0 + s * 0.35],
        [-hw, r0 + s * 0.62],
        [-hw * 0.95, R - s * 0.12],
        [-hw * 0.82, R - s * 0.015],
        [-hw * 0.7, R],
        [hw * 0.7, R],
        [hw * 0.82, R - s * 0.015],
        [hw * 0.95, R - s * 0.12],
        [hw, r0 + s * 0.62],
        [hw * 0.98, r0 + s * 0.35],
        [hw * 0.86, r0],
      ]
    : [
        [-hw * 0.86, r0],
        [-hw, r0 + s * 0.55],
        [-hw * 0.8, R],
        [hw * 0.8, R],
        [hw, r0 + s * 0.55],
        [hw * 0.86, r0],
      ];
  return buildLatheMesh({ profile, segments });
}

function spokeOutline(innerRadius: number, outerRadius: number, innerWidth: number, outerWidth: number, skew: number): OutlinePoint[] {
  return [
    [-innerWidth / 2, innerRadius],
    [innerWidth / 2, innerRadius],
    [outerWidth / 2 + skew, outerRadius],
    [-outerWidth / 2 + skew, outerRadius],
  ];
}

function buildSpokes(faceX: number, dims: WheelDimensions, count: number, innerWidth: number, outerWidth: number, skew: number, depth: number): MeshData[] {
  const meshes: MeshData[] = [];
  for (let k = 0; k < count; k += 1) {
    const angle = (k / count) * Math.PI * 2;
    const frame = createSurfaceFrame([faceX - depth, 0, 0], [1, 0, 0], [0, Math.cos(angle), Math.sin(angle)]);
    meshes.push(
      buildExtrudedOutlineMesh({
        outline: spokeOutline(dims.rimRadius * 0.26, dims.rimRadius * 0.92, innerWidth, outerWidth, skew),
        frame,
        depth,
      }),
    );
  }
  return meshes;
}

function buildLugNuts(faceX: number, dims: WheelDimensions, count: number): MeshData[] {
  const nutSize = Math.max(0.014, dims.rimRadius * 0.09);
  const meshes: MeshData[] = [];
  for (let k = 0; k < count; k += 1) {
    const angle = (k / count) * Math.PI * 2 + Math.PI / count;
    const radius = dims.rimRadius * 0.17;
    const frame = createSurfaceFrame([faceX, radius * Math.cos(angle), radius * Math.sin(angle)], [1, 0, 0], [0, 1, 0]);
    meshes.push(buildExtrudedOutlineMesh({ outline: ellipseOutline(nutSize, nutSize, 6), frame, depth: 0.012 }));
  }
  return meshes;
}

/** Ventilated disc + hat, behind the spokes; spins with the wheel. */
function buildBrakeDiscMesh(dims: WheelDimensions, faceX: number, segments: number): MeshData {
  const r = dims.rimRadius;
  const x0 = faceX - 0.05;
  const x1 = x0 - 0.024;
  return buildLatheMesh({ profile: [[x1, r * 0.28], [x1, r * 0.8], [x0, r * 0.8], [x0, r * 0.36], [x0 + 0.03, r * 0.3], [x0 + 0.03, 0]], segments });
}

/** Caliper clamped on the upper rear of the disc; steers with the wheel but never spins. */
function buildCaliperMesh(dims: WheelDimensions, faceX: number): MeshData {
  const r = dims.rimRadius;
  const x0 = faceX - 0.05 + 0.014;
  const x1 = x0 - 0.052;
  // Clockwise rectangle in (x, r); angle range on the rear-upper quadrant (from +Y toward -Z).
  return buildLatheMesh({
    profile: [[x1, r * 0.66], [x1, r * 0.9], [x0, r * 0.9], [x0, r * 0.66], [x1, r * 0.66]],
    segments: 6,
    startAngle: -Math.PI * 0.62,
    endAngle: -Math.PI * 0.32,
  });
}

/** Rim facing +X (vehicle left side); the right side mirrors it. */
function buildRimMesh(context: BuildContext, dims: WheelDimensions, segments: number): MeshData {
  const style = readString(context.parameters, 'wheels.rimStyle');
  const r = dims.rimRadius;
  const hw = dims.tireWidth / 2;
  const lipX = hw * 0.5;
  // Concave rims: spokes, hub and dish sit behind the lip by up to 45 mm.
  const faceX = lipX - readNumber(context.parameters, 'wheels.rimDepth') * 0.045;
  const pieces: MeshData[] = [];
  // Barrel seen through the spokes: walked toward -x so it faces the axle.
  pieces.push(buildLatheMesh({ profile: [[faceX, r * 0.98], [-hw * 0.82, r * 0.98]], segments }));
  // Outer lip facing +x, then the inner barrel wall down to the recessed face.
  pieces.push(
    buildLatheMesh({ profile: [[lipX, r * 1.05], [lipX + 0.01, r * 1.0], [lipX + 0.01, r * 0.93], [lipX, r * 0.9], [faceX, r * 0.86]], segments }),
  );

  const dish = (depthAtCenter: number): MeshData =>
    buildLatheMesh({
      profile: [
        [faceX, r * 0.88],
        [faceX - 0.02, r * 0.62],
        [faceX - depthAtCenter, r * 0.36],
        [faceX - depthAtCenter + 0.012, r * 0.24],
        [faceX - depthAtCenter + 0.016, 0],
      ],
      segments,
    });

  const spokeDepth = 0.028;
  switch (style) {
    case 'steel-plain':
      pieces.push(dish(0.04));
      break;
    case 'steel-hubcap':
      pieces.push(
        buildLatheMesh({
          profile: [
            [faceX + 0.006, r * 0.9],
            [faceX + 0.02, r * 0.7],
            [faceX + 0.016, r * 0.55],
            [faceX + 0.028, r * 0.42],
            [faceX + 0.034, r * 0.12],
            [faceX + 0.036, 0],
          ],
          segments,
        }),
      );
      break;
    case 'five-spoke':
      pieces.push(...buildSpokes(faceX, dims, 5, r * 0.32, r * 0.42, 0, spokeDepth));
      break;
    case 'multi-spoke':
      pieces.push(...buildSpokes(faceX, dims, readNumber(context.parameters, 'wheels.spokeCount'), r * 0.12, r * 0.16, 0, spokeDepth));
      break;
    case 'mesh': {
      const count = readNumber(context.parameters, 'wheels.spokeCount');
      pieces.push(...buildSpokes(faceX, dims, count, r * 0.08, r * 0.08, r * 0.22, spokeDepth));
      pieces.push(...buildSpokes(faceX - 0.004, dims, count, r * 0.08, r * 0.08, -r * 0.22, spokeDepth));
      break;
    }
    default:
      throw new Error(`Unknown rim style "${style}".`);
  }

  if (style !== 'steel-plain' && style !== 'steel-hubcap') {
    // Hub disc behind the spokes plus a center cap.
    pieces.push(buildLatheMesh({ profile: [[faceX - spokeDepth, r * 0.3], [faceX - 0.004, r * 0.27], [faceX + 0.004, r * 0.1], [faceX + 0.006, 0]], segments }));
  }
  if (context.lod === 0 && style !== 'steel-hubcap') {
    const hubFaceX = style === 'steel-plain' ? faceX - 0.04 + 0.014 : faceX + 0.002;
    pieces.push(...buildLugNuts(hubFaceX, dims, readNumber(context.parameters, 'wheels.boltCount')));
  }
  return mergeMeshes(pieces);
}

function rimMaterial(context: BuildContext, textureSeed: number) {
  const finish = readString(context.parameters, 'wheels.rimFinish');
  if (finish === 'chrome') return createMaterial(context, { preset: 'chrome', textureSeed, agingScale: 0.4 });
  if (finish === 'machined') return createMaterial(context, { preset: 'aluminum-machined', textureSeed, agingScale: 0.4 });
  return createMaterial(context, { preset: 'steel-painted', textureSeed, color: readString(context.parameters, 'wheels.rimColor'), agingScale: 0.6 });
}

export function buildWheelSet(context: BuildContext, axles: readonly AxleSocket[]): ModuleBuildOutput {
  const dims = computeWheelDimensions(context.parameters);
  const segments = resolveSegments(context, 48, 8);
  const faceX = dims.tireWidth / 4 - readNumber(context.parameters, 'wheels.rimDepth') * 0.045;
  const tireLeft = buildTireMesh(dims, segments, context.lod < 2);
  const rimLeft = buildRimMesh(context, dims, segments);
  const brakeLeft = buildBrakeDiscMesh(dims, faceX, resolveSegments(context, 32, 8));
  const caliperLeft = buildCaliperMesh(dims, faceX);
  const tireRight = mirrorMeshX(tireLeft);
  const rimRight = mirrorMeshX(rimLeft);
  const brakeRight = mirrorMeshX(brakeLeft);
  const caliperRight = mirrorMeshX(caliperLeft);
  const showBrakes = context.lod < 2;
  const seed = (component: string): number => deriveComponentSeed(context, WHEEL_SET_MODULE_ID, WHEEL_SET_MODULE_VERSION, component);
  const tireMaterial = createMaterial(context, {
    preset: 'rubber-tire',
    textureSeed: seed('tire'),
    variant: `${readString(context.parameters, 'wheels.treadPattern')}${readBoolean(context.parameters, 'wheels.whitewall') ? '|whitewall' : ''}`,
    agingScale: 0.8,
  });
  const rim = rimMaterial(context, seed('rim'));
  const disc = createMaterial(context, { preset: 'metal-dark', textureSeed: seed('disc'), agingScale: 1 });
  const caliper = createMaterial(context, { preset: 'steel-painted', textureSeed: seed('caliper'), color: readString(context.parameters, 'wheels.caliperColor'), agingScale: 0.5 });

  const parts: AddPartInput[] = [];
  const pivots: NamedPivot[] = [];
  const contacts: VectorTuple[] = [];
  for (const axle of axles) {
    const sides: readonly ('left' | 'right' | 'center')[] = axle.halfTrack > 0 ? ['left', 'right'] : ['center'];
    for (const side of sides) {
      const x = side === 'left' ? axle.halfTrack : side === 'right' ? -axle.halfTrack : 0;
      const origin: VectorTuple = [x, dims.tireRadius, axle.positionZ];
      const baseId = `wheel.${axle.id}.${side}`;
      const mirrored = side === 'right';
      const sideLabel = side === 'left' ? 'esquerda' : side === 'right' ? 'direita' : 'central';
      const axleLabel = axle.id === 'front' ? 'dianteira' : axle.id === 'rear' ? 'traseira' : axle.id;
      parts.push({
        partId: `${baseId}.tire`, label: `Pneu ${axleLabel} ${sideLabel}`, ownerModule: WHEEL_SET_MODULE_ID,
        tags: ['wheel', 'tire'], materialSlot: 'tire', material: tireMaterial,
        mesh: mirrored ? tireRight : tireLeft, position: origin,
      });
      parts.push({
        partId: `${baseId}.rim`, label: `Aro ${axleLabel} ${sideLabel}`, ownerModule: WHEEL_SET_MODULE_ID,
        tags: ['wheel', 'rim'], materialSlot: 'rim', material: rim,
        mesh: mirrored ? rimRight : rimLeft, position: origin,
      });
      const spinParts = [`${baseId}.tire`, `${baseId}.rim`];
      const steerParts = [...spinParts];
      if (showBrakes) {
        parts.push({
          partId: `${baseId}.disc`, label: `Disco de freio ${axleLabel} ${sideLabel}`, ownerModule: WHEEL_SET_MODULE_ID,
          tags: ['wheel', 'brake'], materialSlot: 'brake-disc', material: disc, mesh: mirrored ? brakeRight : brakeLeft, position: origin,
        });
        parts.push({
          partId: `${baseId}.caliper`, label: `Pinça ${axleLabel} ${sideLabel}`, ownerModule: WHEEL_SET_MODULE_ID,
          tags: ['wheel', 'brake'], materialSlot: 'caliper', material: caliper, mesh: mirrored ? caliperRight : caliperLeft, position: origin,
        });
        spinParts.push(`${baseId}.disc`);
        steerParts.push(`${baseId}.disc`, `${baseId}.caliper`);
      }
      const steerId = axle.steerable ? `${baseId}.steer` : null;
      if (steerId) {
        // shortcut: steer axis passes through the hub center, not a real kingpin with caster/KPI.
        pivots.push({
          id: steerId, label: `Esterço ${axleLabel} ${sideLabel}`, parentPivotId: null, kind: 'rotation', role: 'wheel-steer',
          ownerModule: WHEEL_SET_MODULE_ID, origin, axis: [0, 1, 0], limits: [-axle.maxSteerDegrees, axle.maxSteerDegrees], partIds: steerParts,
        });
      }
      // Continuous rotation: ±360° marks "no end stop". Spin nests inside steer so both animate independently.
      pivots.push({
        id: `${baseId}.spin`, label: `Giro ${axleLabel} ${sideLabel}`, parentPivotId: steerId, kind: 'rotation', role: 'wheel-spin',
        ownerModule: WHEEL_SET_MODULE_ID, origin, axis: [1, 0, 0], limits: [-360, 360], partIds: spinParts,
      });
      contacts.push([x, 0, axle.positionZ]);
    }
  }
  return { parts, pivots, lightChannels: [], occupiedSocketIds: axles.map((axle) => axle.id), groundContacts: contacts };
}
