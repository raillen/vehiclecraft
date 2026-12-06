// wheel-set v4 (IMPLEMENTATION_PLAN 3.1): offset (ET), staggered rear tire, per-axle track, eight-spoke rim, rotor size.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AssetPart, AssetResult } from '../src/model/assets/contract';
import { computeCarLayout } from '../src/model/families/ground/car';
import { computeWheelDimensions, REFERENCE_OFFSET_ET_MM } from '../src/model/modules/wheel-set';
import { car, generateValid, hashParts, PRESETS, presetRecipe, recipeWith } from './helpers';

const part = (asset: AssetResult, partId: string): AssetPart => {
  const found = asset.parts.find((candidate) => candidate.partId === partId);
  assert.ok(found, partId);
  return found;
};

/** Half extent of a wheel part along x (its own width), from the mesh around the hub origin. */
const halfWidthX = (mesh: AssetPart['mesh']): number => {
  let max = 0;
  for (let i = 0; i < mesh.positions.length; i += 3) max = Math.max(max, Math.abs(mesh.positions[i] ?? 0));
  return max;
};

const radialMax = (mesh: AssetPart['mesh']): number => {
  let max = 0;
  for (let i = 0; i < mesh.positions.length; i += 3) max = Math.max(max, Math.hypot(mesh.positions[i + 1] ?? 0, mesh.positions[i + 2] ?? 0));
  return max;
};

const codes = (parameters: Record<string, unknown>): string[] =>
  car.validateRecipe(recipeWith(parameters as never)).diagnostics.map((diagnostic) => `${diagnostic.severity}:${diagnostic.code}`);

describe('wheel-set v4', () => {
  it('a staggered rear tire is wider with the same diameter, and sits as far inside the body as the front', () => {
    const asset = generateValid(recipeWith({ 'wheels.tireWidthMm': 225, 'wheels.staggerMm': 40 }));
    const front = part(asset, 'wheel.front.left.tire');
    const rear = part(asset, 'wheel.rear.left.tire');
    assert.ok(Math.abs(halfWidthX(rear.mesh) - halfWidthX(front.mesh) - 0.02) < 1e-6, 'rear tire 40 mm wider');
    assert.equal(rear.transform.position[1], front.transform.position[1], 'same hub height = same diameter');
    const outer = (tire: AssetPart): number => tire.transform.position[0] + halfWidthX(tire.mesh);
    assert.ok(Math.abs(outer(rear) - outer(front)) < 1e-6, 'outer tire faces line up');
    const dims = computeWheelDimensions(asset.recipe.parameters, 'rear');
    assert.equal(dims.tireRadius, computeWheelDimensions(asset.recipe.parameters, 'front').tireRadius);
  });

  it('lower ET pushes every wheel part, pivot and ground contact outward by the difference', () => {
    const base = generateValid(recipeWith({}));
    const low = generateValid(recipeWith({ 'wheels.offsetEtMm': REFERENCE_OFFSET_ET_MM - 20 }));
    for (const wheelPart of base.parts.filter((candidate) => candidate.ownerModule === 'wheel-set')) {
      const moved = part(low, wheelPart.partId);
      const [x, y, z] = wheelPart.transform.position;
      assert.ok(Math.abs(Math.abs(moved.transform.position[0]) - Math.abs(x) - 0.02) < 1e-9, wheelPart.partId);
      assert.deepEqual([moved.transform.position[1], moved.transform.position[2]], [y, z], wheelPart.partId);
    }
    for (const pivot of low.metadata.pivots.filter((candidate) => candidate.ownerModule === 'wheel-set')) {
      const own = part(low, pivot.partIds[0] ?? '');
      assert.deepEqual(pivot.origin, own.transform.position, `${pivot.id} stays on the hub`);
    }
  });

  it('warns when the tires poke out of the body, and errors when the wheels leave no floor between them', () => {
    assert.ok(!codes({}).some((code) => code.endsWith('CAR_WHEEL_POKE')), 'factory fitment does not poke');
    assert.ok(codes({ 'wheels.offsetEtMm': -10 }).includes('warning:CAR_WHEEL_POKE'));
    const poke = car.validateRecipe(recipeWith({ 'wheels.offsetEtMm': -10 })).diagnostics.find((diagnostic) => diagnostic.code === 'CAR_WHEEL_POKE');
    assert.ok(poke?.relatedPaths?.includes('wheels.offsetEtMm') && (poke.hint ?? '').length > 0);
    assert.ok(codes({ 'car.widthMeters': 1.5, 'wheels.tireWidthMm': 275, 'wheels.staggerMm': 60, 'wheels.offsetEtMm': 45 }).includes('error:CAR_TIRES_TOO_WIDE'));
  });

  it('the wheel tubs follow the innermost tire face', () => {
    const layout = computeCarLayout(recipeWith({ 'wheels.tireWidthMm': 225, 'wheels.staggerMm': 50, 'wheels.offsetEtMm': 45 }).parameters);
    const rearInner = layout.rearHalfTrack + layout.wheelShift - layout.rearWheel.tireWidth / 2;
    assert.equal(layout.wheelInnerFaceX, rearInner, 'the wider rear tire is the innermost');
  });

  it('builds the eight-spoke rim at every LOD, with its own card icon', () => {
    const rimStyle = car.schema.find((definition) => definition.key === 'wheels.rimStyle');
    const choice = rimStyle?.type === 'part' ? rimStyle.choices.find((candidate) => candidate.value === 'eight-spoke') : undefined;
    // The icon map is Record<PartIconId, string>: tsc already guarantees the SVG exists.
    assert.equal(choice?.icon, 'rim-eight', 'eight-spoke card has its own icon');
    const five = generateValid(recipeWith({ 'wheels.rimStyle': 'five-spoke' }));
    for (const lod of [0, 1, 2] as const) {
      const eight = generateValid(recipeWith({ 'wheels.rimStyle': 'eight-spoke' }, { lod }));
      assert.ok(part(eight, 'wheel.front.left.rim').mesh.indices.length > 0);
      if (lod === 0) assert.notEqual(hashParts([part(eight, 'wheel.front.left.rim')]), hashParts([part(five, 'wheel.front.left.rim')]));
    }
  });

  it('the brake rotor is ~68 % of the rim and the caliper clamps its edge', () => {
    const asset = generateValid(recipeWith({ 'wheels.rimDiameterInches': 17 }));
    const rimRadius = computeWheelDimensions(asset.recipe.parameters).rimRadius;
    const disc = radialMax(part(asset, 'wheel.front.left.disc').mesh) / rimRadius;
    assert.ok(disc > 0.66 && disc < 0.7, `rotor at ${(disc * 100).toFixed(0)} % of the rim`);
    assert.ok(radialMax(part(asset, 'wheel.front.left.caliper').mesh) > disc * rimRadius, 'caliper reaches past the rotor edge');
  });

  it('offset and stagger never change lights or glazing', () => {
    const a = generateValid(recipeWith({}));
    const b = generateValid(recipeWith({ 'wheels.offsetEtMm': 10, 'wheels.staggerMm': 30 }));
    for (const owner of ['lights', 'glazing']) {
      const of = (asset: AssetResult) => asset.parts.filter((candidate) => candidate.ownerModule === owner);
      assert.equal(hashParts(of(a)), hashParts(of(b)), owner);
    }
  });
});

// --- Tire seated on the rim: closed rubber, bead on the flange, no see-through, no budget overrun. ---

type Mesh = AssetPart['mesh'];
type Point = { readonly x: number; readonly r: number };

/** (x, radius) of every vertex: the wheel is a solid of revolution around +X, so this is all the cross-section needs. */
const crossSection = (mesh: Mesh): Point[] => {
  const points: Point[] = [];
  for (let i = 0; i < mesh.positions.length; i += 3) points.push({ x: mesh.positions[i] ?? 0, r: Math.hypot(mesh.positions[i + 1] ?? 0, mesh.positions[i + 2] ?? 0) });
  return points;
};

/** Open and mis-oriented edges of a mesh after welding vertices by position (the lathe seam duplicates them). */
function edgeReport(mesh: Mesh): { open: number; misoriented: number } {
  const ids = new Map<string, number>();
  const weld = (index: number): number => {
    const key = [0, 1, 2].map((axis) => Math.round((mesh.positions[index * 3 + axis] ?? 0) * 1e6)).join('|');
    const found = ids.get(key);
    if (found !== undefined) return found;
    ids.set(key, ids.size);
    return ids.size - 1;
  };
  const directed = new Map<string, number>();
  for (let t = 0; t < mesh.indices.length; t += 3) {
    const corners = [0, 1, 2].map((k) => weld(mesh.indices[t + k] ?? 0));
    for (let k = 0; k < 3; k += 1) {
      const key = `${corners[k]}>${corners[(k + 1) % 3]}`;
      directed.set(key, (directed.get(key) ?? 0) + 1);
    }
  }
  let open = 0;
  let misoriented = 0;
  for (const [key, count] of directed) {
    const [a, b] = key.split('>');
    if (count > 1) misoriented += 1;
    if (!directed.has(`${b}>${a}`)) open += 1;
  }
  return { open, misoriented };
}

/** The tire's profile at angle 0 in vertex order, consecutive duplicates removed; `v` is the texture coordinate along the profile. */
function tireProfile(tire: Mesh): (Point & { v: number })[] {
  const profile: (Point & { v: number })[] = [];
  for (let i = 0; i < tire.positions.length / 3; i += 1) {
    const y = tire.positions[i * 3 + 1] ?? 0;
    if (y <= 0 || Math.abs(tire.positions[i * 3 + 2] ?? 0) > 1e-9) continue;
    const point = { x: tire.positions[i * 3] ?? 0, r: y, v: tire.uvs[i * 2 + 1] ?? 0 };
    const last = profile[profile.length - 1];
    if (!last || Math.hypot(last.x - point.x, last.r - point.r) > 1e-7) profile.push(point);
  }
  return profile;
}

function distanceToSegment(p: Point, a: Point, b: Point): number {
  const dx = b.x - a.x;
  const dr = b.r - a.r;
  const t = Math.max(0, Math.min(1, ((p.x - a.x) * dx + (p.r - a.r) * dr) / (dx * dx + dr * dr || 1)));
  return Math.hypot(p.x - (a.x + t * dx), p.r - (a.r + t * dr));
}

/** True when `p` is more than `margin` meters inside the closed polygon. */
function deepInside(p: Point, polygon: readonly Point[], margin: number): boolean {
  let inside = false;
  let nearest = Infinity;
  polygon.forEach((a, i) => {
    const b = polygon[(i + 1) % polygon.length] ?? a;
    nearest = Math.min(nearest, distanceToSegment(p, a, b));
    if (a.r > p.r !== b.r > p.r && p.x < a.x + ((p.r - a.r) / (b.r - a.r)) * (b.x - a.x)) inside = !inside;
  });
  return inside && nearest > margin;
}

const MM = 0.001;
const STYLES = ['steel-plain', 'steel-hubcap', 'five-spoke', 'split-spoke', 'deep-dish', 'eight-spoke', 'multi-spoke', 'mesh', 'aero-turbofan', 'wire-classic'];
/** Extremes of the ground.car ranges: width 135–275 (+ stagger), profile 30–80 %, rim 12–20". */
const SIZES: readonly Record<string, number>[] = [
  { 'wheels.tireWidthMm': 135, 'wheels.tireAspectPercent': 80, 'wheels.rimDiameterInches': 12 },
  { 'wheels.tireWidthMm': 135, 'wheels.tireAspectPercent': 30, 'wheels.rimDiameterInches': 20 },
  { 'wheels.tireWidthMm': 275, 'wheels.tireAspectPercent': 30, 'wheels.rimDiameterInches': 20 },
  { 'wheels.tireWidthMm': 275, 'wheels.tireAspectPercent': 55, 'wheels.rimDiameterInches': 14 },
  { 'wheels.tireWidthMm': 175, 'wheels.tireAspectPercent': 65, 'wheels.rimDiameterInches': 14 },
  { 'wheels.tireWidthMm': 225, 'wheels.tireAspectPercent': 45, 'wheels.rimDiameterInches': 17, 'wheels.staggerMm': 50 },
];
const LODS = [0, 1, 2] as const;
interface Combo { readonly label: string; readonly parameters: Record<string, unknown>; readonly lod: 0 | 1 | 2 }
/** Every rim style at every LOD, then the size extremes (and a stagger) at the flattest and deepest rim, every LOD. */
const COMBOS: readonly Combo[] = [
  ...STYLES.flatMap((style) => LODS.map((lod) => ({ label: `${style} lod${lod}`, parameters: { 'wheels.rimStyle': style }, lod }))),
  ...SIZES.flatMap((size, index) =>
    [0, 1].flatMap((depth) =>
      LODS.map((lod) => ({
        label: `size#${index} depth${depth} lod${lod}`,
        parameters: { ...size, 'wheels.rimStyle': STYLES[(index + depth * 5) % STYLES.length], 'wheels.rimDepth': depth },
        lod,
      })),
    ),
  ),
];
/** Front and rear, left and right: the staggered rear tire and the mirrored side have their own meshes. */
const WHEELS = ['front.left', 'front.right', 'rear.left', 'rear.right'] as const;
const assetOf = ({ parameters, lod }: Combo): AssetResult => generateValid(recipeWith(parameters as never, { lod }));

describe('tire seated on the rim', () => {
  it('the bead rests on the flange: radial and axial gap <= 1 mm on both sides, every style, size, depth and LOD', () => {
    for (const combo of COMBOS) {
      const asset = assetOf(combo);
      for (const wheel of WHEELS) {
        const tire = crossSection(part(asset, `wheel.${wheel}.tire`).mesh);
        const rim = crossSection(part(asset, `wheel.${wheel}.rim`).mesh);
        const lowest = Math.min(...tire.map((point) => point.r));
        // The two bead edges (one per side): the tire points at its smallest radius.
        const beads = [...new Map(tire.filter((point) => point.r < lowest + 1e-6).map((point) => [point.x.toFixed(6), point])).values()];
        assert.equal(beads.length, 2, `${combo.label} ${wheel}: one bead edge per side`);
        for (const bead of beads) {
          const flange = rim.reduce((best, point) => (Math.hypot(point.x - bead.x, point.r - bead.r) < Math.hypot(best.x - bead.x, best.r - bead.r) ? point : best));
          assert.ok(Math.abs(flange.x - bead.x) <= MM, `${combo.label} ${wheel}: axial gap ${(Math.abs(flange.x - bead.x) / MM).toFixed(2)} mm at x=${bead.x.toFixed(3)}`);
          assert.ok(Math.abs(flange.r - bead.r) <= MM, `${combo.label} ${wheel}: radial gap ${(Math.abs(flange.r - bead.r) / MM).toFixed(2)} mm at x=${bead.x.toFixed(3)}`);
        }
      }
    }
  });

  it('the tire is a closed solid with consistent outward faces, so nothing shows through it', () => {
    for (const combo of COMBOS) {
      const asset = assetOf(combo);
      for (const wheel of WHEELS) assert.deepEqual(edgeReport(part(asset, `wheel.${wheel}.tire`).mesh), { open: 0, misoriented: 0 }, `${combo.label} ${wheel}`);
      // The geometry inspector (inverted faces, degenerate triangles) stays quiet on every wheel part, flat face included.
      assert.deepEqual(asset.diagnostics.filter((diagnostic) => diagnostic.code.startsWith('GEOM_') && diagnostic.path.includes('.wheel.')).map((diagnostic) => `${diagnostic.code}@${diagnostic.path}`), [], combo.label);
    }
  });

  it('the rim never pokes into the rubber: only the flange edge touches it', () => {
    for (const combo of COMBOS) {
      const asset = assetOf(combo);
      for (const wheel of ['front.left', 'rear.right'] as const) {
        const polygon = tireProfile(part(asset, `wheel.${wheel}.tire`).mesh);
        assert.ok(polygon.length >= 6, `${combo.label} ${wheel}: tire profile found`);
        const inside = crossSection(part(asset, `wheel.${wheel}.rim`).mesh).filter((point) => deepInside(point, polygon, 0.5 * MM));
        assert.equal(inside.length, 0, `${combo.label} ${wheel}: ${inside.length} rim vertices inside the tire`);
      }
    }
  });

  it('the brake disc and caliper stay inside the rim barrel, clear of the rubber, and follow the rim face', () => {
    for (const combo of COMBOS.filter((candidate) => candidate.lod < 2)) {
      const asset = assetOf(combo);
      const rimRadius = computeWheelDimensions(asset.recipe.parameters).rimRadius;
      for (const wheel of ['front.left', 'rear.right'] as const) {
        const polygon = tireProfile(part(asset, `wheel.${wheel}.tire`).mesh);
        for (const name of ['disc', 'caliper']) {
          const points = crossSection(part(asset, `wheel.${wheel}.${name}`).mesh);
          assert.ok(Math.max(...points.map((point) => point.r)) < rimRadius * 0.8, `${combo.label} ${wheel}.${name}: inside the barrel`);
          assert.equal(points.filter((point) => deepInside(point, polygon, 0.5 * MM)).length, 0, `${combo.label} ${wheel}.${name}: not in the rubber`);
        }
      }
    }
    // The brake keeps its place relative to the rim face, wherever the flange puts it: the disc hat is 20 mm behind the outer
    // flange's inner face on a flat rim, and rimDepth * 48 mm further back on a concave one.
    const flat = generateValid(recipeWith({ 'wheels.rimDepth': 0 }));
    const discMaxX = (asset: AssetResult): number => Math.max(...crossSection(part(asset, 'wheel.front.left.disc').mesh).map((point) => point.x));
    const tire = crossSection(part(flat, 'wheel.front.left.tire').mesh);
    const flangeX = Math.max(...tire.filter((point) => point.r < Math.min(...tire.map((candidate) => candidate.r)) + 1e-6).map((point) => point.x));
    assert.ok(Math.abs(discMaxX(flat) - (flangeX - 0.02)) < 1e-5, 'disc sits 20 mm behind the flange on a flat rim');
    assert.ok(Math.abs(discMaxX(flat) - discMaxX(generateValid(recipeWith({ 'wheels.rimDepth': 1 }))) - 0.048) < 1e-5, 'disc follows rimDepth');
  });

  it('whitewall and tread bands still land on the sidewall and the crown (UV v of the tire)', () => {
    const asset = generateValid(recipeWith({ 'wheels.whitewall': true }));
    const { rimRadius, tireRadius, tireWidth } = computeWheelDimensions(asset.recipe.parameters);
    // The sidewall profile is the first run of vertices whose v keeps rising; the hidden liner restarts at v = 0.
    const all = tireProfile(part(asset, 'wheel.front.left.tire').mesh);
    const profile = all.slice(0, all.findIndex((point, index) => index > 0 && point.v < (all[index - 1]?.v ?? 0)));
    const at = (v: number): Point => {
      const next = profile.findIndex((point) => point.v >= v);
      const a = profile[Math.max(0, next - 1)] as Point & { v: number };
      const b = profile[next] as Point & { v: number };
      const t = b.v === a.v ? 0 : (v - a.v) / (b.v - a.v);
      return { x: a.x + t * (b.x - a.x), r: a.r + t * (b.r - a.r) };
    };
    for (const v of [0.4, 0.5, 0.6]) assert.ok(at(v).r > tireRadius - 1e-3 || Math.abs(at(v).x) < tireWidth * 0.35, `v=${v} on the tread`);
    // v = 0.13 ± 0.042 and 0.87 ± 0.042 is the whitewall: it must fall on the sidewall, above the flange and below the shoulder.
    for (const center of [0.13, 0.87]) {
      for (let k = -4; k <= 4; k += 1) {
        const point = at(center + k * 0.01);
        assert.ok(point.r > rimRadius * 1.05 && point.r < tireRadius - 0.1 * (tireRadius - rimRadius) && Math.abs(point.x) > tireWidth * 0.4, `whitewall v=${(center + k * 0.01).toFixed(2)} at r=${point.r.toFixed(3)} x=${point.x.toFixed(3)}`);
      }
    }
  });

  it('the closed tire fits the triangle budget of every preset at every LOD', () => {
    for (const preset of PRESETS) {
      for (const lod of LODS) {
        const asset = generateValid(presetRecipe(preset, lod));
        assert.ok(asset.metrics.triangleCount <= asset.metadata.triangleBudget, `${preset.id} lod${lod}: ${asset.metrics.triangleCount} > ${asset.metadata.triangleBudget}`);
        assert.ok(!asset.diagnostics.some((diagnostic) => diagnostic.code === 'BUDGET_TRIANGLES_EXCEEDED'), `${preset.id} lod${lod}: budget diagnostic`);
      }
    }
  });
});

/** Valid asset for the parameters, or null when the car rejects them (a tall tire in a small arch, say). */
function tryAsset(parameters: Record<string, unknown>, lod: 0 | 1 | 2): AssetResult | null {
  const recipe = recipeWith(parameters as never, { lod });
  const validation = car.validateRecipe(recipe);
  return validation.normalizedRecipe ? car.generate(validation.normalizedRecipe, validation.diagnostics) : null;
}

const geomDiagnostics = (asset: AssetResult): string[] =>
  asset.diagnostics.filter((diagnostic) => diagnostic.code.startsWith('GEOM_') && diagnostic.path.includes('.wheel.')).map((diagnostic) => `${diagnostic.code}@${diagnostic.path}`);

describe('rim parts never stand past the tire', () => {
  it('the steel hubcap stays inside the outer face of the sidewall: tire widths 135–265, profiles 30–80 %, rims 12–19", rimDepth 0 and 1, LOD 0 and 2', () => {
    let checked = 0;
    let tightest = Infinity;
    for (const width of [135, 155, 175, 265]) {
      for (const aspect of [30, 80]) {
        for (const inches of [12, 16, 19]) {
          for (const depth of [0, 1]) {
            for (const lod of [0, 2] as const) {
              const asset = tryAsset({ 'wheels.rimStyle': 'steel-hubcap', 'wheels.tireWidthMm': width, 'wheels.tireAspectPercent': aspect, 'wheels.rimDiameterInches': inches, 'wheels.rimDepth': depth }, lod);
              if (!asset) continue;
              for (const wheel of WHEELS) {
                const tireX = Math.max(...crossSection(part(asset, `wheel.${wheel}.tire`).mesh).map((point) => Math.abs(point.x)));
                const rimX = Math.max(...crossSection(part(asset, `wheel.${wheel}.rim`).mesh).map((point) => Math.abs(point.x)));
                assert.ok(rimX <= tireX, `${width}/${aspect} R${inches} depth ${depth} L${lod} ${wheel}: the cap stands ${((rimX - tireX) / MM).toFixed(1)} mm past the sidewall`);
                tightest = Math.min(tightest, tireX - rimX);
                checked += 1;
              }
            }
          }
        }
      }
    }
    assert.ok(checked >= 150, `${checked} wheels checked`);
    assert.ok(tightest < 0.01, 'the grid does include cases where the cap is limited by the sidewall');
  });

  it('no rim style stands past the sidewall on the narrowest tire with a flat face (the worst case), at every LOD', () => {
    for (const style of STYLES) {
      for (const lod of LODS) {
        const asset = tryAsset({ 'wheels.rimStyle': style, 'wheels.tireWidthMm': 135, 'wheels.tireAspectPercent': 80, 'wheels.rimDiameterInches': 12, 'wheels.rimDepth': 0 }, lod);
        assert.ok(asset, `${style} L${lod}: builds`);
        const tireX = Math.max(...crossSection(part(asset, 'wheel.front.left.tire').mesh).map((point) => point.x));
        const rimX = Math.max(...crossSection(part(asset, 'wheel.front.left.rim').mesh).map((point) => point.x));
        assert.ok(rimX <= tireX, `${style} L${lod}: ${((rimX - tireX) / MM).toFixed(1)} mm past the sidewall`);
      }
    }
  });
});

describe('rim geometry stays well-formed (GEOM_WINDING_MISMATCH on small rims with a flat face)', () => {
  it('the geometry inspector is quiet on every wheel part: rims 12–20" × rimDepth 0 / 0.1 / 1 × LOD 0/1/2 × every style', () => {
    let checked = 0;
    for (const style of STYLES) {
      for (const inches of [12, 13, 14, 16, 20]) {
        for (const depth of [0, 0.1, 1]) {
          for (const lod of LODS) {
            // A 20" rim needs a low profile to fit the arch.
            const asset = tryAsset({ 'wheels.rimStyle': style, 'wheels.rimDiameterInches': inches, 'wheels.rimDepth': depth, ...(inches >= 20 ? { 'wheels.tireAspectPercent': 35 } : {}) }, lod);
            if (!asset) continue;
            assert.deepEqual(geomDiagnostics(asset), [], `${style} R${inches} depth ${depth} L${lod}`);
            checked += 1;
          }
        }
      }
    }
    assert.ok(checked >= 400, `${checked} combinations checked`);
  });
});
