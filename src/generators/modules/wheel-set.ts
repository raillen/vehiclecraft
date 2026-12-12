// Geometry of capability module `wheel-set` v7 (docs/vehicles/modules/wheel-set.md).
// Each wheel = tire + rim + ventilated brake disc + caliper, with node origin at the hub center (= spin/steer pivot).
import { mergeMeshes, mirrorMeshX } from '../../core/geometry/mesh-math';
import type { MeshData, NamedPivot, VectorTuple } from '../../model/assets/contract';
import { readBoolean, readNumber, readString } from '../../model/assets/parameter-schema';
import {
  computeWheelDimensions,
  wheelOutboardShift,
  WHEEL_SET_MODULE_ID,
  WHEEL_SET_MODULE_VERSION,
  type AxleSocket,
  type TireSet,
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

/** Half the distance between the rim flanges' inner faces, as a share of the tire half-width (175 mm tire on a 5J rim ≈ 0.73). */
const BEAD_X_RATIO = 0.72;
/** Flange outer-lip thickness along x (the stepped lip of `buildRimMesh`). */
const FLANGE_THICKNESS = 0.012;

/**
 * Where the tire bead rests on the rim: x of each flange's inner face and radius of its top edge.
 * Tire and rim both read it, so the sidewall starts exactly on the flange edge and no gap shows from any angle.
 */
function rimSeat(dims: WheelDimensions): { readonly beadX: number; readonly flangeTop: number } {
  return {
    beadX: (dims.tireWidth / 2) * BEAD_X_RATIO,
    // Capped at 40 % of the sidewall so a very low profile still leaves rubber above the flange.
    flangeTop: dims.rimRadius + Math.min(dims.rimRadius * 0.045, dims.sidewallHeight * 0.4),
  };
}

/** Rewrites the UV `v` of a lathe mesh, one value per profile point (the lathe lays its vertices ring by ring). */
function setProfileV(mesh: MeshData, vs: readonly number[]): MeshData {
  const uvs = new Float32Array(mesh.uvs);
  const ringSize = uvs.length / 2 / vs.length;
  vs.forEach((v, i) => {
    for (let j = 0; j < ringSize; j += 1) uvs[(i * ringSize + j) * 2 + 1] = v;
  });
  return { ...mesh, uvs };
}

/** Texture bands of `rubber-tread` (texture-recipes.ts): sidewall v 0–0.28, tread 0.28–0.72, mirrored sidewall 0.72–1. */
const SIDEWALL_V = 0.28;

/**
 * Closed tire: the visible sidewall/tread (UV v spans only this part, as the tread texture expects) plus a hidden liner between the beads.
 * LOD0: bead seated on the flange, rim-protector flare, bulged sidewall, rounded shoulder, flat tread (street gets 4 circumferential grooves).
 */
function buildTireMesh(dims: WheelDimensions, segments: number, lod: number, treadPattern: string): MeshData {
  const hw = dims.tireWidth / 2;
  const s = dims.sidewallHeight;
  const R = dims.tireRadius;
  const { beadX, flangeTop } = rimSeat(dims);
  const u = R - flangeTop;
  // Clockwise in (x right, r up): left bead on the flange edge, up the sidewall to the tread edge (the last point).
  const left: LatheProfilePoint[] =
    lod === 0
      ? [
          [-beadX, flangeTop],
          [-hw * 0.94, flangeTop + u * 0.16],
          [-hw, flangeTop + u * 0.5],
          [-hw * 0.985, R - s * 0.2],
          [-hw * 0.9, R - s * 0.07],
          [-hw * 0.78, R - s * 0.015],
          [-hw * 0.68, R],
        ]
      : lod === 1
        ? [
            [-beadX, flangeTop],
            [-hw * 0.93, flangeTop + u * 0.22],
            [-hw, flangeTop + u * 0.6],
            [-hw * 0.93, R - s * 0.14],
            [-hw * 0.8, R - s * 0.02],
            [-hw * 0.68, R],
          ]
        : [[-beadX, flangeTop], [-hw, flangeTop + u * 0.55], [-hw * 0.78, R]];
  // Cumulative length along the sidewall: the texture's v runs with it, so the whitewall bands keep their place.
  const arc: number[] = [0];
  for (let i = 1; i < left.length; i += 1) {
    const [x0, r0] = left[i - 1] ?? [0, 0];
    const [x1, r1] = left[i] ?? [0, 0];
    arc.push((arc[i - 1] ?? 0) + Math.hypot(x1 - x0, r1 - r0));
  }
  const arcTotal = arc[arc.length - 1] ?? 1;
  const treadEdge = -(left[left.length - 1]?.[0] ?? 0);
  const treadV = (x: number): number => 0.5 + ((0.5 - SIDEWALL_V) * x) / treadEdge;
  // Street grooves: trapezoids at the texture's groove positions (v 0.37 / 0.46 / 0.54 / 0.63).
  const tread: LatheProfilePoint[] = [];
  if (lod === 0 && treadPattern === 'street') {
    const half = hw * 0.04;
    const depth = Math.min(0.0045, s * 0.05);
    for (const v of [0.37, 0.46, 0.54, 0.63]) {
      const c = ((v - 0.5) * treadEdge) / (0.5 - SIDEWALL_V);
      tread.push([c - half, R], [c - half * 0.55, R - depth], [c + half * 0.55, R - depth], [c + half, R]);
    }
  }
  const right = left.map(([x, radius]): LatheProfilePoint => [-x, radius]).reverse();
  const profile = [...left, ...tread, ...right];
  const vs = [
    ...arc.map((a) => (SIDEWALL_V * a) / arcTotal),
    ...tread.map(([x]) => treadV(x)),
    ...arc.map((a) => 1 - (SIDEWALL_V * a) / arcTotal).reverse(),
  ];
  const sidewalls = setProfileV(buildLatheMesh({ profile, segments }), vs);
  // Inner face of the tire (faces the axis): closes the torus so it cannot be seen through; hidden behind the rim barrel.
  const liner = buildLatheMesh({ profile: [[beadX, flangeTop], [-beadX, flangeTop]], segments });
  return mergeMeshes([sidewalls, liner]);
}

/** Barrel radius (inner drum) and where the spokes end, as shares of the rim radius: the spokes end past the barrel so they fuse into it. */
const BARREL_RATIO = 0.94;
const SPOKE_END_RATIO = 0.96;

/** `flare` > 1 widens the outer foot (last 16 % of the blade, LOD0 only) so the blade grows into the rim instead of butting against it. */
function spokeOutline(innerRadius: number, outerRadius: number, innerWidth: number, outerWidth: number, skew: number, flare: number): OutlinePoint[] {
  if (flare <= 1) {
    return [
      [-innerWidth / 2, innerRadius],
      [innerWidth / 2, innerRadius],
      [outerWidth / 2 + skew, outerRadius],
      [-outerWidth / 2 + skew, outerRadius],
    ];
  }
  const t = 0.84;
  const width = innerWidth + (outerWidth - innerWidth) * t;
  const radial = innerRadius + (outerRadius - innerRadius) * t;
  const lateral = skew * t;
  return [
    [-innerWidth / 2, innerRadius],
    [innerWidth / 2, innerRadius],
    [width / 2 + lateral, radial],
    [(outerWidth / 2) * flare + skew, outerRadius],
    [-(outerWidth / 2) * flare + skew, outerRadius],
    [-width / 2 + lateral, radial],
  ];
}

function buildSpokes(
  faceX: number,
  dims: WheelDimensions,
  count: number,
  innerRadiusRatio: number,
  outerRadiusRatio: number,
  innerWidth: number,
  outerWidth: number,
  skew: number,
  depth: number,
  angleOffset = 0,
  flare = 1,
): MeshData[] {
  const meshes: MeshData[] = [];
  for (let k = 0; k < count; k += 1) {
    const angle = angleOffset + (k / count) * Math.PI * 2;
    const frame = createSurfaceFrame([faceX - depth, 0, 0], [1, 0, 0], [0, Math.cos(angle), Math.sin(angle)]);
    meshes.push(
      buildExtrudedOutlineMesh({
        outline: spokeOutline(dims.rimRadius * innerRadiusRatio, dims.rimRadius * outerRadiusRatio, innerWidth, outerWidth, skew, flare),
        frame,
        depth,
      }),
    );
  }
  return meshes;
}

/** Lug nuts on a bolt circle of 0.18 r around the hub axis; `baseX` is the x of their base, sunk slightly into the surface they sit on. */
function buildLugNuts(baseX: number, dims: WheelDimensions, count: number): MeshData[] {
  const nutSize = Math.max(0.015, dims.rimRadius * 0.09);
  const radius = dims.rimRadius * 0.18;
  const meshes: MeshData[] = [];
  for (let k = 0; k < count; k += 1) {
    const angle = (k / count) * Math.PI * 2 + Math.PI / count;
    const frame = createSurfaceFrame([baseX, radius * Math.cos(angle), radius * Math.sin(angle)], [1, 0, 0], [0, 1, 0]);
    meshes.push(buildExtrudedOutlineMesh({ outline: ellipseOutline(nutSize, nutSize, 6), frame, depth: 0.016 }));
  }
  return meshes;
}

/** Rotor outer radius as a fraction of the rim radius: real rotors are ~68–72 % of the rim (dossier B.3). */
const DISC_RADIUS_RATIO = 0.68;

/** Ventilated disc + hat, behind the spokes; spins with the wheel. */
function buildBrakeDiscMesh(dims: WheelDimensions, faceX: number, segments: number): MeshData {
  const r = dims.rimRadius;
  const x0 = faceX - 0.048;
  const x1 = x0 - 0.024;
  return buildLatheMesh({
    profile: [
      [x1, r * 0.28],
      [x1, r * DISC_RADIUS_RATIO],
      [x0, r * DISC_RADIUS_RATIO],
      [x0, r * 0.36],
      [x0 + 0.028, r * 0.31],
      [x0 + 0.028, 0],
    ],
    segments,
  });
}

/** Sculpted caliper clamped on the upper rear of the disc; steers with the wheel but never spins. */
function buildCaliperMesh(dims: WheelDimensions, faceX: number): MeshData {
  const r = dims.rimRadius;
  const x0 = faceX - 0.048 + 0.016;
  const x1 = x0 - 0.054;
  // Clamps the rotor edge: from 18 % of the rim radius inside the rotor to 7 % beyond it.
  const inner = r * (DISC_RADIUS_RATIO - 0.18);
  const outer = r * (DISC_RADIUS_RATIO + 0.07);
  return buildLatheMesh({
    profile: [
      [x1, inner],
      [x1, outer],
      [x0, outer],
      [x0 + 0.005, r * DISC_RADIUS_RATIO],
      [x0, inner],
      [x1, inner],
    ],
    segments: 6,
    startAngle: -Math.PI * 0.64,
    endAngle: -Math.PI * 0.3,
  });
}

/** Rim facing +X (vehicle left side); the right side mirrors it. */
function buildRimMesh(context: BuildContext, dims: WheelDimensions, segments: number): MeshData {
  // Sized from the tire width: a staggered rear set gets a wider rim and lip automatically.
  const style = readString(context.parameters, 'wheels.rimStyle');
  const r = dims.rimRadius;
  // The flanges hold the tire bead: the outer lip's top-inner edge and the inboard flange's edge are the tire's start points.
  const { beadX: lipX, flangeTop } = rimSeat(dims);
  // Concave rims: spokes, hub and dish sit behind the outer stepped lip.
  const faceX = lipX - readNumber(context.parameters, 'wheels.rimDepth') * 0.048;
  const barrelR = r * BARREL_RATIO;
  const inboardX = -lipX - FLANGE_THICKNESS;
  const flare = context.lod === 0 ? 1.35 : 1;
  const pieces: MeshData[] = [];

  // Thin machined outer lip stepping down into the barrel. The profile must keep walking inboard (x never turns back):
  // on a flat face (rimDepth ~ 0) `faceX + 0.004` would pass the lip's `lipX - 0.002` and fold the step.
  const stepX = Math.min(faceX + 0.004, lipX - 0.004);
  if (context.lod < 2) {
    pieces.push(
      buildLatheMesh({
        profile: [
          [lipX, flangeTop],
          [lipX + 0.006, Math.min(r * 1.018, flangeTop)],
          [lipX + 0.0085, r * 0.995],
          [lipX + 0.0085, r * 0.97],
          [lipX + 0.0025, r * 0.948],
          [stepX, barrelR],
          [inboardX, barrelR],
        ],
        segments,
      }),
    );
    // Own mesh: smoothing the short steep flange face into the long barrel would flip its normals (GEOM_WINDING_MISMATCH).
    pieces.push(buildLatheMesh({ profile: [[inboardX, barrelR], [-lipX, flangeTop]], segments }));
  } else {
    // LOD2: lip and barrel in one lathe, the barrel a single cone down to the inboard flange.
    pieces.push(
      buildLatheMesh({
        profile: [[lipX, flangeTop], [lipX + 0.0085, r * 0.99], [lipX + 0.0085, r * 0.968], [stepX, barrelR], [-lipX, flangeTop]],
        segments,
      }),
    );
  }

  const dish = (depthAtCenter: number): MeshData =>
    buildLatheMesh({
      profile: [
        [faceX - 0.002, r * 0.955],
        [faceX - 0.014, r * 0.72],
        [faceX - 0.022, r * 0.56],
        [faceX - depthAtCenter, r * 0.36],
        [faceX - depthAtCenter + 0.014, r * 0.25],
        [faceX - depthAtCenter + 0.018, 0],
      ],
      segments,
    });

  const spokeDepth = 0.026;
  // Hub reference plane: the deep-dish star sits 24 mm deeper than the others.
  const hubX = style === 'deep-dish' ? faceX - 0.024 : faceX;
  switch (style) {
    case 'steel-plain':
      pieces.push(dish(0.044));
      if (context.lod === 0) {
        // Stamped perimeter vent ribs around the steelie face + a small centre cap over the dish floor (nuts ring it)
        pieces.push(...buildSpokes(faceX - 0.006, dims, 8, 0.5, 0.82, r * 0.14, r * 0.18, 0, 0.012));
        const c = faceX - 0.044 + 0.018;
        pieces.push(buildLatheMesh({ profile: [[c - 0.003, r * 0.12], [c + 0.007, r * 0.08], [c + 0.01, 0]], segments }));
      }
      break;
    case 'steel-hubcap': {
      // Sculpted OEM wheel cover: recessed dish + outer bezel ring + 7 radial sculptural spokes + domed center cap.
      // On a narrow tire with a flat face the 28 mm dome would stand past the sidewall: its rise shrinks to leave 2 mm of rubber.
      const rise = Math.max(0, Math.min(1, (dims.tireWidth / 2 - 0.002 - faceX) / 0.028));
      pieces.push(
        buildLatheMesh({
          profile: [
            [faceX - 0.004, r * 0.955],
            [faceX + 0.016 * rise, r * 0.86],
            [faceX + 0.006 * rise, r * 0.72],
            [faceX + 0.002 * rise, r * 0.38],
            [faceX + 0.02 * rise, r * 0.3],
            [faceX + 0.026 * rise, r * 0.12],
            [faceX + 0.028 * rise, 0],
          ],
          segments,
        }),
      );
      pieces.push(...buildSpokes(faceX + 0.02 * rise, dims, 7, 0.28, 0.9, r * 0.16, r * 0.2, 0, 0.014));
      break;
    }
    case 'five-spoke':
      // Sculpted sport 5-spoke alloy: beveled primary blades + subtle raised center spine
      pieces.push(...buildSpokes(faceX, dims, 5, 0.27, SPOKE_END_RATIO, r * 0.22, r * 0.32, 0, spokeDepth, 0, flare));
      pieces.push(...buildSpokes(faceX + 0.005, dims, 5, 0.28, 0.89, r * 0.1, r * 0.14, 0, 0.012));
      break;
    case 'split-spoke':
      // Twin-blade 5x2 split-spoke performance wheel
      pieces.push(...buildSpokes(faceX, dims, 5, 0.27, SPOKE_END_RATIO, r * 0.085, r * 0.11, r * 0.12, spokeDepth, -0.09));
      pieces.push(...buildSpokes(faceX, dims, 5, 0.27, SPOKE_END_RATIO, r * 0.085, r * 0.11, -r * 0.12, spokeDepth, 0.09));
      break;
    case 'deep-dish': {
      // Deep stepped tuner barrel lip + recessed 6-spoke JDM star face (NFS / Juiced style)
      const recessedX = faceX - 0.024;
      pieces.push(
        buildLatheMesh({
          profile: [
            [lipX - 0.004, r * 0.965],
            [recessedX + 0.006, r * 0.86],
            [recessedX - 0.006, r * 0.8],
          ],
          segments,
        }),
      );
      pieces.push(...buildSpokes(recessedX, dims, 6, 0.27, 0.86, r * 0.18, r * 0.24, 0, spokeDepth, 0, flare));
      break;
    }
    case 'eight-spoke':
      // Minilite-style: eight broad spokes widening toward the rim, windows about as wide as the spokes.
      pieces.push(...buildSpokes(faceX, dims, 8, 0.3, SPOKE_END_RATIO, r * 0.2, r * 0.36, 0, spokeDepth, 0, flare));
      break;
    case 'multi-spoke': {
      const count = readNumber(context.parameters, 'wheels.spokeCount');
      // Sleek tapered turbine/multi-spoke alloy blades
      pieces.push(...buildSpokes(faceX, dims, count, 0.27, SPOKE_END_RATIO, r * 0.1, r * 0.13, r * 0.06, spokeDepth, 0, flare));
      break;
    }
    case 'mesh': {
      const baseCount = readNumber(context.parameters, 'wheels.spokeCount');
      const count = context.lod === 2 ? Math.min(6, baseCount) : baseCount;
      // Cross-laced Y-spoke motorsport mesh
      pieces.push(...buildSpokes(faceX, dims, count, 0.28, SPOKE_END_RATIO, r * 0.075, r * 0.085, r * 0.2, spokeDepth));
      pieces.push(...buildSpokes(faceX - 0.003, dims, count, 0.28, SPOKE_END_RATIO, r * 0.075, r * 0.085, -r * 0.2, spokeDepth));
      break;
    }
    case 'aero-turbofan':
      // Rally / Group-C aerodynamic turbofan disc with perimeter cooling vanes
      pieces.push(
        buildLatheMesh({
          profile: [
            [faceX + 0.002, r * 0.955],
            [faceX + 0.012, r * 0.88],
            [faceX + 0.016, r * 0.72],
            [faceX + 0.014, r * 0.34],
            [faceX - 0.004, r * 0.26],
            [faceX + 0.012, r * 0.14],
            [faceX + 0.014, 0],
          ],
          segments,
        }),
      );
      pieces.push(...buildSpokes(faceX + 0.018, dims, 12, 0.64, 0.92, r * 0.055, r * 0.075, r * 0.05, 0.012));
      break;
    case 'wire-classic': {
      const baseCount = Math.max(8, readNumber(context.parameters, 'wheels.spokeCount'));
      const count = context.lod === 0 ? baseCount * 2 : context.lod === 1 ? baseCount : 8;
      // Multi-laced classic wire wheel + knock-off spinner hub for vintage and pioneer cars
      pieces.push(...buildSpokes(faceX, dims, count, 0.27, SPOKE_END_RATIO, r * 0.036, r * 0.036, r * 0.16, spokeDepth * 0.65));
      if (context.lod < 2) {
        pieces.push(...buildSpokes(faceX - 0.012, dims, count, 0.27, SPOKE_END_RATIO, r * 0.036, r * 0.036, -r * 0.16, spokeDepth * 0.65));
      }
      break;
    }
    default:
      throw new Error(`Unknown rim style "${style}".`);
  }

  if (style !== 'steel-plain' && style !== 'steel-hubcap') {
    if (context.lod === 0) {
      // Hub: a collar that swallows the spoke roots, then a recessed lug bowl with a raised centre cap (two lathes: the turn between them is too sharp to smooth).
      pieces.push(buildLatheMesh({ profile: [[hubX - 0.024, r * 0.33], [hubX + 0.004, r * 0.3], [hubX + 0.004, r * 0.26]], segments }));
      pieces.push(
        buildLatheMesh({
          profile: [
            [hubX + 0.004, r * 0.26],
            [hubX - 0.008, r * 0.22],
            [hubX - 0.01, r * 0.15],
            [hubX + 0.002, r * 0.12],
            [hubX + 0.012, r * 0.07],
            [hubX + 0.016, 0],
          ],
          segments,
        }),
      );
    } else {
      // Sculpted recessed lug bowl + raised center emblem cap
      pieces.push(
        buildLatheMesh({
          profile: [
            [hubX - spokeDepth, r * 0.32],
            [hubX - 0.006, r * 0.29],
            [hubX - 0.012, r * 0.14],
            [hubX + 0.006, r * 0.12],
            [hubX + 0.01, 0],
          ],
          segments,
        }),
      );
    }
  }
  if (context.lod === 0 && style !== 'steel-hubcap') {
    // Nut bases sit 1–2 mm below the surface they stand on (the bowl floor, or the steelie dish floor at 0.18 r).
    const nutBaseX = style === 'steel-plain' ? faceX - 0.031 : hubX - 0.01;
    pieces.push(...buildLugNuts(nutBaseX, dims, readNumber(context.parameters, 'wheels.boltCount')));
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
  const segments = resolveSegments(context, 48, 8);
  const depthShift = readNumber(context.parameters, 'wheels.rimDepth') * 0.048;
  const showBrakes = context.lod < 2;
  /** Left-side meshes per tire set; the right side mirrors them. Built once per set actually used. */
  interface WheelMeshes { readonly dims: WheelDimensions; readonly left: readonly MeshData[]; readonly right: readonly MeshData[] }
  const meshSets = new Map<TireSet, WheelMeshes>();
  const meshesFor = (tireSet: TireSet): WheelMeshes => {
    const cached = meshSets.get(tireSet);
    if (cached) return cached;
    const dims = computeWheelDimensions(context.parameters, tireSet);
    const faceX = rimSeat(dims).beadX - depthShift;
    const left = [
      buildTireMesh(dims, segments, context.lod, readString(context.parameters, 'wheels.treadPattern')),
      buildRimMesh(context, dims, segments),
      buildBrakeDiscMesh(dims, faceX, resolveSegments(context, 32, 8)),
      buildCaliperMesh(dims, faceX),
    ];
    const built = { dims, left, right: left.map(mirrorMeshX) };
    meshSets.set(tireSet, built);
    return built;
  };
  const outboard = wheelOutboardShift(context.parameters);
  const seed = (component: string): number => deriveComponentSeed(context, WHEEL_SET_MODULE_ID, WHEEL_SET_MODULE_VERSION, component);
  const tireMaterial = createMaterial(context, {
    preset: 'rubber-tire',
    textureSeed: seed('tire'),
    variant: `${readString(context.parameters, 'wheels.treadPattern')}${readBoolean(context.parameters, 'wheels.whitewall') ? '|whitewall' : ''}`,
    agingScale: 0.8,
  });
  const rim = rimMaterial(context, seed('rim'));
  const disc = createMaterial(context, { preset: 'metal-dark', textureSeed: seed('disc'), agingScale: 1, variant: 'cast-iron' });
  const caliper = createMaterial(context, { preset: 'steel-painted', textureSeed: seed('caliper'), color: readString(context.parameters, 'wheels.caliperColor'), agingScale: 0.5 });

  const parts: AddPartInput[] = [];
  const pivots: NamedPivot[] = [];
  const contacts: VectorTuple[] = [];
  for (const axle of axles) {
    const sides: readonly ('left' | 'right' | 'center')[] = axle.halfTrack > 0 ? ['left', 'right'] : ['center'];
    const { dims, left, right } = meshesFor(axle.tireSet ?? 'front');
    const [tireLeft, rimLeft, brakeLeft, caliperLeft] = left;
    const [tireRight, rimRight, brakeRight, caliperRight] = right;
    if (!tireLeft || !rimLeft || !brakeLeft || !caliperLeft || !tireRight || !rimRight || !brakeRight || !caliperRight) throw new Error('wheel meshes missing');
    for (const side of sides) {
      // A centered wheel has no outboard side, so the offset does not move it.
      const track = axle.halfTrack + outboard;
      const x = side === 'left' ? track : side === 'right' ? -track : 0;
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
