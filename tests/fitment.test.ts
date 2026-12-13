// Fitment regressions reported on v0.4 captures: lamps must sit in real body openings (prism cut), the grille
// must not cover the plate, and interior parts (seals, bay walls) must stay behind the body skin.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { Ray, Vector3 } from 'three';
import { computeFascia } from '../src/generators/ground/car/details';
import { cabinTopAt, lowerTopAt, skinHalfWidthAt, skinTopAt } from '../src/generators/ground/car/sections';
import { createSurfaceFrame, triangulateOutline } from '../src/generators/shared/panel';
import { cutMeshWithPrism } from '../src/generators/shared/mesh-cut';
import type { AssetPart, MeshData } from '../src/model/assets/contract';
import { computeCarLayout, WHEEL_TUB_CABIN_CLEARANCE } from '../src/model/families/ground/car';
import { car, DETECTOR_SCENARIOS, errorsOf, generateValid, PRESETS, presetRecipe, recipeWith } from './helpers';

/** Flat 1 × 1 m grid in the XY plane facing +Z, `n` × `n` cells. */
function grid(n: number): MeshData {
  const positions: number[] = [];
  const indices: number[] = [];
  for (let j = 0; j <= n; j += 1) for (let i = 0; i <= n; i += 1) positions.push(i / n - 0.5, j / n - 0.5, 0);
  for (let j = 0; j < n; j += 1) {
    for (let i = 0; i < n; i += 1) {
      const a = j * (n + 1) + i;
      indices.push(a, a + 1, a + n + 2, a, a + n + 2, a + n + 1);
    }
  }
  const count = positions.length / 3;
  return {
    positions: new Float32Array(positions),
    normals: new Float32Array(Array.from({ length: count }, () => [0, 0, 1]).flat()),
    uvs: new Float32Array(count * 2),
    indices: new Uint32Array(indices),
  };
}

function trianglesOf(mesh: MeshData): { area: number; centroid: [number, number] }[] {
  const out: { area: number; centroid: [number, number] }[] = [];
  for (let t = 0; t < mesh.indices.length; t += 3) {
    const p = [0, 1, 2].map((k) => {
      const index = mesh.indices[t + k] ?? 0;
      return [mesh.positions[index * 3] ?? 0, mesh.positions[index * 3 + 1] ?? 0] as const;
    });
    const [a, b, c] = p as [readonly [number, number], readonly [number, number], readonly [number, number]];
    out.push({ area: ((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2, centroid: [(a[0] + b[0] + c[0]) / 3, (a[1] + b[1] + c[1]) / 3] });
  }
  return out;
}

describe('outline caps (concave body sections, swept lamps)', () => {
  it('ear clipping covers a concave polygon exactly, with every face counter-clockwise', () => {
    const shape: [number, number][] = [[0, 0], [2, 0], [2, 1], [1, 1], [1, 2], [0, 2]]; // L, area 3
    for (const outline of [shape, [...shape].reverse()]) {
      const triangles = triangulateOutline(outline);
      assert.equal(triangles.length, outline.length - 2);
      let area = 0;
      for (const [a, b, c] of triangles) {
        const [pa, pb, pc] = [outline[a], outline[b], outline[c]] as [[number, number], [number, number], [number, number]];
        const twice = (pb[0] - pa[0]) * (pc[1] - pa[1]) - (pb[1] - pa[1]) * (pc[0] - pa[0]);
        assert.ok(twice > 0, 'faces must be counter-clockwise');
        area += twice / 2;
      }
      assert.ok(Math.abs(area - 3) < 1e-9, `covered area ${area}`);
    }
  });
});

describe('prism cut (flush part openings)', () => {
  it('removes exactly the outline from a surface and keeps winding', () => {
    const frame = createSurfaceFrame([0.05, -0.03, 0], [0, 0, 1], [0, 1, 0]);
    const hole = [[-0.2, -0.1], [0.2, -0.1], [0.2, 0.1], [-0.2, 0.1]] as const;
    const cut = cutMeshWithPrism(grid(7), { frame, outline: hole.map(([u, v]) => [u, v] as [number, number]), wMin: -0.1, wMax: 0.1 });
    const triangles = trianglesOf(cut);
    const area = triangles.reduce((sum, triangle) => sum + triangle.area, 0);
    assert.ok(Math.abs(area - (1 - 0.4 * 0.2)) < 1e-6, `remaining area ${area}`);
    assert.ok(triangles.every((triangle) => triangle.area > 0), 'every face keeps the original (+Z) winding');
    for (const { centroid: [x, y] } of triangles) {
      assert.ok(!(Math.abs(x - 0.05) < 0.199 && Math.abs(y + 0.03) < 0.099), `face left inside the opening at ${x}, ${y}`);
    }
  });

  it('leaves faces outside the depth window untouched', () => {
    const frame = createSurfaceFrame([0, 0, 1], [0, 0, 1], [0, 1, 0]);
    const mesh = grid(4);
    const cut = cutMeshWithPrism(mesh, { frame, outline: [[-0.2, -0.2], [0.2, -0.2], [0.2, 0.2], [-0.2, 0.2]], wMin: -0.1, wMax: 0.1 });
    assert.deepEqual(Array.from(cut.indices), Array.from(mesh.indices));
  });
});

describe('prism cut keeps no float32-collapsed sliver', () => {
  // The pickup that seed "susp-152" draws (pop-up lamps, upright rear) left one face whose corners were 1e-7 apart:
  // area above the cut's float64 threshold, but zero once the mesh is stored as Float32 (GEOM_DEGENERATE_TRIANGLES).
  it('builds the popup-lamp pickup of seed susp-152 without degenerate faces', () => {
    const outcome = car.randomize(car.createDefaultRecipe(0), { seed: 'susp-152' });
    assert.ok(outcome.ok);
    const asset = generateValid(recipeWith(car.normalizeParameters(outcome.parameters), { seed: 'susp-152' }));
    assert.deepEqual(errorsOf(asset), []);
  });
});

const yRange = (part: AssetPart | undefined): [number, number] => {
  if (!part) return [Infinity, -Infinity];
  let low = Infinity;
  let high = -Infinity;
  for (let i = 1; i < part.mesh.positions.length; i += 3) {
    const y = (part.mesh.positions[i] ?? 0) + part.transform.position[1];
    low = Math.min(low, y);
    high = Math.max(high, y);
  }
  return [low, high];
};

describe('fascia stacking', () => {
  it('keeps the grille above the front plate on every preset', () => {
    for (const { name, recipe } of DETECTOR_SCENARIOS) {
      const asset = generateValid(recipe);
      const plate = asset.parts.find((part) => part.partId === 'body.plate-front');
      const grille = asset.parts.find((part) => part.partId === 'grille.frame');
      if (!plate || !grille) continue;
      const [, plateTop] = yRange(plate);
      const [grilleBottom] = yRange(grille);
      assert.ok(grilleBottom >= plateTop - 0.002, `${name}: grille bottom ${grilleBottom.toFixed(3)} under plate top ${plateTop.toFixed(3)}`);
    }
  });
});

describe('interior parts stay behind the skin', () => {
  it('door seals and bay walls never poke through the barrel sides or the bowed nose', () => {
    for (const { name, recipe } of DETECTOR_SCENARIOS) {
      const asset = generateValid(recipe);
      const layout = computeCarLayout(asset.recipe.parameters);
      for (const part of asset.parts.filter((candidate) => candidate.partId === 'interior.aperture-seals' || candidate.partId === 'interior.bays')) {
        const [px, py, pz] = part.transform.position;
        for (let i = 0; i < part.mesh.positions.length; i += 3) {
          const x = Math.abs((part.mesh.positions[i] ?? 0) + px);
          const y = (part.mesh.positions[i + 1] ?? 0) + py;
          const z = (part.mesh.positions[i + 2] ?? 0) + pz;
          // Only the clean side wall: skip arches (the skin is the arch edge there), the very ends and the belt shelf.
          const nearArch = [layout.zFrontAxle, layout.zRearAxle].some((axle) => Math.abs(z - axle) < layout.archRadius + 0.06);
          if (nearArch || y < layout.yFloor + 0.06 || y > layout.yBelt - 0.06 || z > layout.zNose - 0.02 || z < layout.zTail + 0.04) continue;
          const skin = skinHalfWidthAt(layout, z, y);
          assert.ok(x <= skin + 0.003, `${name} ${part.partId}: x ${x.toFixed(3)} outside skin ${skin.toFixed(3)} at y ${y.toFixed(2)} z ${z.toFixed(2)}`);
        }
      }
    }
  });
});

describe('detector: nothing pokes out of the body or into its neighbours', () => {
  it('fixed interior and engine parts stay under the real body top (shoulder included) and behind the nose', () => {
    for (const { name, recipe } of DETECTOR_SCENARIOS) {
      const asset = generateValid(recipe);
      const layout = computeCarLayout(asset.recipe.parameters);
      const moving = new Set(asset.metadata.pivots.flatMap((pivot) => pivot.partIds));
      const hidden = asset.parts.filter((part) => (part.partId.startsWith('interior.') || part.partId.startsWith('powertrain.')) && !moving.has(part.partId));
      for (const part of hidden) {
        const [px, py, pz] = part.transform.position;
        for (let i = 0; i < part.mesh.positions.length; i += 3) {
          const x: number = Math.abs((part.mesh.positions[i] ?? 0) + px);
          const y: number = (part.mesh.positions[i + 1] ?? 0) + py;
          const z: number = (part.mesh.positions[i + 2] ?? 0) + pz;
          // Under the hood and nose only (z ahead of the cowl), inside the body's width at that height.
          if (z <= layout.zCowl + 0.02 || x > skinHalfWidthAt(layout, z, Math.min(y, lowerTopAt(layout, z) - 0.07))) continue;
          assert.ok(z <= layout.zNose + 0.001, `${name} ${part.partId}: ahead of the nose at z ${z.toFixed(3)}`);
          const top = skinTopAt(layout, z, x);
          assert.ok(y <= top + 0.003, `${name} ${part.partId}: ${((y - top) * 1000).toFixed(0)} mm above the body at x ${x.toFixed(2)} z ${z.toFixed(2)}`);
        }
      }
    }
  });

  it('grille, its bars and the headlamps never overlap in the front view', () => {
    const leftBox = (part: AssetPart | undefined): { xMin: number; xMax: number; yMin: number; yMax: number } | null => {
      if (!part) return null;
      let xMin = Infinity, xMax = -Infinity, yMin = Infinity, yMax = -Infinity;
      for (let i = 0; i < part.mesh.positions.length; i += 3) {
        const x = (part.mesh.positions[i] ?? 0) + part.transform.position[0];
        if (x < 0) continue;
        const y = (part.mesh.positions[i + 1] ?? 0) + part.transform.position[1];
        xMin = Math.min(xMin, x); xMax = Math.max(xMax, x); yMin = Math.min(yMin, y); yMax = Math.max(yMax, y);
      }
      return Number.isFinite(xMin) ? { xMin, xMax, yMin, yMax } : null;
    };
    for (const { name, recipe } of DETECTOR_SCENARIOS) {
      const asset = generateValid(recipe);
      if (asset.recipe.parameters['lights.headlampShape'] === 'popup') continue;
      const lamp = leftBox(asset.parts.find((part) => part.partId === 'lights.headlamp.bezel'));
      if (!lamp) continue;
      for (const id of ['grille.frame', 'grille.bars', 'grille.insert']) {
        const grille = leftBox(asset.parts.find((part) => part.partId === id));
        if (!grille || grille.yMax < lamp.yMin || grille.yMin > lamp.yMax) continue;
        assert.ok(grille.xMax <= lamp.xMin + 0.002, `${name}: ${id} reaches x ${grille.xMax.toFixed(3)} over the headlamp starting at ${lamp.xMin.toFixed(3)}`);
      }
    }
  });

  it('flush accessories do not stand proud of the nose: lamps end at it, the grille keeps only a short lip', () => {
    const frontmost = (part: AssetPart | undefined): number => {
      if (!part) return -Infinity;
      let z = -Infinity;
      for (let i = 2; i < part.mesh.positions.length; i += 3) z = Math.max(z, (part.mesh.positions[i] ?? 0) + part.transform.position[2]);
      return z;
    };
    for (const { name, recipe } of DETECTOR_SCENARIOS) {
      const asset = generateValid(recipe);
      if (asset.recipe.parameters['lights.headlampShape'] === 'popup') continue;
      const layout = computeCarLayout(asset.recipe.parameters);
      for (const id of ['lights.headlamp.lens', 'lights.headlamp.bezel']) {
        assert.ok(frontmost(asset.parts.find((part) => part.partId === id)) <= layout.zNose + 0.002, `${name}: ${id} stands proud of the nose`);
      }
      const grilleLip = frontmost(asset.parts.find((part) => part.partId === 'grille.frame')) - layout.zNose;
      assert.ok(grilleLip <= 0.012, `${name}: grille surround ${(grilleLip * 1000).toFixed(0)} mm proud`);
    }
  });

  it('the loft meets its end caps: no open seam across the top of the nose or the tail', () => {
    for (const { name, recipe } of DETECTOR_SCENARIOS) {
      const asset = generateValid(recipe);
      const layout = computeCarLayout(asset.recipe.parameters);
      const key = (x: number, y: number, z: number): string => `${x.toFixed(4)},${y.toFixed(4)},${z.toFixed(4)}`;
      const edges = new Map<string, { count: number; mid: [number, number, number]; ends: [number, number, number][] }>();
      for (const part of asset.parts.filter((candidate) => ['body.lower', 'body.front-face', 'body.rear-face'].includes(candidate.partId))) {
        const [px, py, pz] = part.transform.position;
        const corner = (i: number): [string, [number, number, number]] => {
          const c: [number, number, number] = [(part.mesh.positions[i * 3] ?? 0) + px, (part.mesh.positions[i * 3 + 1] ?? 0) + py, (part.mesh.positions[i * 3 + 2] ?? 0) + pz];
          return [key(...c), c];
        };
        for (let t = 0; t < part.mesh.indices.length; t += 3) {
          const vs = [corner(part.mesh.indices[t] ?? 0), corner(part.mesh.indices[t + 1] ?? 0), corner(part.mesh.indices[t + 2] ?? 0)];
          for (let e = 0; e < 3; e += 1) {
            const [ka, ca] = vs[e] as [string, [number, number, number]];
            const [kb, cb] = vs[(e + 1) % 3] as [string, [number, number, number]];
            const id = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
            const entry = edges.get(id) ?? { count: 0, mid: [(ca[0] + cb[0]) / 2, (ca[1] + cb[1]) / 2, (ca[2] + cb[2]) / 2] as [number, number, number], ends: [ca, cb] };
            entry.count += 1;
            edges.set(id, entry);
          }
        }
      }
      const noseBand = lowerTopAt(layout, layout.zNose) - 0.008;
      const tailBand = lowerTopAt(layout, layout.zTail) - 0.008;
      // Rim of a headlamp opening (ADR-12): the prism cut leaves open edges around the lamp. A teardrop nose pulls the
      // lamp onto the corner behind the cap plane, so the rim is not a seam: skip edges touching the lamp's box.
      const fascia = computeFascia(layout);
      const lampX = fascia.lampCenterX - ((fascia.lampMaxWidth / 0.96) * Math.abs(fascia.lampNormal[1])) / 2 - 0.002;
      const onLamp = ([x, y]: readonly number[]): boolean =>
        Math.abs(x ?? 0) >= lampX && (y ?? 0) <= fascia.lampCenterY + fascia.lampMaxHeight / 2 + 0.025 && (y ?? 0) >= fascia.lampCenterY - fascia.lampMaxHeight / 2 - 0.025;
      for (const { count, mid: [x, y, z], ends } of edges.values()) {
        if (count !== 1 || Math.abs(x) > layout.halfWidth * 0.5 || ends.some(onLamp)) continue;
        // A seam between the loft and a cap is the edge of one station: it runs across the car at a single z. An edge
        // between two stations (the rim of a trunk lid's opening, which reaches the tail and turns across a narrow
        // tapered corner) is an opening, not a gap.
        const [[ax, , az], [bx, , bz]] = ends as [[number, number, number], [number, number, number]];
        if (Math.abs(bx - ax) <= Math.abs(bz - az) || Math.abs(bz - az) > 1e-6) continue;
        // A loft that stops short of its cap leaves open edges *behind* the cap plane; edges on the cap plane itself
        // are collinear top points (zero area) and are not gaps.
        if (z >= layout.zNose - 0.012 && z < layout.zNose - 0.001) assert.ok(y < noseBand, `${name}: open seam across the nose top at x ${x.toFixed(3)} y ${y.toFixed(3)} z ${z.toFixed(3)} (band from ${noseBand.toFixed(3)})`);
        if (!layout.bed && layout.rearOpening !== 'hatch' && z <= layout.zTail + 0.012 && z > layout.zTail + 0.001) assert.ok(y < tailBand, `${name}: open seam across the tail top at y ${y.toFixed(3)}`);
      }
    }
  });

  it('nothing interior sits inside a headlamp between its lens and its reflector', () => {
    // Depths (z) of a part's faces over the point (x, y), looking along the car's length.
    const depthsAt = (part: AssetPart, x: number, y: number): number[] => {
      const [px, py, pz] = part.transform.position;
      const vertex = (index: number): [number, number, number] => [(part.mesh.positions[index * 3] ?? 0) + px, (part.mesh.positions[index * 3 + 1] ?? 0) + py, (part.mesh.positions[index * 3 + 2] ?? 0) + pz];
      const hits: number[] = [];
      for (let t = 0; t < part.mesh.indices.length; t += 3) {
        const [a, b, c] = [vertex(part.mesh.indices[t] ?? 0), vertex(part.mesh.indices[t + 1] ?? 0), vertex(part.mesh.indices[t + 2] ?? 0)];
        const det = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
        if (Math.abs(det) < 1e-12) continue;
        const l0 = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / det;
        const l1 = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / det;
        if (l0 < 0 || l1 < 0 || l0 + l1 > 1) continue;
        hits.push(l0 * a[2] + l1 * b[2] + (1 - l0 - l1) * c[2]);
      }
      return hits;
    };
    for (const { name, recipe } of DETECTOR_SCENARIOS) {
      const asset = generateValid(recipe);
      const lens = asset.parts.find((part) => part.partId === 'lights.headlamp.lens');
      const reflector = asset.parts.find((part) => part.partId === 'lights.headlamp.reflector');
      const bays = asset.parts.find((part) => part.partId === 'interior.bays');
      if (!lens || !reflector || !bays) continue;
      const zNose = computeCarLayout(asset.recipe.parameters).zNose;
      const [bx, by, bz] = bays.transform.position;
      const at = (index: number, axis: 0 | 1 | 2): number => (bays.mesh.positions[index * 3 + axis] ?? 0) + ([bx, by, bz][axis] ?? 0);
      for (let t = 0; t < bays.mesh.indices.length; t += 3) {
        const corners = [bays.mesh.indices[t] ?? 0, bays.mesh.indices[t + 1] ?? 0, bays.mesh.indices[t + 2] ?? 0];
        const [x, y, z] = ([0, 1, 2] as const).map((axis) => corners.reduce((sum, index) => sum + at(index, axis), 0) / 3) as [number, number, number];
        if (z < zNose - 0.25) continue;
        const front = Math.max(...depthsAt(lens, x, y));
        const back = Math.min(...depthsAt(reflector, x, y));
        assert.ok(!(z < front - 0.002 && z > back + 0.002), `${name}: engine-bay face between lens and reflector at x ${x.toFixed(2)} y ${y.toFixed(2)} z ${z.toFixed(2)}`);
      }
    }
  });
});

describe('cabin against the wheel arches', () => {
  /** How far (m) the part reaches past the wheel tub wall, counting only vertices inside the arch of that axle. */
  const intrusionIntoArch = (part: AssetPart, layout: ReturnType<typeof computeCarLayout>, axleZ: number): number => {
    const tubWallX = layout.wheelInnerFaceX - WHEEL_TUB_CABIN_CLEARANCE;
    const { positions } = part.mesh;
    let deepest = 0;
    for (let i = 0; i < positions.length; i += 3) {
      const height = (positions[i + 1] ?? 0) - layout.wheel.tireRadius;
      const isInsideArch = Math.hypot(height, (positions[i + 2] ?? 0) - axleZ) < layout.archRadius;
      if (isInsideArch) deepest = Math.max(deepest, Math.abs(positions[i] ?? 0) - tubWallX);
    }
    return deepest;
  };

  it('no preset lets the rear bench into the wheel arch, where it would show beside the tire', () => {
    for (const preset of PRESETS) {
      const asset = generateValid(presetRecipe(preset));
      const layout = computeCarLayout(asset.recipe.parameters);
      for (const part of asset.parts.filter((candidate) => candidate.ownerModule === 'seating')) {
        const intrusion = intrusionIntoArch(part, layout, layout.zRearAxle);
        assert.ok(intrusion < 1e-6, `${preset.id}: ${part.partId} is ${(intrusion * 1000).toFixed(0)} mm inside the rear arch`);
      }
    }
  });

  it('no preset lets the dashboard into the front wheel arch', () => {
    for (const preset of PRESETS) {
      const asset = generateValid(presetRecipe(preset));
      const layout = computeCarLayout(asset.recipe.parameters);
      for (const part of asset.parts.filter((candidate) => candidate.partId === 'interior.dashboard')) {
        const intrusion = intrusionIntoArch(part, layout, layout.zFrontAxle);
        assert.ok(intrusion < 1e-6, `${preset.id}: the dashboard is ${(intrusion * 1000).toFixed(0)} mm inside the front arch`);
      }
    }
  });
});

describe('roof header: rear glass, hatch seal and open-car trim', () => {
  type Point = readonly [number, number, number];
  const worldPoints = (part: AssetPart): Point[] => {
    const [originX, originY, originZ] = part.transform.position;
    const { positions } = part.mesh;
    return Array.from({ length: positions.length / 3 }, (_, i): Point => [
      (positions[i * 3] ?? 0) + originX, (positions[i * 3 + 1] ?? 0) + originY, (positions[i * 3 + 2] ?? 0) + originZ,
    ]);
  };
  const layouts = PRESETS.map((preset) => {
    const asset = generateValid(presetRecipe(preset));
    return { preset, asset, layout: computeCarLayout(asset.recipe.parameters) };
  });

  it('the rear glass takes at least half of the cabin height above the vertical panel, upright cabs included', () => {
    const MIN_GLASS_SHARE = 0.5;
    let checked = 0;
    for (const { preset, asset, layout } of layouts) {
      const heights = asset.parts
        .filter((part) => part.ownerModule === 'glazing' && part.partId.endsWith('glass'))
        .flatMap(worldPoints)
        .filter(([, , z]) => z < layout.zRoofRear)
        .map(([, y]) => y);
      if (heights.length === 0) continue; // open cars have no rear glass
      checked += 1;
      const verticalTop = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
      // The cabin ends at the roof's rear corner, which an arched roof (ADR-20) lowers below the roof line.
      const share = (Math.max(...heights) - Math.min(...heights)) / (cabinTopAt(layout, layout.zRoofRear) - verticalTop);
      assert.ok(share > MIN_GLASS_SHARE, `${preset.id}: the rear glass takes ${(share * 100).toFixed(0)}% of the height`);
    }
    assert.ok(checked >= 17, `only ${checked} presets have a rear glass`);
  });

  it('the hatch header seal stays in front of the shut line, so its ends never pierce the sloped paint', () => {
    for (const { preset, asset, layout } of layouts.filter((entry) => entry.layout.rearOpening === 'hatch')) {
      const headerHeight = cabinTopAt(layout, layout.zRoofRear) - 0.1;
      const header = asset.parts
        .filter((part) => part.partId === 'interior.aperture-seals')
        .flatMap(worldPoints)
        .filter(([, y, z]) => y > headerHeight && z < layout.zRoofRear + 0.02);
      for (const [, y, z] of header) {
        assert.ok(y < cabinTopAt(layout, z) && z > layout.zRoofRear - 0.005, `${preset.id}: seal at y ${y.toFixed(3)}, z ${z.toFixed(3)}`);
      }
    }
  });

  it('an open car keeps its mirror and visors on the windshield: none hangs behind the header or pokes through the glass', () => {
    const open = layouts.filter(({ asset }) => asset.recipe.parameters['car.roofType'] === 'convertible-open');
    assert.ok(open.length > 0);
    for (const { preset, asset, layout } of open) {
      const trim = asset.parts
        .filter((part) => part.partId === 'interior.trim' || part.partId === 'interior.accents')
        .flatMap(worldPoints)
        .filter(([, y]) => y > layout.yRoof - 0.16);
      assert.ok(trim.length > 0);
      for (const [, y, z] of trim) {
        assert.ok(z > layout.zRoofFront - 0.04 && y < cabinTopAt(layout, z), `${preset.id}: trim at y ${y.toFixed(3)}, z ${z.toFixed(3)}`);
      }
    }
  });
});

describe('footwell seen from the driver seat', () => {
  type Triangle = { readonly owner: string; readonly corners: readonly [Vector3, Vector3, Vector3] };
  const trianglesOfPart = (part: AssetPart): Triangle[] => {
    const origin = new Vector3(...part.transform.position);
    const { positions, indices } = part.mesh;
    const corner = (slot: number): Vector3 => new Vector3().fromArray(positions, (indices[slot] ?? 0) * 3).add(origin);
    return Array.from({ length: indices.length / 3 }, (_, t): Triangle => ({ owner: part.ownerModule, corners: [corner(t * 3), corner(t * 3 + 1), corner(t * 3 + 2)] }));
  };
  /** Module that owns the closest face turned to the eye, as the renderer culls the others; null means the background shows. */
  const visibleOwner = (ray: Ray, triangles: readonly Triangle[]): string | null => {
    const hit = new Vector3();
    let closest = Infinity;
    let owner: string | null = null;
    for (const triangle of triangles) {
      const [a, b, c] = triangle.corners;
      if (!ray.intersectTriangle(a, b, c, true, hit)) continue;
      const distance = hit.distanceToSquared(ray.origin);
      if (distance < closest) [closest, owner] = [distance, triangle.owner];
    }
    return owner;
  };

  it('no preset shows a wheel or the background beside and below the dashboard', () => {
    const [COLUMNS, ROWS] = [40, 10];
    for (const preset of PRESETS) {
      const asset = generateValid(presetRecipe(preset));
      const layout = computeCarLayout(asset.recipe.parameters);
      const seat = asset.metadata.sockets.find((socket) => socket.consumer === 'seating');
      assert.ok(seat, `${preset.id}: no seat socket`);
      const eye = new Vector3(seat.position[0], seat.position[1] + 0.9, seat.position[2] - 0.12);
      const triangles = asset.parts.flatMap(trianglesOfPart).filter(({ corners }) => corners.some(({ z }) => z > eye.z));
      // Aim at the far front corner: across the firewall's half, then back along the side, between carpet and dashboard.
      const farSide = -Math.sign(eye.x || 1);
      for (let column = 0; column < COLUMNS; column += 1) {
        for (let row = 0; row < ROWS; row += 1) {
          const along = (column + 0.5) / COLUMNS;
          const x = farSide * (layout.halfWidth - 0.1) * Math.min(1, along * 2);
          const z = layout.zCowl - 0.03 - Math.max(0, along - 0.5);
          const y = layout.yFloor + 0.12 + ((layout.yBelt - layout.yFloor - 0.2) * row) / (ROWS - 1);
          const owner = visibleOwner(new Ray(eye, new Vector3(x, y, z).sub(eye).normalize()), triangles);
          const spot = `x ${x.toFixed(2)}, y ${y.toFixed(2)}, z ${z.toFixed(2)}`;
          assert.ok(owner !== null && owner !== 'wheel-set', `${preset.id}: ${owner ?? 'the background'} shows at ${spot}`);
        }
      }
    }
  });
});
