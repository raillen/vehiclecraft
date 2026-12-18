// Body hardware of ground.car: door moldings, cladding, wheel liners, roof cap, rails and exterior accents.
import { buildInnerShell, mergeMeshes, mirrorMeshX, rotateMeshEulerXYZ, translateMesh } from '../../../../core/geometry/mesh-math';
import type { MeshData } from '../../../../model/assets/contract';
import type { CarLayout, DoorSpan } from '../../../../model/families/ground/car';
import { buildLatheMesh, buildVerticalLatheMesh } from '../../../shared/lathe';
import { buildStationLoftMesh, type LoftStation, type ProfilePoint } from '../../../shared/loft';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, roundedRectOutline } from '../../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';
import {
  cabinSection,
  cabinTopAt,
  greenhouseSideX,
  halfWidthAt,
  lowerTopAt,
  ROOF_CROWN,
  ROOF_CROWN_SEGMENTS,
  roofFilletRadii,
} from '../sections';
import { isClassicEra } from '../../../../model/families/ground/car/archetypes';

/**
 * Era-driven or user-selected side door moldings (frisos laterais) mounted directly on each door so they swing open cleanly with the door!
 */
export function buildDoorMolding(
  layout: CarLayout,
  door: DoorSpan,
  flare: number,
  moldingStyle = 'era-default',
): { readonly trim: MeshData | null; readonly bright: MeshData | null } {
  if (moldingStyle === 'none') return { trim: null, bright: null };
  const z0 = door.zRear + 0.025;
  const z1 = door.zFront - 0.025;
  const steps = 4;
  const effectiveMode =
    moldingStyle === 'black-rub'
      ? 'eighties'
      : moldingStyle === 'sport-blade'
        ? 'modern'
        : moldingStyle === 'chrome-spear'
          ? 'chrome-spear'
          : layout.era === 'sixties'
            ? 'chrome-spear'
            : layout.era;
  const yMolding =
    effectiveMode === 'eighties'
      ? layout.yFloor + 0.255
      : effectiveMode === 'nineties'
        ? layout.yFloor + 0.235
        : effectiveMode === 'two-thousands' || effectiveMode === 'chrome-spear'
          ? layout.yFloor + 0.21
          : layout.yFloor + 0.175;

  const frames: SweepFrame[] = [];
  for (let k = 0; k <= steps; k += 1) {
    const t = k / steps;
    const z = z0 + (z1 - z0) * t;
    const xSurface = halfWidthAt(layout, z, flare) - 0.007;
    frames.push({ point: [door.side * xSurface, yMolding, z], outward: [door.side, 0, 0], up: [0, 1, 0] });
  }

  if (effectiveMode === 'chrome-spear') {
    const trim = buildPathSweepMesh({
      frames,
      profile: [[-0.004, -0.011], [0.008, -0.009], [0.008, 0.009], [-0.004, 0.011]],
      capEnds: true,
    });
    const bright = buildPathSweepMesh({
      frames,
      profile: [[0.006, -0.008], [0.015, -0.006], [0.015, 0.006], [0.006, 0.008]],
      capEnds: true,
    });
    return { trim, bright };
  }
  if (effectiveMode === 'eighties') {
    const trim = buildPathSweepMesh({
      frames,
      profile: [[-0.004, -0.022], [0.013, -0.019], [0.014, 0.019], [-0.004, 0.022]],
      capEnds: true,
    });
    const bright =
      moldingStyle === 'black-rub'
        ? null
        : buildPathSweepMesh({
            frames,
            profile: [[0.01, -0.005], [0.016, -0.004], [0.016, 0.004], [0.01, 0.005]],
            capEnds: true,
          });
    return { trim, bright };
  }
  if (effectiveMode === 'modern') {
    const trim = buildPathSweepMesh({
      frames,
      profile: [[-0.004, -0.016], [0.011, -0.012], [0.014, 0.006], [0.004, 0.014], [-0.004, 0.014]],
      capEnds: true,
    });
    const bright = buildPathSweepMesh({
      frames,
      profile: [[0.006, 0.006], [0.015, 0.008], [0.014, 0.014], [0.004, 0.014]],
      capEnds: true,
    });
    return { trim, bright };
  }
  const trim = buildPathSweepMesh({
    frames,
    profile: [[-0.004, -0.015], [0.009, -0.011], [0.011, 0.002], [0.008, 0.012], [-0.004, 0.015]],
    capEnds: true,
  });
  const bright =
    layout.era === 'two-thousands'
      ? buildPathSweepMesh({
          frames,
          profile: [[0.007, 0.004], [0.012, 0.006], [0.011, 0.011], [0.005, 0.011]],
          capEnds: true,
        })
      : null;
  return { trim, bright };
}

/** Black plastic cladding: contoured rockers along the sill and arched moldings around each wheel arch. */
export function buildCladding(layout: CarLayout, flare: number, style: string, segments: number): MeshData | null {
  if (style === 'none') return null;
  const pieces: MeshData[] = [];
  for (const side of [1, -1] as const) {
    const rockerFrames: SweepFrame[] = [];
    const from = layout.zRearAxle + layout.archRadius + 0.01;
    const to = layout.zFrontAxle - layout.archRadius - 0.01;
    for (let k = 0; k <= 5; k += 1) {
      const z = from + ((to - from) * k) / 5;
      rockerFrames.push({ point: [side * (halfWidthAt(layout, z, flare) - 0.022), layout.yFloor + 0.06, z], outward: [side, 0, 0], up: [0, 1, 0] });
    }
    pieces.push(buildPathSweepMesh({ frames: rockerFrames, profile: [[0, -0.05], [0.026, -0.044], [0.028, 0.036], [0, 0.05]], capEnds: true }));
    if (style !== 'full') continue;
    for (const axle of [layout.zFrontAxle, layout.zRearAxle]) {
      const radius = layout.archRadius + 0.004;
      const frames: SweepFrame[] = [];
      for (let k = 0; k <= segments; k += 1) {
        const phi = -Math.PI / 2 + (k / segments) * Math.PI;
        const z = axle + radius * Math.sin(phi);
        const y = layout.wheel.tireRadius + radius * Math.cos(phi);
        frames.push({ point: [side * (halfWidthAt(layout, z, flare) - 0.004), y, z], outward: [side, 0, 0], up: [0, Math.cos(phi), Math.sin(phi)] });
      }
      pieces.push(buildPathSweepMesh({ frames, profile: [[0, -0.004], [0.024, 0.0], [0.02, 0.055], [0, 0.06]], capEnds: true }));
    }
  }
  return mergeMeshes(pieces);
}

/** Dark wheel-well liners: sealed half-cylinder barrel + inner bulkhead disk so zero daylight leaks behind tires. */
export function buildWheelLiners(layout: CarLayout, segments: number): MeshData {
  const inner = Math.max(0.18, Math.min(layout.wheelInnerFaceX - 0.14, layout.halfWidth - 0.34));
  const outer = layout.halfWidth - 0.008;
  const radius = layout.archRadius + 0.014;
  const barrel = buildLatheMesh({ profile: [[outer, radius], [inner, radius], [inner, 0.01]], segments, startAngle: -Math.PI / 2, endAngle: Math.PI / 2 });
  // Its back faces too: the barrel reaches inboard of the bay and cargo tubs, and from an open hood or trunk its
  // culled back showed the tire and the floor through the liner.
  const left = mergeMeshes([barrel, buildInnerShell(barrel, 0.004)]);
  const both = mergeMeshes([left, mirrorMeshX(left)]);
  const y = layout.wheel.tireRadius;
  return mergeMeshes([translateMesh(both, 0, y, layout.zFrontAxle), translateMesh(both, 0, y, layout.zRearAxle)]);
}

/** Crowned two-tone roof cap matching the exact curved longitudinal & lateral roof camber. */
export function buildRoofCap(layout: CarLayout, tumblehome: number, crownSegments = ROOF_CROWN_SEGMENTS): MeshData {
  const { front: rF, rear: rR } = roofFilletRadii(layout);
  const z0 = layout.zRoofRear + Math.max(0.05, rR * 0.55);
  const z1 = layout.zRoofFront - Math.max(0.05, rF * 0.55);
  // Dense stations: 5 linear ones let the greenhouse below poke through the chords (up to 3 mm) near the fillets.
  const count = Math.max(8, Math.ceil((z1 - z0) / 0.04));
  const stations: LoftStation[] = Array.from({ length: count + 1 }, (_, i) => {
    const z = z0 + ((z1 - z0) * i) / count;
    // From the end of the cant-rail arc (the last of its 3 points) to the center: the same crown samples as the roof under it.
    const sec = cabinSection(layout, tumblehome, cabinTopAt(layout, z) + 0.004, 2, undefined, 0, crownSegments);
    return { z, points: sec.slice(1 + 2) as ProfilePoint[] };
  });
  return buildStationLoftMesh({ stations, uScaleMeters: 2 });
}

export function buildRoofRails(layout: CarLayout, tumblehome: number, lod: 0 | 1 | 2 = 0): MeshData {
  const x = greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerWidth - 0.02;
  const front = layout.zRoofFront - 0.12;
  const rear = layout.zRoofRear + 0.12;
  const mid = (rear + front) / 2;
  const yAt = (z: number): number => cabinTopAt(layout, z) - ROOF_CROWN * 0.85;
  // Short roofs (a pickup cab is 0,45 m minimum) leave no room for the inner pair of frames: they would cross the
  // middle one and fold the sweep, so the rail keeps only its three main frames.
  const frames: SweepFrame[] =
    lod === 2 || front - rear < 0.3
      ? [
          { point: [x, yAt(rear) + 0.036, rear], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(mid) + 0.05, mid], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(front) + 0.036, front], outward: [1, 0, 0], up: [0, 1, 0] },
        ]
      : [
          { point: [x, yAt(rear) + 0.02, rear], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(rear + 0.12) + 0.046, rear + 0.12], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(mid) + 0.05, mid], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(front - 0.12) + 0.046, front - 0.12], outward: [1, 0, 0], up: [0, 1, 0] },
          { point: [x, yAt(front) + 0.02, front], outward: [1, 0, 0], up: [0, 1, 0] },
        ];
  const rail = buildPathSweepMesh({ frames, profile: roundedRectOutline(0.028, 0.022, 0.009, lod === 2 ? 0 : 2), capEnds: true });
  const footZs = lod === 2 ? [front - 0.06, rear + 0.06] : [front - 0.04, mid, rear + 0.04];
  const feet = footZs.map((z) => {
    const footFrame = createSurfaceFrame([x - 0.015, yAt(z) + 0.02, z], [1, 0, 0], [0, 1, 0]);
    return buildExtrudedOutlineMesh({ outline: [[-0.036, -0.022], [0.036, -0.022], [0.024, 0.022], [-0.024, 0.022]], frame: footFrame, depth: 0.03, includeBack: true });
  });
  const left = mergeMeshes([rail, ...feet]);
  return mergeMeshes([left, mirrorMeshX(left)]);
}

/** Multi-piece parked windshield wipers + era-driven antenna (80s whip mast, 90s/00s bee-sting, modern shark-fin). */
export function buildExteriorAccents(layout: CarLayout, tumblehome: number, roofType = 'hardtop'): MeshData {
  const pieces: MeshData[] = [];
  const cowlY = layout.yBelt + 0.015;
  const cowlZ = layout.zCowl - 0.018;
  const halfSpan = greenhouseSideX(layout, tumblehome, layout.yBelt) - layout.roofCornerWidth - 0.06;
  // Twin 2-piece windshield wipers: pivot cap + arm + separate angled rubber wiper blade
  for (const offset of [0.06, -halfSpan * 0.72]) {
    const bladeLen = Math.min(0.45, halfSpan * 0.84);
    const pivot = translateMesh(buildVerticalLatheMesh([[0, 0.014], [0.014, 0.014], [0.018, 0.007], [0.018, 0.001]], 8), offset, cowlY, cowlZ);
    const arm = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [bladeLen * 0.56, 0.008, 0.012]), 0.14, -0.06, 0.08);
    const blade = rotateMeshEulerXYZ(buildBoxMesh([0, 0, 0], [bladeLen, 0.011, 0.008]), 0.2, -0.05, 0.07);
    pieces.push(
      pivot,
      translateMesh(arm, offset + bladeLen * 0.26, cowlY + 0.008, cowlZ - 0.002),
      translateMesh(blade, offset + bladeLen * 0.44, cowlY + 0.012, cowlZ - 0.014),
    );
  }
  // Era-driven antenna (roof antennas only on hardtop roofs so convertibles never have a floating antenna)
  const roofSpan = layout.zRoofFront - layout.zRoofRear;
  const hasHardRoof = roofType === 'hardtop';
  // 60s cars left the factory without a radio mast (Beetle, Mini, Opala); the 80s whip is the first factory antenna.
  const hasAntenna = layout.era !== 'sixties';
  if (hasAntenna && isClassicEra(layout.era)) {
    // Classic slender upright whip mast mounted on the front cowl right fender corner
    const mastX = -(layout.halfWidth - layout.greenhouseInset - 0.04);
    const mastZ = layout.zCowl + 0.08;
    const mastY = lowerTopAt(layout, mastZ);
    const mast = buildVerticalLatheMesh(
      [[0, 0.012], [0.016, 0.01], [0.02, 0.004], [0.46, 0.003], [0.468, 0.006], [0.474, 0.001]],
      8,
    );
    pieces.push(translateMesh(rotateMeshEulerXYZ(mast, -0.18, 0, 0), mastX, mastY - 0.004, mastZ));
  } else if (hasAntenna && hasHardRoof && roofSpan > 0.4 && (layout.era === 'nineties' || layout.era === 'two-thousands')) {
    // Raked 42° rear bee-sting roof antenna with teardrop pod base
    const antZ = layout.zRoofRear + Math.min(0.2, roofSpan * 0.18);
    const antY = cabinTopAt(layout, antZ) - 0.002;
    const baseFrame = createSurfaceFrame([-0.014, antY, antZ], [1, 0, 0], [0, 1, 0]);
    pieces.push(buildExtrudedOutlineMesh({ outline: [[-0.036, 0], [0.036, 0], [0.022, 0.018], [-0.028, 0.014]], frame: baseFrame, depth: 0.028, includeBack: true }));
    const whip = buildVerticalLatheMesh([[0, 0.005], [0.24, 0.003], [0.244, 0.001]], 6);
    pieces.push(translateMesh(rotateMeshEulerXYZ(whip, -0.72, 0, 0), 0, antY + 0.012, antZ - 0.01));
  } else if (hasAntenna && hasHardRoof && roofSpan > 0.4) {
    // Modern sculpted aerodynamic shark-fin antenna
    const finZ = layout.zRoofRear + Math.min(0.22, roofSpan * 0.2);
    const finY = cabinTopAt(layout, finZ) - 0.002;
    const finFrames: SweepFrame[] = [
      { point: [0, finY, finZ + 0.088], outward: [1, 0, 0], up: [0, 1, 0] },
      { point: [0, finY + 0.006, finZ + 0.02], outward: [1, 0, 0], up: [0, 1, 0] },
      { point: [0, finY + 0.014, finZ - 0.05], outward: [1, 0, 0], up: [0, 1, 0] },
      { point: [0, finY + 0.008, finZ - 0.082], outward: [1, 0, 0], up: [0, 1, 0] },
    ];
    pieces.push(
      buildPathSweepMesh({
        frames: finFrames,
        profile: [[-0.016, 0], [0.016, 0], [0.006, 0.048], [0, 0.056], [-0.006, 0.048]],
        capEnds: true,
      }),
    );
  }
  return mergeMeshes(pieces);
}
