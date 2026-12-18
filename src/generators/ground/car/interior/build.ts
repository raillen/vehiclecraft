// Sculpted multi-material interior of ground.car: dashboard, console, steering wheel, trim, engine bay and cargo bay.
import type { MeshData } from '../../../../model/assets/contract';
import { mergeMeshes, mirrorMeshX, rotateMeshEulerXYZ, translateMesh } from '../../../../core/geometry/mesh-math';
import { STEERING_WHEEL_ABOVE_BELT, WHEEL_TUB_CABIN_CLEARANCE, type CarLayout } from '../../../../model/families/ground/car';
import { buildVerticalLatheMesh, type LatheProfilePoint } from '../../../shared/lathe';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, ellipseOutline, roundedRectOutline, type OutlinePoint } from '../../../shared/panel';
import { normalizePolygon } from '../../../shared/polygon';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';
import {
  bumperTopY,
  cabinTopAt,
  greenhouseSideX,
  halfWidthAt,
  innerShoulderTopY,
  innerShoulderX,
  lowerTopAt,
  minSkinHalfWidth,
  rearPortalHalfWidth,
  ROOF_CROWN,
  skinHalfWidthAt,
  skinTopAt,
  underbodyRiseAt,
  roofCornerHeights,
  windshieldZAt,
} from '../sections';
import { computeFascia } from '../details';
import type { InteriorMeshes } from './types';
import { buildContouredInnerApron, sampleApronZ, buildOutboardFloorPair, buildWheelHouseTub } from './floor-wells';
import { knobAlongZ } from './dash';
import { steeringRim } from './steering';
import { isClassicEra } from '../../../../model/families/ground/car/archetypes';

/** Height (m) of the rearview mirror's stalk foot above the mirror center, and how far the mirror sits behind the glass line there, so the foot (16 mm radius) stays inside. */
const MIRROR_STALK_TOP = 0.09;
const MIRROR_STALK_INSET = 0.045;
/** Front-to-back size (m) of a sun visor. */
const VISOR_CHORD = 0.115;
/** The dashboard's underside sits this far (m) below the belt line; the kick panels end there. */
const DASH_UNDERSIDE_DROP = 0.14;
/** Kick panel (m): thickness, how far its edge stays behind the outer skin, how far it runs into the wheel-house wall, and the heights that follow the curved side. */
const KICK_PANEL_DEPTH = 0.022;
const KICK_PANEL_SKIN_GAP = 0.014;
const KICK_PANEL_WALL_OVERLAP = 0.012;
const KICK_PANEL_HEIGHT_STEPS = 6;

export function buildInterior(layout: CarLayout, tumblehome: number, segments: number, lod: 0 | 1 | 2, roofType = 'hardtop'): InteriorMeshes {
  const detailed = lod === 0;
  const medium = lod <= 1;
  const isOpenCockpit = roofType === 'open-cockpit';
  const isOpenConvertible = roofType === 'convertible-open';
  const floorY = layout.yFloor + 0.1;
  const inner = layout.halfWidth - 0.08;
  const cabinRear = layout.bed ? layout.zCabinRearBase + 0.03 : layout.zTail + 0.038;
  const dashHalf = greenhouseSideX(layout, tumblehome, layout.yBelt) - 0.035;
  const dashBaseZ = layout.zCowl - 0.03;
  const driverX = isOpenCockpit && layout.noseShape === 'aero-formula' ? 0 : dashHalf * 0.5;
  const isModern = layout.era === 'modern';
  const isClassic80s = isClassicEra(layout.era);
  const accentPieces: MeshData[] = [];
  const screenPieces: MeshData[] = [];

  // ---- Contoured carpet floor pan (notched cleanly around front & rear wheel arches!) + front floor mats ----
  const wheelTubFloorHalf = Math.max(0.22, layout.wheelInnerFaceX - WHEEL_TUB_CABIN_CLEARANCE);
  const archFloorClear = layout.archRadius + 0.018;
  const wideZRear = Math.max(cabinRear, layout.zRearAxle + archFloorClear);
  const wideZFront = Math.min(layout.zCowl - 0.01, layout.zFrontAxle - archFloorClear);
  const rearPocketZEnd = Math.min(layout.zCowl - 0.01, layout.zRearAxle - archFloorClear);
  // Behind the rear axle a diffuser or ramp lifts the underbody (ADR-14): the load floor steps up over it, like the
  // raised boot floor of a real car.
  const riseZ = Math.min(layout.zRearAxle, layout.zCowl - 0.2);
  const tailRise = underbodyRiseAt(layout, cabinRear);
  const pocketFloor = (zRear: number, zEnd: number, y: number): MeshData[] =>
    zRear >= zEnd ? [] : buildOutboardFloorPair(zRear, zEnd, y, 0.022, wheelTubFloorHalf, (z) => skinHalfWidthAt(layout, z, y - 0.011) - 0.012);
  const carpetPieces: MeshData[] = [];
  if (tailRise > 0.004 && riseZ - cabinRear > 0.1) {
    const count = detailed ? 6 : 3;
    // Center floor from the rear axle forward…
    carpetPieces.push(buildBoxMesh([0, floorY, (riseZ + layout.zCowl) / 2], [wheelTubFloorHalf * 2, 0.022, Math.max(0.05, layout.zCowl - riseZ - 0.01)]));
    carpetPieces.push(...pocketFloor(riseZ, rearPocketZEnd, floorY));
    // …and the trunk/cargo floor behind it, stepped so each flat segment clears the highest underbody point under it.
    for (let k = 0; k < count; k += 1) {
      const zRear = cabinRear + ((riseZ - cabinRear) * k) / count;
      const zFront = cabinRear + ((riseZ - cabinRear) * (k + 1)) / count;
      const y = floorY + underbodyRiseAt(layout, zRear);
      carpetPieces.push(buildBoxMesh([0, y, (zRear + zFront) / 2], [wheelTubFloorHalf * 2, 0.022, zFront - zRear]));
      carpetPieces.push(...pocketFloor(zRear, Math.min(zFront, rearPocketZEnd), y));
    }
  } else {
    // Continuous full-length center/trunk floor strictly between left & right inner wheel-house bulkheads
    carpetPieces.push(buildBoxMesh([0, floorY, (cabinRear + layout.zCowl) / 2], [wheelTubFloorHalf * 2, 0.022, Math.max(0.2, layout.zCowl - cabinRear - 0.01)]));
    // Outboard trunk/cargo floor pockets behind the rear wheel arch (seals rear trunk floor corners 100%)
    carpetPieces.push(...pocketFloor(cabinRear, rearPocketZEnd, floorY));
  }
  if (wideZFront - wideZRear > 0.05) {
    // Full-width cabin footwell floor strictly between front & rear wheel arches
    carpetPieces.push(
      buildBoxMesh([0, floorY, (wideZRear + wideZFront) / 2], [inner * 2, 0.022, wideZFront - wideZRear]),
      ...buildOutboardFloorPair(wideZRear, wideZFront, floorY, 0.022, wheelTubFloorHalf, (z) => skinHalfWidthAt(layout, z, floorY - 0.011) - 0.012),
    );
  }
  if (detailed) {
    const matZ = dashBaseZ - 0.42;
    for (const side of [1, -1] as const) {
      const matFrame = createSurfaceFrame([side * driverX, floorY + 0.012, matZ], [0, 1, 0], [0, 0, 1]);
      carpetPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.42, 0.52, 0.045, 2), frame: matFrame, depth: 0.008 }));
    }
  }

  // ---- Multi-tier sculpted automotive dashboard ----
  const upperPadProfile = normalizePolygon(
    (isClassic80s
      ? [
          [dashBaseZ, layout.yBelt + 0.018],
          [dashBaseZ - 0.32, layout.yBelt + 0.026],
          [dashBaseZ - 0.37, layout.yBelt - 0.01],
          [dashBaseZ - 0.36, layout.yBelt - 0.115],
          [dashBaseZ - 0.06, layout.yBelt - 0.135],
        ]
      : isModern
        ? [
            [dashBaseZ, layout.yBelt + 0.012],
            [dashBaseZ - 0.24, layout.yBelt + 0.038],
            [dashBaseZ - 0.36, layout.yBelt + 0.022],
            [dashBaseZ - 0.4, layout.yBelt - 0.038],
            [dashBaseZ - 0.35, layout.yBelt - 0.105],
            [dashBaseZ - 0.28, layout.yBelt - 0.128],
            [dashBaseZ - 0.06, layout.yBelt - 0.138],
          ]
        : [
            [dashBaseZ, layout.yBelt + 0.016],
            [dashBaseZ - 0.22, layout.yBelt + 0.042],
            [dashBaseZ - 0.35, layout.yBelt + 0.026],
            [dashBaseZ - 0.39, layout.yBelt - 0.042],
            [dashBaseZ - 0.33, layout.yBelt - 0.118],
            [dashBaseZ - 0.06, layout.yBelt - 0.138],
          ]
    ).map(([z, y]) => [-(z ?? 0), y ?? 0] as const),
  ) as OutlinePoint[];
  const dashFrame = createSurfaceFrame([-dashHalf, 0, 0], [1, 0, 0], [0, 1, 0]);
  const upperDash = buildExtrudedOutlineMesh({ outline: upperPadProfile, frame: dashFrame, depth: dashHalf * 2, includeBack: true });

  // Sculpted lower knee bolster & contoured glovebox face (recessed cleanly for legroom)
  const lowerProfile = normalizePolygon(
    [
      [dashBaseZ - 0.05, layout.yBelt - 0.132],
      [dashBaseZ - 0.31, layout.yBelt - 0.12],
      [dashBaseZ - 0.33, layout.yBelt - 0.21],
      [dashBaseZ - 0.24, layout.yBelt - 0.275],
      [dashBaseZ - 0.05, layout.yBelt - 0.275],
    ].map(([z, y]) => [-(z ?? 0), y ?? 0] as const),
  ) as OutlinePoint[];
  // With a low belt line the front bottom corner reaches the wheel house, so the bolster ends at its wall.
  const isBolsterInsideArch = lowerProfile.some(([reversedZ, y]) => Math.hypot(y - layout.wheel.tireRadius, -reversedZ - layout.zFrontAxle) < layout.archRadius);
  const lowerDashHalf = isBolsterInsideArch ? Math.min(dashHalf - 0.03, wheelTubFloorHalf) : dashHalf - 0.03;
  const lowerDash = buildExtrudedOutlineMesh({
    outline: lowerProfile,
    frame: createSurfaceFrame([-lowerDashHalf, 0, 0], [1, 0, 0], [0, 1, 0]),
    depth: lowerDashHalf * 2,
    includeBack: true,
  });

  // Horizontal brushed aluminum decorative dash spear across passenger & center fascia
  const dashSpearY = layout.yBelt - 0.068;
  const dashSpearZ = dashBaseZ - 0.392;
  const dashSpearFrame = createSurfaceFrame([0, dashSpearY, dashSpearZ], [0, 0, -1], [0, 1, 0]);
  accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(dashHalf * 1.88, 0.016, 0.006, 1), frame: dashSpearFrame, depth: 0.012 }));
  // Passenger glovebox chrome latch handle
  const gloveHandleFrame = createSurfaceFrame([-driverX * 0.72, layout.yBelt - 0.158, dashBaseZ - 0.334], [0, 0, -1], [0, 1, 0]);
  accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.085, 0.016, 0.005, 1), frame: gloveHandleFrame, depth: 0.008 }));

  // ---- Era-driven driver instrument binnacle + dials / digital cockpit ----
  const binnacleProfile = normalizePolygon(
    (isClassic80s
      ? [
          [dashBaseZ - 0.1, layout.yBelt + 0.024],
          [dashBaseZ - 0.35, layout.yBelt + 0.115],
          [dashBaseZ - 0.4, layout.yBelt + 0.112],
          [dashBaseZ - 0.41, layout.yBelt + 0.015],
          [dashBaseZ - 0.1, layout.yBelt + 0.01],
        ]
      : [
          [dashBaseZ - 0.12, layout.yBelt + 0.028],
          [dashBaseZ - 0.28, layout.yBelt + 0.102],
          [dashBaseZ - 0.38, layout.yBelt + 0.095],
          [dashBaseZ - 0.415, layout.yBelt + 0.02],
          [dashBaseZ - 0.12, layout.yBelt + 0.012],
        ]
    ).map(([z, y]) => [-(z ?? 0), y ?? 0] as const),
  ) as OutlinePoint[];
  const binnacleW = isModern ? 0.38 : 0.35;
  const binnacle = buildExtrudedOutlineMesh({
    outline: binnacleProfile,
    frame: createSurfaceFrame([driverX - binnacleW / 2, 0, 0], [1, 0, 0], [0, 1, 0]),
    depth: binnacleW,
    includeBack: true,
  });

  const dashPieces: MeshData[] = [upperDash, lowerDash, binnacle];

  if (isModern) {
    // Modern dual widescreen digital cockpit + sleek floating widescreen infotainment display
    const clusterFrame = createSurfaceFrame([driverX, layout.yBelt + 0.052, dashBaseZ - 0.385], [0, 0.14, -0.99], [0, 1, 0]);
    screenPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.32, 0.082, 0.012, 2), frame: clusterFrame, depth: 0.007 }));
    const infotainY = layout.yBelt + 0.072;
    const infotainZ = dashBaseZ - 0.39;
    const infoBezelFrame = createSurfaceFrame([0, infotainY, infotainZ], [0, 0.14, -0.99], [0, 1, 0]);
    dashPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.29, 0.148, 0.016, 2), frame: infoBezelFrame, depth: 0.018 }));
    const infoScreenFrame = createSurfaceFrame([0, infotainY, infotainZ - 0.016], [0, 0.14, -0.99], [0, 1, 0]);
    screenPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.268, 0.128, 0.01, 2), frame: infoScreenFrame, depth: 0.005 }));
    // Sleek brushed metallic bezel frame below infotainment
    accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.285, 0.01, 0.004, 1), frame: createSurfaceFrame([0, infotainY - 0.078, infotainZ - 0.008], [0, 0.14, -0.99], [0, 1, 0]), depth: 0.008 }));
  } else {
    // Twin recessed circular analog tachometer & speedometer dials with metallic bezel rings
    const dialY = layout.yBelt + 0.052;
    const dialZ = dashBaseZ - 0.375;
    for (const dx of [-0.078, 0.078]) {
      const dialFrame = createSurfaceFrame([driverX + dx, dialY, dialZ], [0, 0.15, -0.988], [0, 1, 0]);
      screenPieces.push(buildExtrudedOutlineMesh({ outline: ellipseOutline(0.092, 0.092, detailed ? 14 : 10), frame: dialFrame, depth: 0.005 }));
      // Metallic dial bezel ring proud around each gauge
      const ringFrame = createSurfaceFrame([driverX + dx, dialY, dialZ - 0.003], [0, 0.15, -0.988], [0, 1, 0]);
      accentPieces.push(buildExtrudedOutlineMesh({ outline: ellipseOutline(0.104, 0.104, detailed ? 14 : 10), frame: ringFrame, depth: 0.006 }));
    }
    // Center integrated radio / climate display recessed in the center stack
    const radioY = layout.yBelt - 0.025;
    const radioZ = dashBaseZ - 0.398;
    const radioFrame = createSurfaceFrame([0, radioY, radioZ], [0, 0.12, -0.99], [0, 1, 0]);
    screenPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.165, 0.064, 0.008, 1), frame: radioFrame, depth: 0.006 }));
  }

  // ---- Sculpted center waterfall stack + 4 contoured HVAC vents + rotary climate knobs ----
  const stackFrames: SweepFrame[] = [
    { point: [0, layout.yBelt - 0.01, dashBaseZ - 0.36], outward: [1, 0, 0], up: [0, 0, -1] },
    { point: [0, layout.yBelt - 0.15, dashBaseZ - 0.39], outward: [1, 0, 0], up: [0, 0, -1] },
    { point: [0, layout.yBelt - 0.28, dashBaseZ - 0.35], outward: [1, 0, 0], up: [0, 0, -1] },
  ];
  dashPieces.push(
    buildPathSweepMesh({
      frames: stackFrames,
      profile: [[-0.125, -0.04], [0.125, -0.04], [0.112, 0.035], [-0.112, 0.035]],
      capEnds: true,
    }),
  );
  // 3 metallic rotary HVAC climate control dials on center stack
  if (detailed) {
    const knobY = layout.yBelt - 0.14;
    const knobZ = dashBaseZ - 0.415;
    for (const kx of [-0.062, 0, 0.062]) {
      accentPieces.push(translateMesh(knobAlongZ(0.017, 0.02, 10), kx, knobY, knobZ));
    }
  }
  // 4 contoured HVAC air vents (2 outboard + 2 center) with metallic surround trim
  if (medium) {
    const ventCoords: readonly [number, number, number][] = [
      [dashHalf - 0.09, layout.yBelt - 0.038, dashBaseZ - 0.392],
      [-(dashHalf - 0.09), layout.yBelt - 0.038, dashBaseZ - 0.392],
      [0.058, layout.yBelt - 0.032, dashBaseZ - 0.398],
      [-0.058, layout.yBelt - 0.032, dashBaseZ - 0.398],
    ];
    for (const [vx, vy, vz] of ventCoords) {
      const vf = createSurfaceFrame([vx, vy, vz], [0, 0, -1], [0, 1, 0]);
      dashPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.088, 0.044, 0.012, detailed ? 2 : 1), frame: vf, depth: 0.014 }));
      if (detailed) {
        accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.094, 0.05, 0.014, 1), frame: vf, depth: 0.005 }));
      }
    }
  }

  // ---- Contoured center console tunnel with knee bolsters, cupholders, pleated shifter boot & padded armrest ----
  const consoleRearZ = Math.max(cabinRear + 0.34, layout.zBPillar + 0.02);
  const consoleFrontZ = dashBaseZ - 0.33;
  const consoleLen = Math.max(0.36, consoleFrontZ - consoleRearZ);
  const consoleH = Math.max(0.18, layout.yBelt - floorY - 0.23);
  const consoleTopY = floorY + consoleH + 0.01;
  const consoleFrames: SweepFrame[] = [
    { point: [0, floorY, consoleRearZ], outward: [1, 0, 0], up: [0, 1, 0] },
    { point: [0, floorY, consoleRearZ + consoleLen * 0.45], outward: [1, 0, 0], up: [0, 1, 0] },
    { point: [0, floorY, consoleFrontZ], outward: [1, 0, 0], up: [0, 1, 0] },
  ];
  // Sculpted trapezoidal tunnel cross-section (wider at floor, gently beveled shoulders at top)
  dashPieces.push(
    buildPathSweepMesh({
      frames: consoleFrames,
      profile: [
        [-0.125, 0],
        [-0.115, consoleH * 0.78],
        [-0.095, consoleH],
        [0.095, consoleH],
        [0.115, consoleH * 0.78],
        [0.125, 0],
      ],
      capEnds: true,
    }),
  );
  // Contoured padded center armrest lid (crowned rounded profile)
  const armLen = Math.min(0.32, consoleLen * 0.42);
  const armCenterZ = consoleRearZ + armLen / 2 + 0.02;
  const armFrame = createSurfaceFrame([0, consoleTopY + 0.002, armCenterZ], [0, 1, 0], [0, 0, 1]);
  dashPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.185, armLen, 0.036, 2), frame: armFrame, depth: 0.056 }));

  // Twin recessed circular cupholder rings with brushed aluminum trim
  const cupZ = armCenterZ + armLen * 0.5 + 0.055;
  if (detailed && cupZ < consoleFrontZ - 0.14) {
    for (const cx of [-0.044, 0.044]) {
      const cf = createSurfaceFrame([cx, consoleTopY + 0.002, cupZ], [0, 1, 0], [0, 0, 1]);
      accentPieces.push(buildExtrudedOutlineMesh({ outline: ellipseOutline(0.072, 0.072, 12), frame: cf, depth: 0.007 }));
      dashPieces.push(buildExtrudedOutlineMesh({ outline: ellipseOutline(0.06, 0.06, 12), frame: cf, depth: 0.009 }));
    }
  }

  // Sculpted gear shifter assembly: metallic trim bezel + lathed pleated leather boot + ergonomic shift knob
  const shiftZ = consoleFrontZ - 0.12;
  if (medium) {
    const shiftBaseFrame = createSurfaceFrame([0, consoleTopY + 0.002, shiftZ], [0, 1, 0], [0, 0, 1]);
    accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.105, 0.12, 0.022, detailed ? 2 : 1), frame: shiftBaseFrame, depth: 0.008 }));
    const bootProfile: LatheProfilePoint[] = [
      [0, 0.044],
      [0.018, 0.038],
      [0.028, 0.032],
      [0.044, 0.026],
      [0.062, 0.014],
      [0.088, 0.01],
      [0.105, 0.024],
      [0.128, 0.026],
      [0.142, 0.018],
      [0.146, 0.001],
    ];
    const shiftAssembly = rotateMeshEulerXYZ(buildVerticalLatheMesh(bootProfile, detailed ? 14 : 8), -0.14, 0, 0);
    dashPieces.push(translateMesh(shiftAssembly, 0, consoleTopY + 0.005, shiftZ));
    if (detailed) {
      const capRing = rotateMeshEulerXYZ(buildVerticalLatheMesh([[0.138, 0.018], [0.141, 0.021], [0.147, 0.014], [0.147, 0.001]], 10), -0.14, 0, 0);
      accentPieces.push(translateMesh(capRing, 0, consoleTopY + 0.005, shiftZ));
    }
  }

  // Handbrake lever alongside shifter (classic / 90s / 00s; sleek flush electronic parking switch on modern)
  if (!isModern) {
    const hb = rotateMeshEulerXYZ(
      buildExtrudedOutlineMesh({
        outline: roundedRectOutline(0.024, 0.028, 0.009, 1),
        frame: createSurfaceFrame([0, 0, 0], [0, 0, 1], [0, 1, 0]),
        depth: 0.18,
      }),
      0.22,
      0,
      0,
    );
    dashPieces.push(translateMesh(hb, 0.068, consoleTopY + 0.022, shiftZ - 0.15));
  }

  // ---- Sculpted ergonomic steering wheel (era-driven rim, sculpted airbag pad, tapered spokes, metallic inlays, stalks) ----
  const wheelZ = dashBaseZ - 0.49;
  const wheelY = layout.yBelt + STEERING_WHEEL_ABOVE_BELT;
  // The rim top leans toward the windshield (+z) and the column, perpendicular to it, dives forward-down into the
  // dash. The old negative tilt leaned the rim toward the driver and stood the column up like a post.
  const tilt = (24 * Math.PI) / 180;
  const wheelR = isClassic80s ? 0.182 : 0.172;
  const tubeR = isClassic80s ? 0.015 : 0.019;
  // The rim is the closest object to the driver's eye: ~2× the body's radial segments (LOD0 only: LOD1/2 keep their budgets).
  const rim = rotateMeshEulerXYZ(steeringRim(wheelR, tubeR, lod === 0 ? Math.max(16, segments * 2) : segments, isModern), tilt, 0, 0);
  // Sculpted rounded trapezoidal airbag horn pad
  const padOutline: OutlinePoint[] = isClassic80s
    ? roundedRectOutline(0.14, 0.09, 0.018, 2)
    : [
        [-0.056, -0.048],
        [0.056, -0.048],
        [0.072, 0.018],
        [0.058, 0.056],
        [-0.058, 0.056],
        [-0.072, 0.018],
      ];
  const padMesh = rotateMeshEulerXYZ(
    buildExtrudedOutlineMesh({
      outline: padOutline,
      frame: createSurfaceFrame([0, 0, -0.016], [0, 0, -1], [0, 1, 0]),
      depth: 0.036,
      includeBack: true,
    }),
    tilt,
    0,
    0,
  );
  // Center steering emblem ring (brushed metal)
  const hornRing = rotateMeshEulerXYZ(
    buildExtrudedOutlineMesh({
      outline: ellipseOutline(0.042, 0.042, 12),
      frame: createSurfaceFrame([0, 0.004, -0.052], [0, 0, -1], [0, 1, 0]),
      depth: 0.006,
    }),
    tilt,
    0,
    0,
  );
  accentPieces.push(translateMesh(hornRing, driverX, wheelY, wheelZ));

  // Tapered sculpted spokes (2-spoke classic on 80s; sporty 3-spoke with metallic inlays on 90s/00s/modern)
  const wheelPieces: MeshData[] = [rim, padMesh];
  const sideSpokeOutline: OutlinePoint[] = [[0.045, -0.018], [wheelR - 0.008, -0.012], [wheelR - 0.008, 0.014], [0.045, 0.022]];
  const leftSpoke = buildExtrudedOutlineMesh({ outline: sideSpokeOutline, frame: createSurfaceFrame([0, 0, -0.01], [0, 0, 1], [0, 1, 0]), depth: 0.022, includeBack: true });
  const rightSpoke = mirrorMeshX(leftSpoke);
  wheelPieces.push(rotateMeshEulerXYZ(leftSpoke, tilt, 0, -0.08), rotateMeshEulerXYZ(rightSpoke, tilt, 0, 0.08));
  if (!isClassic80s) {
    const botSpokeOutline: OutlinePoint[] = [[-0.016, -(wheelR - 0.012)], [0.016, -(wheelR - 0.012)], [0.024, -0.042], [-0.024, -0.042]];
    const botSpoke = buildExtrudedOutlineMesh({ outline: botSpokeOutline, frame: createSurfaceFrame([0, 0, -0.01], [0, 0, 1], [0, 1, 0]), depth: 0.022, includeBack: true });
    wheelPieces.push(rotateMeshEulerXYZ(botSpoke, tilt, 0, 0));
    // Brushed satin-aluminum sport inlay on bottom spoke
    const inlay = rotateMeshEulerXYZ(
      buildExtrudedOutlineMesh({
        outline: [[-0.009, -(wheelR - 0.024)], [0.009, -(wheelR - 0.024)], [0.014, -0.054], [-0.014, -0.054]],
        frame: createSurfaceFrame([0, 0, -0.014], [0, 0, -1], [0, 1, 0]),
        depth: 0.006,
      }),
      tilt,
      0,
      0,
    );
    accentPieces.push(translateMesh(inlay, driverX, wheelY, wheelZ));
  }
  // Cylindrical steering column shroud + tapered turn-signal & wiper stalks (stalks omitted at distant LOD2)
  const columnShroud = rotateMeshEulerXYZ(
    buildVerticalLatheMesh([[0, 0.046], [0.14, 0.046], [0.26, 0.038], [0.26, 0.001]], medium ? 12 : 6),
    Math.PI / 2 + tilt,
    0,
    0,
  );
  const steeringParts: MeshData[] = [
    ...wheelPieces.map((m) => translateMesh(m, driverX, wheelY, wheelZ)),
    translateMesh(columnShroud, driverX, wheelY - 0.006, wheelZ + 0.02),
  ];
  if (medium) {
    const stalkProfile: LatheProfilePoint[] = [[0, 0.006], [0.075, 0.006], [0.115, 0.01], [0.125, 0.008], [0.125, 0.001]];
    const stalkL = rotateMeshEulerXYZ(buildVerticalLatheMesh(stalkProfile, 8), tilt, 0, -Math.PI / 2 + 0.2);
    const stalkR = rotateMeshEulerXYZ(buildVerticalLatheMesh(stalkProfile, 8), tilt, 0, Math.PI / 2 - 0.2);
    steeringParts.push(
      translateMesh(stalkL, driverX + 0.036, wheelY - 0.01, wheelZ + 0.055),
      translateMesh(stalkR, driverX - 0.036, wheelY - 0.01, wheelZ + 0.055),
    );
  }
  const steeringWheel = mergeMeshes(steeringParts);

  // ---- Cabin structural trim: firewall, interior A/B/C pillars, overhead console, rearview mirror, visors, sport pedals ----
  const trimPieces: MeshData[] = [
    buildBoxMesh([0, (floorY + layout.yBelt) / 2, layout.zCowl - 0.03], [wheelTubFloorHalf * 2, layout.yBelt - floorY, 0.022]),
  ];
  if (layout.bed) {
    trimPieces.push(buildBoxMesh([0, (floorY + layout.yBelt) / 2, layout.zCabinRearBase + 0.02], [wheelTubFloorHalf * 2, layout.yBelt - floorY, 0.024]));
  }
  // Kick panels: they close the footwell between the wheel house and the body side, where only the back of the paint is left.
  // They stand right ahead of the door's front edge and follow the curved side, so no slit opens next to the door.
  const frontDoorEdgeZ = Math.min(layout.zCowl - 0.03, ...layout.doors.map((door) => door.zFront).filter((z) => z > layout.zBPillar));
  const kickTopY = layout.yBelt - DASH_UNDERSIDE_DROP;
  const kickInnerX = wheelTubFloorHalf - KICK_PANEL_WALL_OVERLAP;
  const kickOuterEdge = Array.from({ length: KICK_PANEL_HEIGHT_STEPS + 1 }, (_, step): OutlinePoint => {
    const y = floorY + ((kickTopY - floorY) * step) / KICK_PANEL_HEIGHT_STEPS;
    return [skinHalfWidthAt(layout, frontDoorEdgeZ, y) - KICK_PANEL_SKIN_GAP, y];
  });
  if (Math.min(...kickOuterEdge.map(([x]) => x)) > wheelTubFloorHalf) {
    const kickPanel = buildExtrudedOutlineMesh({
      outline: [[kickInnerX, floorY], ...kickOuterEdge, [kickInnerX, kickTopY]],
      frame: createSurfaceFrame([0, 0, frontDoorEdgeZ], [0, 0, 1], [0, 1, 0]),
      depth: KICK_PANEL_DEPTH,
      includeBack: true,
    });
    trimPieces.push(kickPanel, mirrorMeshX(kickPanel));
  }
  // Interior A-pillar sculpted trim garnishes running along left/right windshield edges
  if (medium && !isOpenCockpit) {
    const aLowY = layout.yBelt + 0.02;
    const aHighY = cabinTopAt(layout, layout.zRoofFront) - ROOF_CROWN - 0.03;
    for (const side of [1, -1] as const) {
      const pFrames: SweepFrame[] = [
        { point: [side * (greenhouseSideX(layout, tumblehome, aLowY) - 0.062), aLowY, layout.zCowl - 0.055], outward: [side, 0, 0], up: [0, 0, 1] },
        { point: [side * (greenhouseSideX(layout, tumblehome, aHighY - 0.045) - 0.068), aHighY - 0.045, layout.zRoofFront - 0.015], outward: [side, 0, 0], up: [0, 0, 1] },
      ];
      trimPieces.push(buildPathSweepMesh({ frames: pFrames, profile: roundedRectOutline(0.024, 0.032, 0.01, 1), capEnds: true }));
    }
  }

  // Overhead dome/map-light console + sculpted rearview mirror with ball stalk + reflective glass
  const consoleZ = layout.zRoofFront - 0.085;
  const roofFrontY = cabinTopAt(layout, consoleZ);
  const mirrorY = roofFrontY - ROOF_CROWN - 0.115;
  // An open car has no roof lining to hang the stalk from, so its foot sits on the windshield header.
  const mirrorZ = isOpenConvertible ? windshieldZAt(layout, mirrorY + MIRROR_STALK_TOP) - MIRROR_STALK_INSET : consoleZ;
  if (medium && !isOpenCockpit) {
    if (!isOpenConvertible) {
      const domeFrame = createSurfaceFrame([0, roofFrontY - ROOF_CROWN - 0.024, consoleZ - 0.055], [0, -1, 0], [0, 0, 1]);
      trimPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.145, 0.105, 0.025, detailed ? 2 : 1), frame: domeFrame, depth: 0.022 }));
    }
    const mirrorFrame = createSurfaceFrame([0, mirrorY, mirrorZ], [0, 0, -1], [0, 1, 0]);
    trimPieces.push(
      buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.205, 0.052, 0.016, detailed ? 2 : 1), frame: mirrorFrame, depth: 0.02, includeBack: true }),
      translateMesh(buildVerticalLatheMesh([[0, 0.008], [0.055, 0.007], [0.068, 0.016], [0.072, 0.001]], 6), 0, mirrorY + 0.018, mirrorZ + 0.008),
    );
    accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.19, 0.042, 0.012, 1), frame: createSurfaceFrame([0, mirrorY, mirrorZ - 0.02], [0, 0, -1], [0, 1, 0]), depth: 0.003 }));
  }

  // Contoured sun visors tucked neatly at the windshield header
  const visorHalf = Math.min(0.36, greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerWidth - 0.06);
  if (detailed && !isOpenCockpit && visorHalf > 0.18) {
    // Closed roof: tucked under the lining, behind the header. Open car: folded against the windshield, hinged at the header.
    const visorTilt = isOpenConvertible ? Math.atan2(roofCornerHeights(layout).front - layout.yBelt, layout.zCowl - layout.zRoofFront) : 0.24;
    const visorZ = isOpenConvertible ? layout.zRoofFront + (VISOR_CHORD / 2) * Math.cos(visorTilt) : layout.zRoofFront - 0.07;
    const visorY = (isOpenConvertible ? cabinTopAt(layout, visorZ) : roofFrontY) - ROOF_CROWN - 0.042;
    const visorProfile = roundedRectOutline(visorHalf * 0.78, VISOR_CHORD, 0.022, 2);
    const visorBase = rotateMeshEulerXYZ(
      buildExtrudedOutlineMesh({ outline: visorProfile, frame: createSurfaceFrame([0, 0, 0], [0, -1, 0], [0, 0, 1]), depth: 0.016, includeBack: true }),
      visorTilt,
      0,
      0,
    );
    trimPieces.push(
      translateMesh(visorBase, visorHalf * 0.52, visorY, visorZ),
      translateMesh(visorBase, -visorHalf * 0.52, visorY, visorZ),
    );
  }

  // Footwell pedals: dark pedal stalks + brushed aluminum sport pedal pads
  if (detailed) {
    for (const [px, pw, ph] of [
      [driverX - 0.078, 0.036, 0.092],
      [driverX - 0.005, 0.052, 0.068],
      [driverX + 0.072, 0.042, 0.068],
    ] as const) {
      const arm = rotateMeshEulerXYZ(buildBoxMesh([0, 0.06, 0.02], [0.012, 0.11, 0.012]), 0.25, 0, 0);
      trimPieces.push(translateMesh(arm, px, floorY + 0.125, dashBaseZ - 0.145));
      const pad = rotateMeshEulerXYZ(
        buildExtrudedOutlineMesh({ outline: roundedRectOutline(pw, ph, 0.008, 1), frame: createSurfaceFrame([0, 0, 0], [0, 0, -1], [0, 1, 0]), depth: 0.01 }),
        0.32,
        0,
        0,
      );
      accentPieces.push(translateMesh(pad, px, floorY + 0.125, dashBaseZ - 0.145));
    }
  }

  // Hatchback rear parcel shelf / luggage cover behind rear seat
  if (layout.rearOpening === 'hatch') {
    const shelfRear = layout.zTail + 0.14;
    const shelfFront = Math.min(layout.zBPillar - 0.55, layout.zRearAxle + 0.12);
    if (shelfFront - shelfRear > 0.15) {
      const shelfHalf = greenhouseSideX(layout, tumblehome, layout.yBelt) - 0.06;
      const shelfFrame = createSurfaceFrame([0, layout.yBelt - 0.042, (shelfFront + shelfRear) / 2], [0, 1, 0], [0, 0, 1]);
      trimPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(shelfHalf * 2, shelfFront - shelfRear, 0.03, 2), frame: shelfFrame, depth: 0.022 }));
    }
  }

  // ---- Complete enclosed Engine Bay + contoured fender aprons + inner front wheel-house tubs ----
  const bayBottom = layout.yFloor + 0.14;
  const bayZRear = layout.zCowl + 0.012;
  const bayZFront = Math.max(bayZRear + 0.16, layout.zNose - 0.042);
  const bayLen = Math.max(0.16, bayZFront - bayZRear);
  const bayMidZ = (bayZRear + bayZFront) / 2;
  // The radiator bulkhead spans only the gap between the headlamps (behind the grille): wider, it ran through the
  // flush lamp housings and showed as a black block between lens and reflector.
  const lampGapHalf = computeFascia(layout).grilleHalfWidth + 0.02;
  const bayFrontHalf = Math.max(0.12, Math.min(lampGapHalf, innerShoulderX(layout, bayZFront), minSkinHalfWidth(layout, bayZFront, bayBottom, lowerTopAt(layout, bayZFront) - 0.06) - 0.02));
  const bayMidHalf = Math.max(0.22, innerShoulderX(layout, bayMidZ));
  const hoodOpenHalf = Math.max(0.2, layout.halfWidth - layout.greenhouseInset - 0.028);
  // The bulkhead and the radiator slam panel reach 3 cm ahead of bayZFront, where the nose has rolled further down.
  // …and their outer corners sit under the shoulder, lower than the centerline: read the real top there too.
  const bayFrontFaceZ = Math.min(layout.zNose, bayZFront + 0.03);
  const bayFrontTopY = Math.max(bayBottom + 0.1, Math.min(innerShoulderTopY(layout, bayFrontFaceZ), skinTopAt(layout, bayFrontFaceZ, bayFrontHalf) - 0.02));
  const bayRearTopY = Math.max(bayBottom + 0.14, innerShoulderTopY(layout, bayZRear));
  const bayTop = Math.min(bayFrontTopY, bayRearTopY);

  const apronSteps = lod === 0 ? 5 : lod === 1 ? 2 : 1;
  const archClearR = layout.archRadius + 0.018;
  const archClearY = (axleZ: number, baseY: number) => (z: number): number => {
    const dz = Math.abs(z - axleZ);
    // Behind the rear axle the inner walls also stand on the raised underbody (diffuser/ramp, ADR-14).
    const floor = baseY + underbodyRiseAt(layout, z);
    if (dz >= archClearR) return floor;
    return Math.max(floor, layout.wheel.tireRadius + Math.sqrt(Math.max(0, archClearR * archClearR - dz * dz)));
  };
  const engineZs = sampleApronZ(bayZRear, bayZFront, layout.zFrontAxle, archClearR, apronSteps, detailed);
  const wheelTubInboardX = Math.max(0.24, layout.wheelInnerFaceX - 0.032);
  const tubSegs = lod === 0 ? 10 : lod === 1 ? 3 : 2;

  // The pan and the lower bulkhead reach the bowed nose: keep them inside its narrowest skin at their own height.
  let panSkin = Infinity;
  for (let k = 0; k <= 8; k += 1) panSkin = Math.min(panSkin, skinHalfWidthAt(layout, bayZRear + (bayLen * k) / 8, bayBottom - 0.02));
  const bayPanHalf = Math.max(0.2, Math.min(wheelTubInboardX, panSkin - 0.012));
  const lowBulkSkin = minSkinHalfWidth(layout, bayZFront, bayBottom - 0.04, bayBottom + 0.08) - 0.02;
  const frontBulkHalf = Math.max(0.12, Math.min(Math.abs(bayZFront - layout.zFrontAxle) < archClearR ? Math.min(wheelTubInboardX, bayFrontHalf) : bayFrontHalf, lowBulkSkin));
  const bayRearHalf = Math.max(0.22, Math.min(innerShoulderX(layout, bayZRear), minSkinHalfWidth(layout, bayZRear, bayBottom, lowerTopAt(layout, bayZRear) - 0.06) - 0.02));
  const rearArchTopY = archClearY(layout.zFrontAxle, bayBottom)(bayZRear);
  const frontArchTopY = archClearY(layout.zFrontAxle, bayBottom)(bayZFront);
  const bayRearFloorZEnd = Math.min(bayZFront, layout.zFrontAxle - archClearR);
  const bayFrontFloorZStart = Math.max(bayZRear, layout.zFrontAxle + archClearR);
  const bays: MeshData[] = [
    // Engine bay bottom pan, front radiator core bulkhead, and rear firewall bulkhead (strictly clear of front tires!)
    buildBoxMesh([0, bayBottom - 0.01, bayMidZ], [bayPanHalf * 2, 0.02, bayLen]),
    ...buildOutboardFloorPair(bayZRear, bayRearFloorZEnd, bayBottom - 0.01, 0.02, wheelTubInboardX, (z) => skinHalfWidthAt(layout, z, bayBottom - 0.02) - 0.012),
    ...buildOutboardFloorPair(bayFrontFloorZStart, bayZFront, bayBottom - 0.01, 0.02, wheelTubInboardX, (z) => skinHalfWidthAt(layout, z, bayBottom - 0.02) - 0.012),
    buildBoxMesh([0, (bayBottom + frontArchTopY) / 2, bayZFront], [frontBulkHalf * 2, Math.max(0.08, frontArchTopY - bayBottom), 0.028]),
    ...(bayFrontTopY - frontArchTopY > 0.015
      ? [buildBoxMesh([0, (frontArchTopY + bayFrontTopY) * 0.5, bayZFront], [bayFrontHalf * 2, bayFrontTopY - frontArchTopY, 0.028])]
      : []),
    buildBoxMesh([0, (bayBottom + rearArchTopY) / 2, bayZRear], [wheelTubInboardX * 2, Math.max(0.08, rearArchTopY - bayBottom), 0.026]),
    // Upper full-width rear firewall cowl beam above the front wheel-arch clearance curve (seals upper-rear engine bay corners 100%)
    ...(bayRearTopY - rearArchTopY > 0.015
      ? [buildBoxMesh([0, (rearArchTopY + bayRearTopY) * 0.5, bayZRear], [bayRearHalf * 2, bayRearTopY - rearArchTopY, 0.026])]
      : []),
    ...(medium
      ? [
          // Upper radiator core support slam panel bridging from the hood front edge forward under the nose roll
          buildBoxMesh([0, bayFrontTopY - 0.012, (Math.min(bayZFront, layout.zHoodEnd) + bayZFront) / 2], [frontBulkHalf * 2, 0.024, Math.max(0.05, bayZFront - layout.zHoodEnd + 0.06)]),
        ]
      : []),
  ];
  for (const side of [1, -1] as const) {
    // Contoured inner fender apron + top shoulder ledge arching strictly OVER the front wheel cutout!
    bays.push(
      buildContouredInnerApron(
        side,
        engineZs,
        (z) => innerShoulderX(layout, z),
        (z) => innerShoulderTopY(layout, z),
        archClearY(layout.zFrontAxle, bayBottom),
        hoodOpenHalf - 0.018,
        0.022,
        detailed,
        (z, y) => skinHalfWidthAt(layout, z, y) - 0.006,
      ),
    );
    // Hollow inner front wheel-house tub strictly INBOARD of and OVER the front tire (zero wheel occlusion!)
    const frontTub = buildWheelHouseTub(
      side,
      layout.zFrontAxle,
      layout.wheel.tireRadius,
      archClearR,
      // Down to the carpet, not to the bay pan 40 mm above it: the slot between them showed the wheel from the footwell.
      floorY,
      innerShoulderTopY(layout, layout.zFrontAxle),
      wheelTubInboardX,
      (z) => innerShoulderX(layout, z),
      // Past the firewall too: the arch reaches into the footwell of a cab-forward car, where the tire would show.
      Math.min(bayZRear, layout.zFrontAxle - archClearR),
      bayZFront,
      tubSegs,
    );
    if (frontTub) bays.push(frontTub);
  }

  // Sculpted under-hood strut towers, battery box, intake airbox & radiator core bar (visible when hood opens!)
  if (detailed && bayTop - bayBottom > 0.14 && bayLen > 0.3) {
    const strutY = bayBottom + (bayTop - bayBottom) * 0.45;
    const strutH = Math.max(0.08, (bayTop - bayBottom) * 0.68);
    const towerX = Math.max(0.24, wheelTubInboardX - 0.055);
    for (const side of [1, -1] as const) {
      const dome = buildVerticalLatheMesh(
        [[0, 0.072], [strutH * 0.8, 0.065], [strutH, 0.05], [strutH, 0.001]],
        10,
      );
      bays.push(translateMesh(dome, side * towerX, bayBottom, layout.zFrontAxle));
      accentPieces.push(
        translateMesh(buildVerticalLatheMesh([[0, 0.034], [0.01, 0.034], [0.018, 0.012], [0.018, 0.001]], 8), side * towerX, bayBottom + strutH - 0.002, layout.zFrontAxle),
      );
    }
    bays.push(
      buildBoxMesh([Math.min(towerX - 0.08, bayMidHalf * 0.5), strutY, bayMidZ + bayLen * 0.12], [0.15, 0.12, 0.19]),
      buildBoxMesh([-Math.min(towerX - 0.08, bayMidHalf * 0.5), strutY, bayMidZ - bayLen * 0.1], [0.16, 0.13, 0.21]),
    );
  }

  // ---- Complete enclosed Rear Trunk / Hatchback Cargo Bay + carpeted side walls + rear inner valence + inner rear wheel-house tubs ----
  if (!layout.bed) {
    const cargoZRear = layout.zTail + 0.034;
    const cargoZFront = Math.max(cargoZRear + 0.24, Math.min(layout.zDoorsRear + 0.04, layout.zCowl - 0.4));
    const cargoZs = sampleApronZ(cargoZRear, cargoZFront, layout.zRearAxle, archClearR, apronSteps, detailed);
    const portalHalf = rearPortalHalfWidth(layout);
    const rearBumperTop = bumperTopY(layout, -1);
    const sillTopY = rearBumperTop + 0.018;
    const rearWallHalf = Math.max(portalHalf + 0.04, Math.min(innerShoulderX(layout, cargoZRear), minSkinHalfWidth(layout, cargoZRear, floorY, lowerTopAt(layout, cargoZRear) - 0.06) - 0.02));
    const rearWallTopY = Math.max(floorY + 0.12, innerShoulderTopY(layout, cargoZRear));
    const cargoShelfInnerX = Math.max(0.18, portalHalf - 0.012);

    // Lower rear load-floor threshold sill wall behind the rear bumper (full width, zero see-through)
    const loadFloorY = floorY + underbodyRiseAt(layout, cargoZRear);
    const sillH = Math.max(0.06, sillTopY - loadFloorY);
    trimPieces.push(buildBoxMesh([0, loadFloorY + sillH * 0.5, cargoZRear], [rearWallHalf * 2, sillH, 0.028]));

    // Left & right rear corner inner valence panels directly behind the fixed outer taillamp faces
    const cornerW = Math.max(0.04, rearWallHalf - (portalHalf - 0.008));
    const cornerMidX = (portalHalf - 0.008) + cornerW * 0.5;
    const cornerH = Math.max(0.1, rearWallTopY - loadFloorY);
    for (const side of [1, -1] as const) {
      trimPieces.push(buildBoxMesh([side * cornerMidX, loadFloorY + cornerH * 0.5, cargoZRear], [cornerW, cornerH, 0.028]));
      // Contoured rear quarter cargo side walls arching strictly OVER the rear wheel cutout + top shoulder shelf!
      carpetPieces.push(
        buildContouredInnerApron(
          side,
          cargoZs,
          (z) => innerShoulderX(layout, z),
          (z) => Math.min(layout.yBelt - 0.014, innerShoulderTopY(layout, z)),
          archClearY(layout.zRearAxle, floorY),
          cargoShelfInnerX,
          0.022,
          detailed,
          (z, y) => skinHalfWidthAt(layout, z, y) - 0.006,
        ),
      );
      // Hollow carpeted inner rear wheel-house enclosure strictly INBOARD of and OVER the rear tire!
      const rearTub = buildWheelHouseTub(
        side,
        layout.zRearAxle,
        layout.wheel.tireRadius,
        archClearR,
        floorY,
        Math.min(layout.yBelt - 0.032, innerShoulderTopY(layout, layout.zRearAxle)),
        wheelTubInboardX,
        (z) => innerShoulderX(layout, z),
        cargoZRear,
        cargoZFront,
        tubSegs,
      );
      if (rearTub) carpetPieces.push(rearTub);
    }

    // Sedan trunk forward cabin bulkhead behind the rear seats so sedan trunks form a sealed compartment
    if (layout.rearOpening === 'trunk') {
      const fullHalf = Math.max(0.24, halfWidthAt(layout, layout.zCabinRearBase, 0) - 0.042);
      const bulkArchY = archClearY(layout.zRearAxle, floorY)(layout.zCabinRearBase);
      const bulkTopY = Math.max(floorY + 0.14, layout.yBelt - 0.015);
      const lowBulkHalf = Math.abs(layout.zCabinRearBase - layout.zRearAxle) < archClearR ? wheelTubInboardX : fullHalf;
      trimPieces.push(buildBoxMesh([0, (floorY + bulkArchY) * 0.5, layout.zCabinRearBase], [lowBulkHalf * 2, Math.max(0.06, bulkArchY - floorY), 0.026]));
      if (bulkTopY - bulkArchY > 0.015) {
        trimPieces.push(buildBoxMesh([0, (bulkArchY + bulkTopY) * 0.5, layout.zCabinRearBase], [fullHalf * 2, bulkTopY - bulkArchY, 0.026]));
      }
    }
  }

  return {
    carpet: mergeMeshes(carpetPieces),
    trim: mergeMeshes(trimPieces),
    dashboard: mergeMeshes(dashPieces),
    accents: mergeMeshes(accentPieces),
    screens: mergeMeshes(screenPieces),
    steeringWheel,
    bays: mergeMeshes(bays),
  };
}
