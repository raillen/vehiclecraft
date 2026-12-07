// Station spacing of the car body (ADR-08, emenda 4): no sliver slices, no unused vertices and plan corners that turn in
// even steps. The body is built straight from `buildCarBody` (before the lamp cuts, which add their own vertices), on the
// real presets.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { buildCarBody, type BodyBuild, type BodyResolution } from '../src/generators/ground/car/body';
import { createBuildContext, createMaterial, resolveSegments } from '../src/generators/shared/build-context';
import { compactUnusedVertices } from '../src/generators/shared/loft';
import type { MeshData } from '../src/model/assets/contract';
import { readNumber, readString } from '../src/model/assets/parameter-schema';
import { computeCarLayout, halfWidthAt, type CarLayout } from '../src/model/families/ground/car';
import { car, PRESETS, presetRecipe } from './helpers';

/** No slice of a loft is thinner than this (meters); the generator merges stations closer than it. */
const MIN_SLICE_METERS = 0.005;
/** Float32 positions: a 5 mm slice reads as 4,99999 mm. */
const FLOAT32_METERS = 1e-6;
/** A corner facet (chord) stays this close to the plan outline (meters); the generator aims at 0,55 mm. */
const MAX_FACET_SAG_METERS = 0.001;
/** The last facet, the one that ends on the cap, may sag more: the slices in front of the cap cannot be thinner than 3 mm. */
const MAX_END_FACET_SAG_METERS = 0.0027;
/**
 * Plan corner: every station turns the outline by at most this many degrees. The stations are spaced by equal turns of
 * 11,25° (90° in eight steps at LOD 0); the chords of the real outline add up to 15 % on top of that.
 */
const PLAN_BEND_LIMIT_DEGREES = 13;
/**
 * A corner too small for eight stations (the 5 cm corner of a boxy classic, the 9 cm tail of a hatch) may bend more, as
 * long as the facet sags at most this far (meters) from the ideal outline; the generator budgets the same figure.
 */
const FACET_SAGITTA_LIMIT_METERS = 0.001;
/** Stations this close to a door edge, the cowl or the cabin base belong to the opening that starts there (the cowl one: a windshield base up to 24 mm). */
const OPENING_EDGE_METERS = 0.025;
/** Slices this close to the nose or the tail follow the plan outline as it turns across the car: down to 2 mm. */
const END_CAP_ZONE_METERS = 0.012;
/** Loft skins: the lower body, the panels and the door skins (the frames next to them are flat meshes, not lofts). */
const LOFT_SKIN = /^(body\.lower|(hood|trunk|hatch)\.skin(-\d+)?|door\.[a-z.]+\.skin)$/;
const BODY_PART = /^(body|hood|door|trunk|hatch)\./;

interface UncutBody {
  readonly layout: CarLayout;
  readonly body: BodyBuild;
}

/** Mirrors `resolveBodyResolution` of the generator, which is not exported. */
function resolutionFor(presetId: string, lod: 0 | 1 | 2): { resolution: BodyResolution; build: () => UncutBody } {
  const preset = PRESETS.find((candidate) => candidate.id === presetId);
  if (!preset) throw new Error(`unknown preset ${presetId}`);
  const recipe = car.validateRecipe(presetRecipe(preset, lod)).normalizedRecipe;
  if (!recipe) throw new Error(`invalid preset ${presetId}`);
  const context = createBuildContext(recipe);
  const resolution: BodyResolution = {
    lengthStations: resolveSegments(context, 40, 10),
    archStations: resolveSegments(context, 14, 4),
    cornerStations: resolveSegments(context, 8, 2),
    arcSegments: resolveSegments(context, 4, 1),
    cabinStations: resolveSegments(context, 8, 2),
    panelStations: resolveSegments(context, 10, 3),
  };
  const material = createMaterial(context, { preset: 'plastic-trim', textureSeed: 1 });
  const parameters = recipe.parameters;
  const layout = computeCarLayout(parameters);
  return {
    resolution,
    build: () => ({
      layout,
      body: buildCarBody(
        layout, readNumber(parameters, 'car.tumblehomeRatio'), resolution,
        { lower: material, upper: material, inner: material, jamb: material, pillarTrim: material, brightTrim: material },
        readString(parameters, 'car.sunroof'), layout.yRoof + 0.002, readString(parameters, 'car.roofType') || 'hardtop',
      ),
    }),
  };
}

const buildUncut = (presetId: string, lod: 0 | 1 | 2): UncutBody => resolutionFor(presetId, lod).build();

/** Distinct z (world, micrometer resolution) of a part's vertices, sorted; `centerlineOnly` keeps the x = 0 column. */
function distinctZs(part: BodyBuild['parts'][number], centerlineOnly: boolean): number[] {
  const { positions } = part.mesh;
  const offset = part.position?.[2] ?? 0;
  const keys = new Set<number>();
  for (let v = 0; v < positions.length; v += 3) {
    if (centerlineOnly && Math.abs(positions[v] ?? 1) > 1e-5) continue;
    keys.add(Math.round(((positions[v + 2] ?? 0) + offset) * 1e6));
  }
  return [...keys].sort((a, b) => a - b).map((key) => key / 1e6);
}

function unusedVertices(mesh: MeshData): number {
  const used = new Uint8Array(mesh.positions.length / 3);
  for (const index of mesh.indices) used[index] = 1;
  return used.reduce((count, flag) => count + (flag ? 0 : 1), 0);
}

describe('compactUnusedVertices', () => {
  it('drops the vertices no triangle uses and renumbers the rest in order', () => {
    const mesh: MeshData = {
      positions: new Float32Array([0, 0, 0, 9, 9, 9, 1, 0, 0, 0, 1, 0]),
      normals: new Float32Array([0, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1]),
      uvs: new Float32Array([0, 0, 5, 5, 1, 0, 0, 1]),
      indices: new Uint32Array([0, 2, 3]),
    };
    const compact = compactUnusedVertices(mesh);
    assert.deepEqual(Array.from(compact.positions), [0, 0, 0, 1, 0, 0, 0, 1, 0]);
    assert.deepEqual(Array.from(compact.uvs), [0, 0, 1, 0, 0, 1]);
    assert.deepEqual(Array.from(compact.indices), [0, 1, 2]);
    assert.equal(compactUnusedVertices(compact), compact, 'nothing to drop: the same mesh comes back');
  });
});

describe('body station spacing on the presets', () => {
  it('no loft has a slice thinner than 5 mm (the shut-line clusters at the openings and the last 12 mm before the end caps aside)', () => {
    const failures: string[] = [];
    let checked = 0;
    for (const preset of PRESETS) {
      const { layout, body } = buildUncut(preset.id, 0);
      // Where an opening starts the stations stay a gap or a window edge apart on purpose: a door frame starts one shut line
      // after the quarter frame ends, the windshield glass starts at the cowl and the rear glass at the base of the cabin.
      const edges = [...layout.doors.flatMap((door) => [door.zRear, door.zFront]), layout.zCowl, layout.zCabinRearBase];
      const inShutLine = (z: number): boolean => edges.some((edge) => Math.abs(z - edge) <= OPENING_EDGE_METERS);
      // The last slices before an end cap: the plan outline turns across the car there, so they are thin by nature.
      const atCap = (z: number): boolean => layout.zNose - z <= END_CAP_ZONE_METERS || z - layout.zTail <= END_CAP_ZONE_METERS;
      for (const part of body.parts) {
        const isRoof = part.partId === 'body.greenhouse';
        if (!isRoof && !LOFT_SKIN.test(part.partId)) continue;
        const zs = distinctZs(part, isRoof);
        for (let k = 1; k < zs.length; k += 1) {
          const [before, after] = [zs[k - 1] as number, zs[k] as number];
          checked += 1;
          if (after - before < MIN_SLICE_METERS - FLOAT32_METERS && !(inShutLine(before) && inShutLine(after)) && !(atCap(before) && atCap(after))) {
            failures.push(`${preset.id} ${part.partId}: ${((after - before) * 1000).toFixed(2)} mm em z=${before.toFixed(4)}`);
          }
        }
      }
    }
    assert.deepEqual(failures, []);
    assert.ok(checked > 2000, `the check has slices to look at (${checked})`);
  });

  it('no body part keeps a vertex no triangle uses, at every LOD', () => {
    const failures: string[] = [];
    for (const preset of PRESETS) {
      for (const lod of [0, 1, 2] as const) {
        for (const part of buildUncut(preset.id, lod).body.parts) {
          const unused = BODY_PART.test(part.partId) ? unusedVertices(part.mesh) : 0;
          if (unused > 0) failures.push(`${preset.id} LOD${lod} ${part.partId}: ${unused}`);
        }
      }
    }
    assert.deepEqual(failures, []);
  });

  it('every facet of the nose and tail corners stays within 1 mm of the plan outline (2,7 mm the last one), and bends at most 13° (or sags under 1 mm), LOD 0', () => {
    const failures: string[] = [];
    let facets = 0;
    let stations = 0;
    for (const preset of PRESETS) {
      // Low-poly styles (retro-ps1) halve the corner stations on purpose.
      if (resolutionFor(preset.id, 0).resolution.cornerStations < 8) continue;
      const { layout, body } = buildUncut(preset.id, 0);
      const lower = body.parts.find((part) => part.partId === 'body.lower');
      if (!lower) throw new Error(`${preset.id}: no body.lower`);
      // Outer skin seen from above: the widest x of every station (the +X side).
      const widest = new Map<number, number>();
      for (let v = 0; v < lower.mesh.positions.length; v += 3) {
        const [x, z] = [lower.mesh.positions[v] as number, lower.mesh.positions[v + 2] as number];
        if (x < 0) continue;
        const key = Math.round(z * 1e6);
        widest.set(key, Math.max(widest.get(key) ?? 0, x));
      }
      const outline = [...widest.entries()].sort((a, b) => a[0] - b[0]).map(([key, x]) => ({ z: key / 1e6, x }));
      const halfWidth = (z: number): number => halfWidthAt(layout, z, layout.archFlare);
      for (const corner of [
        { name: 'nose', from: layout.zNose - layout.noseCornerRadius, to: layout.zNose, end: layout.zNose },
        { name: 'tail', from: layout.zTail, to: layout.zTail + layout.tailCornerRadius, end: layout.zTail },
      ]) {
        const isEnd = (z: number): boolean => Math.abs(z - corner.end) < 1e-6;
        // Facets: consecutive stations from the corner start to the end cap. A trunk tail is left out: its lid opening reaches the
        // cap, fitment.test.ts reads any boundary edge within 12 mm of it as an open seam, and the body keeps its stations 24 mm away.
        const skipFacets = corner.name === 'tail' && layout.rearOpening === 'trunk';
        for (let k = 1; k < outline.length && !skipFacets; k += 1) {
          const [a, b] = [outline[k - 1], outline[k]] as [(typeof outline)[number], (typeof outline)[number]];
          if (Math.min(a.z, b.z) < corner.from - 1e-6 || Math.max(a.z, b.z) > corner.to + 1e-6) continue;
          facets += 1;
          const length = Math.hypot(b.z - a.z, b.x - a.x);
          let sag = 0;
          for (let sample = 1; sample < 16; sample += 1) {
            const z = a.z + ((b.z - a.z) * sample) / 16;
            sag = Math.max(sag, Math.abs((b.z - a.z) * (halfWidth(z) - a.x) - (b.x - a.x) * (z - a.z)) / length);
          }
          // The generator aims at 1 mm; a station dropped for crowding the end cap can leave the last facet a little over.
          if (sag > (isEnd(a.z) || isEnd(b.z) ? MAX_END_FACET_SAG_METERS : MAX_FACET_SAG_METERS)) failures.push(`${preset.id} ${corner.name} z=${a.z.toFixed(3)}..${b.z.toFixed(3)}: ${(sag * 1000).toFixed(2)} mm de flecha`);
        }
        // Bends: every station of the corner but the one next to the end cap.
        for (let k = 1; k + 1 < outline.length; k += 1) {
          const [a, b, c] = [outline[k - 1], outline[k], outline[k + 1]] as [(typeof outline)[number], (typeof outline)[number], (typeof outline)[number]];
          if (b.z < corner.from - 1e-6 || b.z > corner.to + 1e-6 || isEnd(a.z) || isEnd(b.z) || isEnd(c.z)) continue;
          stations += 1;
          const [first, second] = [Math.atan2(b.x - a.x, b.z - a.z), Math.atan2(c.x - b.x, c.z - b.z)];
          const bend = (Math.abs(second - first) * 180) / Math.PI;
          // The shorter chord is the curved facet; the longer one may be the straight side the corner starts from.
          const sagitta = (Math.min(Math.hypot(b.x - a.x, b.z - a.z), Math.hypot(c.x - b.x, c.z - b.z)) * Math.abs(second - first)) / 8;
          if (bend > PLAN_BEND_LIMIT_DEGREES + 0.05 && sagitta > FACET_SAGITTA_LIMIT_METERS + 1e-4) {
            failures.push(`${preset.id} ${corner.name} z=${b.z.toFixed(3)}: ${bend.toFixed(1)}° (${(sagitta * 1000).toFixed(2)} mm de flecha)`);
          }
        }
      }
    }
    assert.deepEqual(failures, []);
    assert.ok(facets > 60 && stations > 40, `the check has facets and stations to look at (${facets}, ${stations})`);
  });

  it('the hood edge turns smoothly around the nose: every bend within the limit, always the same way, LOD 0', () => {
    const failures: string[] = [];
    let checked = 0;
    for (const preset of PRESETS) {
      if (resolutionFor(preset.id, 0).resolution.cornerStations < 8) continue;
      const { layout, body } = buildUncut(preset.id, 0);
      const hood = body.parts.find((part) => part.partId === 'hood.skin');
      if (!hood) continue;
      const [px, , pz] = hood.position ?? [0, 0, 0];
      // The hood's outer edge seen from above: the widest x of every station (the +X side).
      const widest = new Map<number, number>();
      for (let v = 0; v < hood.mesh.positions.length; v += 3) {
        const x = (hood.mesh.positions[v] as number) + px;
        if (x < 0) continue;
        const key = Math.round(((hood.mesh.positions[v + 2] as number) + pz) * 1e6);
        widest.set(key, Math.max(widest.get(key) ?? 0, x));
      }
      const edge = [...widest.entries()].sort((a, b) => a[0] - b[0]).map(([key, x]) => ({ z: key / 1e6, x }));
      let previousBend = 0;
      // From the hood's own cowl end to its last station: the edge ends on the hood's front shut line, not on a cap.
      for (let k = 1; k + 2 < edge.length; k += 1) {
        const [a, b, c] = [edge[k - 1], edge[k], edge[k + 1]] as [(typeof edge)[number], (typeof edge)[number], (typeof edge)[number]];
        if (b.z < layout.zNose - layout.noseCornerRadius - 1e-6) continue;
        checked += 1;
        const bend = Math.atan2(c.x - b.x, c.z - b.z) - Math.atan2(b.x - a.x, b.z - a.z);
        const degrees = (Math.abs(bend) * 180) / Math.PI;
        const sagitta = (Math.min(Math.hypot(b.x - a.x, b.z - a.z), Math.hypot(c.x - b.x, c.z - b.z)) * Math.abs(bend)) / 8;
        if (degrees > PLAN_BEND_LIMIT_DEGREES + 0.05 && sagitta > FACET_SAGITTA_LIMIT_METERS + 1e-4) failures.push(`${preset.id} z=${b.z.toFixed(3)}: ${degrees.toFixed(1)}°`);
        // A ripple is an edge that bends back: the outline of a convex nose only ever turns one way.
        if (bend * previousBend < 0 && Math.abs(bend) > 0.002 && Math.abs(previousBend) > 0.002) failures.push(`${preset.id} z=${b.z.toFixed(3)}: a ondulação inverte a dobra`);
        previousBend = bend;
      }
    }
    assert.deepEqual(failures, []);
    assert.ok(checked > 20, `the check has hood stations to look at (${checked})`);
  });
});
