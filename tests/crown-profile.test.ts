// Transverse crown of the hood and the roof (ADR-08, emenda 5): seen from the front or from above, the camber must read as a
// curve, not as a plate with a fold. The measures read only the section polylines the lofts are built from (`lowerSection`,
// `cabinSection`) and the built body, so they say the same thing about any crown model:
//   - turn: the angle between two consecutive segments of the crown;
//   - sagitta: how far a segment's chord falls short of the curve it stands for, read from the circle through each vertex
//     triple (no reference curve, so the measure holds for whatever the generator samples);
//   - meeting: the angle between the first crown segment and the horizontal, the tangent the shoulder arc and the roof corner
//     arc end with (a kink there is the "fold" along the fender and the cant rail).
// Headless, no Three.js.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCarBody, type BodyBuild } from '../src/generators/ground/car/body';
import { resolveBodyResolution } from '../src/generators/ground/car/generate';
import { cabinSection, cabinTopAt, lowerIndices, lowerSection, rearPortalHalfWidth } from '../src/generators/ground/car/sections';
import { createBuildContext, createMaterial } from '../src/generators/shared/build-context';
import type { AssetResult } from '../src/model/assets/contract';
import { readNumber, readString } from '../src/model/assets/parameter-schema';
import { computeCarLayout, SHUT_LINE_GAP_METERS, type CarLayout } from '../src/model/families/ground/car';
import { car, DETECTOR_SCENARIOS, generateValid, PRESETS, presetRecipe } from './helpers';

const DEG = 180 / Math.PI;
/** Two consecutive crown segments turn by at most this many degrees (LOD 0). */
const TURN_LIMIT_DEGREES = 3;
/** A crown segment's chord sits within this many meters of the curve (LOD 0). */
const SAGITTA_LIMIT_METERS = 0.0005;
/**
 * The first crown segment leans at most this far from the horizontal: the shoulder arc and the roof corner arc end flat, so
 * this is the kink where the crown meets them. Measured on every scenario: hood ≤ 0,7°, roof ≤ 0,95° (the three-point crown had
 * 6,2° on the hood and 3,1° on the roof).
 */
const MEETING_LIMIT_DEGREES = 1.2;
/**
 * A pontoon body (ADR-20) sits 17 cm narrower than its fenders, so the fixed 2 cm roof crown spans a narrower roof: the
 * Beetle's first segment leans 1,45° at its factory width (1,30° when the preset was 10 cm too wide; 1,09° with integrated
 * fenders). shortcut: fixed limit, drop it when ROOF_CROWN scales with the cabin width.
 */
const PONTOON_MEETING_LIMIT_DEGREES = 1.5;
/**
 * A hatch's first segment is the painted liftgate pillar, 56 mm wide, that falls with the crown: ≤ 2,1° measured (4,7° before).
 * A wide taillamp narrows the portal, so the same 2 cm crown spans a narrower rear roof: the 205 (lamp 1,25×) leans 2,39°
 * and the Gol (1,5×) 2,88° with the teardrop taper (13/12/2026); at 1,1× both stay under 2,2°. shortcut: fixed limit,
 * drop it with the pontoon one when ROOF_CROWN scales with the crowned width.
 */
const PILLAR_LIMIT_DEGREES = 2.9;
/** Glass corners sit on the roof skin's vertices within this (meters): nothing wider than float32 noise. */
const GLASS_ON_ROOF_METERS = 0.0001;

type Point = readonly [number, number];

interface Layout {
  readonly name: string;
  readonly layout: CarLayout;
  readonly tumblehome: number;
}

const layouts: readonly Layout[] = DETECTOR_SCENARIOS.map(({ name, recipe }) => {
  const validation = car.validateRecipe(recipe);
  if (!validation.normalizedRecipe) throw new Error(`invalid scenario ${name}`);
  const parameters = validation.normalizedRecipe.parameters;
  return { name, layout: computeCarLayout(parameters), tumblehome: readNumber(parameters, 'car.tumblehomeRatio') };
});

/** The crown of a half section (edge to center) as a full-width polyline (left edge … center … right edge): the center gets both neighbors. */
const mirrored = (half: readonly Point[]): Point[] => [...half.slice(0, -1).map(([x, y]): Point => [-x, y]), ...[...half].reverse()];

/** Turning angle (degrees) at every interior vertex of a polyline. */
function turns(line: readonly Point[]): number[] {
  const out: number[] = [];
  for (let k = 1; k + 1 < line.length; k += 1) {
    const [before, at, after] = [line[k - 1], line[k], line[k + 1]] as [Point, Point, Point];
    const [a, b] = [Math.atan2(at[1] - before[1], at[0] - before[0]), Math.atan2(after[1] - at[1], after[0] - at[0])];
    out.push(Math.abs(Math.atan2(Math.sin(b - a), Math.cos(b - a))) * DEG);
  }
  return out;
}

/** Sagitta (m) of the chord between vertices k and k+1: the larger of the two osculating circles through k−1,k,k+1 and k,k+1,k+2. */
function sagittas(line: readonly Point[]): number[] {
  const dist = (p: Point, q: Point): number => Math.hypot(p[0] - q[0], p[1] - q[1]);
  const sagitta = (p: Point, q: Point, r: Point, chord: number): number => {
    const area2 = Math.abs((q[0] - p[0]) * (r[1] - p[1]) - (r[0] - p[0]) * (q[1] - p[1]));
    if (area2 < 1e-12) return 0;
    const radius = (dist(p, q) * dist(q, r) * dist(p, r)) / (2 * area2);
    return radius - Math.sqrt(Math.max(0, radius * radius - (chord * chord) / 4));
  };
  const out: number[] = [];
  for (let k = 0; k + 1 < line.length; k += 1) {
    const [p, q] = [line[k] as Point, line[k + 1] as Point];
    const before = line[k - 1];
    const after = line[k + 2];
    out.push(Math.max(before ? sagitta(before, p, q, dist(p, q)) : 0, after ? sagitta(p, q, after, dist(p, q)) : 0));
  }
  return out;
}

/** Angle (degrees) between a segment and the horizontal. */
const lean = (from: Point, to: Point): number => Math.abs(Math.atan2(to[1] - from[1], Math.abs(to[0] - from[0]))) * DEG;

const hoodHalf = (layout: CarLayout, z: number): Point[] =>
  lowerSection(layout, z, { sideBottom: layout.yFloor, arcSegments: 4, bed: false, bedTubTop: null }).slice(lowerIndices(4).greenhouseBase);

/** Hood stations: from just behind the middle of the hood (where the crown is deepest) to either end. */
const hoodZs = (layout: CarLayout): number[] => Array.from({ length: 36 }, (_, k) => layout.zCowl + ((layout.zNose - layout.zCowl) * (k + 1)) / 37);

/** Roof stations across the whole cabin, fillets included (the crown shrinks there with the roof height). */
const roofZs = (layout: CarLayout): number[] => Array.from({ length: 60 }, (_, k) => layout.zCabinRearBase + ((layout.zCowl - layout.zCabinRearBase) * (k + 1)) / 61);

/** The crown of the roof section at z (`blend` 0 = the standard section, up to 1 = the hatch's with its painted pillar). */
function roofHalf(scenario: Layout, z: number, blend: number): Point[] {
  const { layout, tumblehome } = scenario;
  const hatchHalf = rearPortalHalfWidth(layout) - SHUT_LINE_GAP_METERS;
  const section = blend > 0 ? cabinSection(layout, tumblehome, cabinTopAt(layout, z), 4, hatchHalf, blend) : cabinSection(layout, tumblehome, cabinTopAt(layout, z), 4);
  return section.slice(4 + 1);
}

describe('hood crown', () => {
  it('turns by at most 3° between segments and stays within 0,5 mm of the curve, on every scenario (LOD 0)', () => {
    const failures: string[] = [];
    let worstTurn = 0;
    let worstSagitta = 0;
    for (const scenario of layouts) {
      for (const z of hoodZs(scenario.layout)) {
        const half = hoodHalf(scenario.layout, z);
        const line = mirrored(half);
        // The edge vertex is judged by `meeting` below: here the turns between crown segments only.
        const bend = Math.max(...turns(line.slice(1, -1)));
        const sag = Math.max(...sagittas(line));
        worstTurn = Math.max(worstTurn, bend);
        worstSagitta = Math.max(worstSagitta, sag);
        if (bend > TURN_LIMIT_DEGREES || sag > SAGITTA_LIMIT_METERS) failures.push(`${scenario.name} z=${z.toFixed(2)}: ${bend.toFixed(2)}° / ${(sag * 1000).toFixed(2)} mm`);
      }
    }
    assert.deepEqual(failures.slice(0, 8), [], `worst ${worstTurn.toFixed(2)}° / ${(worstSagitta * 1000).toFixed(3)} mm`);
  });

  it('meets the fender without a kink: the first crown segment leans at most 1,2° from the flat shoulder end', () => {
    const failures: string[] = [];
    let worst = 0;
    for (const scenario of layouts) {
      for (const z of hoodZs(scenario.layout)) {
        const half = hoodHalf(scenario.layout, z);
        const angle = lean(half[0] as Point, half[1] as Point);
        worst = Math.max(worst, angle);
        if (angle > MEETING_LIMIT_DEGREES) failures.push(`${scenario.name} z=${z.toFixed(2)}: ${angle.toFixed(2)}°`);
      }
    }
    assert.deepEqual(failures.slice(0, 8), [], `worst ${worst.toFixed(2)}°`);
  });

  it('keeps the calibrated heights: the center at the top line, the edge a crown depth below it, never above the center', () => {
    for (const scenario of layouts) {
      for (const z of hoodZs(scenario.layout)) {
        const half = hoodHalf(scenario.layout, z);
        const [edge, center] = [half[0] as Point, half[half.length - 1] as Point];
        assert.equal(center[0], 0, `${scenario.name}: the last point is on the centerline`);
        assert.ok(edge[1] <= center[1] + 1e-12 && center[1] - edge[1] <= 0.034 + 1e-9, `${scenario.name} z=${z.toFixed(2)}: crown depth ${((center[1] - edge[1]) * 1000).toFixed(2)} mm`);
        for (let k = 1; k < half.length; k += 1) assert.ok((half[k] as Point)[1] >= (half[k - 1] as Point)[1] - 1e-12 && (half[k] as Point)[0] < (half[k - 1] as Point)[0], `${scenario.name} z=${z.toFixed(2)}: the crown climbs steadily inward`);
      }
    }
  });
});

describe('roof crown', () => {
  it('turns by at most 3° between segments and stays within 0,5 mm of the curve, on every scenario and every hatch blend (LOD 0)', () => {
    const failures: string[] = [];
    let worstTurn = 0;
    let worstSagitta = 0;
    for (const scenario of layouts) {
      const blends = scenario.layout.rearOpening === 'hatch' ? [0, 0.1, 0.25, 0.5, 0.75, 1] : [0];
      for (const blend of blends) {
        for (const z of roofZs(scenario.layout)) {
          const line = mirrored(roofHalf(scenario, z, blend));
          // With a hatch the first crown vertex is the pillar's inner edge: the pillar is a painted strip, judged by `meeting`.
          const bend = Math.max(...turns(line.slice(blend > 0 ? 2 : 1, blend > 0 ? -2 : -1)));
          const sag = Math.max(...sagittas(line));
          worstTurn = Math.max(worstTurn, bend);
          worstSagitta = Math.max(worstSagitta, sag);
          if (bend > TURN_LIMIT_DEGREES || sag > SAGITTA_LIMIT_METERS) failures.push(`${scenario.name} blend=${blend} z=${z.toFixed(2)}: ${bend.toFixed(2)}° / ${(sag * 1000).toFixed(2)} mm`);
        }
      }
    }
    assert.deepEqual(failures.slice(0, 8), [], `worst ${worstTurn.toFixed(2)}° / ${(worstSagitta * 1000).toFixed(3)} mm`);
  });

  it('meets the roof corner arc without a kink: the first crown segment leans at most 1,2° from the arc end, 2,9° for the painted liftgate pillar of a hatch', () => {
    const failures: string[] = [];
    let worst = 0;
    for (const scenario of layouts) {
      const blends = scenario.layout.rearOpening === 'hatch' ? [0, 0.5, 1] : [0];
      for (const blend of blends) {
        for (const z of roofZs(scenario.layout)) {
          const half = roofHalf(scenario, z, blend);
          const angle = lean(half[0] as Point, half[1] as Point);
          worst = Math.max(worst, angle);
          const meetingLimit = scenario.layout.fenderStyle === 'pontoon' ? PONTOON_MEETING_LIMIT_DEGREES : MEETING_LIMIT_DEGREES;
          if (angle > (blend > 0 ? PILLAR_LIMIT_DEGREES : meetingLimit)) failures.push(`${scenario.name} blend=${blend} z=${z.toFixed(2)}: ${angle.toFixed(2)}°`);
        }
      }
    }
    assert.deepEqual(failures.slice(0, 8), [], `worst ${worst.toFixed(2)}°`);
  });

  it('keeps the calibrated heights: the arc end a crown depth under the center, the center at the roof line', () => {
    for (const scenario of layouts) {
      for (const z of roofZs(scenario.layout)) {
        const half = roofHalf(scenario, z, 0);
        const [edge, center] = [half[0] as Point, half[half.length - 1] as Point];
        const top = cabinTopAt(scenario.layout, z);
        assert.ok(Math.abs(center[1] - top) < 1e-12 && center[0] === 0, `${scenario.name} z=${z.toFixed(2)}: center at the roof line`);
        assert.ok(top - edge[1] <= 0.02 + 1e-9 && top - edge[1] >= -1e-12, `${scenario.name} z=${z.toFixed(2)}: crown depth ${((top - edge[1]) * 1000).toFixed(2)} mm`);
      }
    }
  });
});

describe('glass on the crown', () => {
  /** The body of a preset at LOD 0, before the lamp cuts (the glass sockets are what the glazing module reads). */
  function bodyOf(presetId: string): { build: BodyBuild; layout: CarLayout } {
    const preset = PRESETS.find((candidate) => candidate.id === presetId);
    if (!preset) throw new Error(`unknown preset ${presetId}`);
    const recipe = car.validateRecipe(presetRecipe(preset, 0)).normalizedRecipe;
    if (!recipe) throw new Error(`invalid preset ${presetId}`);
    const context = createBuildContext(recipe);
    const material = createMaterial(context, { preset: 'plastic-trim', textureSeed: 1 });
    const parameters = recipe.parameters;
    const layout = computeCarLayout(parameters);
    const build = buildCarBody(
      layout, readNumber(parameters, 'car.tumblehomeRatio'), resolveBodyResolution(context),
      { lower: material, upper: material, inner: material, jamb: material, pillarTrim: material, brightTrim: material },
      readString(parameters, 'car.sunroof'), layout.yRoof + 0.002, readString(parameters, 'car.roofType') || 'hardtop',
    );
    return { build, layout };
  }

  /** Every vertex of the skins the glass edge meets: the roof loft and the liftgate skin. */
  const roofVertices = (build: BodyBuild): [number, number, number][] =>
    build.parts
      .filter((part) => part.partId === 'body.greenhouse' || part.partId.startsWith('hatch.skin'))
      .flatMap((part) => {
        const [px, py, pz] = part.position ?? [0, 0, 0];
        return Array.from({ length: part.mesh.positions.length / 3 }, (_, v): [number, number, number] => [
          (part.mesh.positions[v * 3] ?? 0) + px, (part.mesh.positions[v * 3 + 1] ?? 0) + py, (part.mesh.positions[v * 3 + 2] ?? 0) + pz,
        ]);
      });

  /** Distance (m) from a point to the polyline through `line` (all at one z, so the plane is x–y). */
  const distanceToPolyline = (point: readonly [number, number, number], line: readonly (readonly [number, number, number])[]): number => {
    let best = Infinity;
    for (let k = 0; k + 1 < line.length; k += 1) {
      const [a, b] = [line[k] as readonly [number, number, number], line[k + 1] as readonly [number, number, number]];
      const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
      const along = Math.max(0, Math.min(1, dx === 0 && dy === 0 ? 0 : ((point[0] - a[0]) * dx + (point[1] - a[1]) * dy) / (dx * dx + dy * dy)));
      best = Math.min(best, Math.hypot(point[0] - (a[0] + dx * along), point[1] - (a[1] + dy * along)));
    }
    return best;
  };

  it('the upper edge of the windshield and the rear glass is the roof crown itself: each corner sits on a roof vertex and each roof vertex of the header on the glass edge, so no gap opens', () => {
    const failures: string[] = [];
    let corners = 0;
    let headerVertices = 0;
    for (const preset of PRESETS) {
      if (String(preset.parameters['car.roofType'] ?? 'hardtop') !== 'hardtop') continue;
      const { build } = bodyOf(preset.id);
      const vertices = roofVertices(build);
      for (const aperture of build.apertures.filter((candidate) => candidate.role === 'windshield' || candidate.role === 'rear')) {
        // The loop is [B0, T0…T(k-1), B(k-1)…B1]: the top edge is the half after the first corner.
        const k = aperture.corners.length / 2;
        const topEdge = aperture.corners.slice(1, k + 1);
        for (const corner of topEdge) {
          corners += 1;
          const gap = Math.min(...vertices.map(([x, y, z]) => Math.hypot(x - corner[0], y - corner[1], z - corner[2])));
          if (gap > GLASS_ON_ROOF_METERS) failures.push(`${preset.id} ${aperture.id} corner (${corner.map((value) => value.toFixed(3)).join(', ')}): ${(gap * 1000).toFixed(2)} mm off the roof`);
        }
        // The other way round: the roof's own crown vertices at the header (inside the outermost corner) lie on the glass edge.
        const [zTop, xOuter, yLowest] = [topEdge[0]?.[2] ?? 0, Math.max(...topEdge.map((corner) => Math.abs(corner[0]))), Math.min(...topEdge.map((corner) => corner[1]))];
        for (const [x, y, z] of vertices) {
          if (Math.abs(z - zTop) > 1e-4 || Math.abs(x) > xOuter + 1e-4 || y < yLowest - 1e-4) continue;
          headerVertices += 1;
          const gap = distanceToPolyline([x, y, z], topEdge);
          if (gap > GLASS_ON_ROOF_METERS) failures.push(`${preset.id} ${aperture.id} roof vertex (${x.toFixed(3)}, ${y.toFixed(3)}): ${(gap * 1000).toFixed(2)} mm off the glass edge`);
        }
      }
    }
    assert.deepEqual(failures.slice(0, 8), []);
    assert.ok(corners > 100 && headerVertices > 100, `the check has corners and header vertices to look at (${corners}, ${headerVertices})`);
  });
});

describe('the built body carries the crown', () => {
  const carried = (asset: AssetResult, partId: string): number => {
    const part = asset.parts.find((candidate) => candidate.partId === partId);
    if (!part) return 0;
    // Distinct x (right half) on the vertices of the station with the most of them: one crown polyline.
    const byZ = new Map<number, Set<number>>();
    for (let v = 0; v < part.mesh.positions.length; v += 3) {
      const z = Math.round((part.mesh.positions[v + 2] ?? 0) * 1e5);
      const x = Math.round(Math.abs(part.mesh.positions[v] ?? 0) * 1e5);
      byZ.set(z, (byZ.get(z) ?? new Set<number>()).add(x));
    }
    return Math.max(...[...byZ.values()].map((xs) => xs.size));
  };

  it('the hood skin has the crown samples at LOD 0 and fewer at LOD 2', () => {
    const preset = PRESETS.find((candidate) => candidate.id === 'car.compacto-moderno');
    if (!preset) throw new Error('preset');
    const [full, coarse] = [generateValid(presetRecipe(preset, 0)), generateValid(presetRecipe(preset, 2))];
    assert.ok(carried(full, 'hood.skin') >= 10, `LOD 0 hood: ${carried(full, 'hood.skin')} distinct x`);
    assert.ok(carried(coarse, 'hood.skin') < carried(full, 'hood.skin'), 'LOD 2 keeps fewer');
    assert.ok(full.metrics.triangleCount > coarse.metrics.triangleCount);
  });
});
