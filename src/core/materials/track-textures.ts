// Tileable PBR ground and wall textures of the play circuit, baked on the CPU (ADR-02).
// Core surface patterns ported from GLSL Studies (MIT, © 2026 Gökay Aydoğan) — https://github.com/gokayfem/glsl-studies
// - asphalt:  urban/lib/01_asphalt_aggregate_and_tar_crack.glsl (two Voronoi stone sizes in bitumen, tar cracks, polished crests).
// - grass:    fungi_marine/lib/04_sphagnum_moss_star_carpet.glsl (star-headed tufts, dark peat in the hollows).
// - concrete: urban/lib/02_board_formed_architectural_concrete.glsl (mottling, bug holes, tie holes, board seams).
// - bump:     urban/lib/03_retroreflective_road_paint_beads.glsl (worn yellow thermoplastic with glass beads).
// Original procedural additions (no external source):
// - gravel:   multi-scale rounded Voronoi quarry pebbles for escape shoulders.
// - curb:     alternating red/white painted concrete racing curbs with drainage ribs, expansion joints and tire scuffs.
// Normal, height and packed occlusion-roughness-metalness (ORM) maps are derived from the same periodic heightfield.
// See THIRD_PARTY_NOTICES.md and docs/materials/porting-log.md.
import { fbm, hash2, smoothstep, voronoi2D, type VoronoiSample } from './noise';

export type TrackTextureKind = 'asphalt' | 'grass' | 'gravel' | 'curb' | 'concrete' | 'bump';

export interface TrackTexture {
  readonly size: number;
  /** sRGB albedo, RGBA8, tileable in both directions. */
  readonly color: Uint8Array<ArrayBuffer>;
  /** OpenGL (+Y) tangent-space normal map derived from the heightfield, RGBA8, tileable. */
  readonly normal: Uint8Array<ArrayBuffer>;
  /** Linear normalized heightfield (R = G = B = height, A = 255), RGBA8, tileable. */
  readonly height: Uint8Array<ArrayBuffer>;
  /** Linear packed PBR map (R = ambient occlusion, G = roughness, B = metalness, A = 255), RGBA8, tileable. */
  readonly occlusionRoughnessMetalness: Uint8Array<ArrayBuffer>;
}

type Rgb = readonly [number, number, number];

interface TexelSample {
  readonly albedo: Rgb;
  readonly height: number;
  readonly roughness: number;
  readonly metalness: number;
}

const NORMAL_STRENGTH_BY_KIND: Readonly<Record<TrackTextureKind, number>> = {
  asphalt: 1.45,
  grass: 1.55,
  gravel: 1.85,
  curb: 1.35,
  concrete: 1.4,
  bump: 1.35,
};

const clampUnit = (value: number): number => Math.min(1, Math.max(0, value));
const encodeByte = (value: number): number => Math.round(clampUnit(value) * 255);
const encodeSrgb = (linear: number): number => Math.round(clampUnit(linear) ** (1 / 2.2) * 255);

const mixRgb = (a: Rgb, b: Rgb, t: number): Rgb => [
  a[0] + (b[0] - a[0]) * t,
  a[1] + (b[1] - a[1]) * t,
  a[2] + (b[2] - a[2]) * t,
];

const sampleVoronoi = (u: number, v: number, scale: number, jitter: number, seed: number): VoronoiSample => {
  const result: VoronoiSample = { edge: 0, f1: 0, cellId: 0 };
  voronoi2D(u * scale, v * scale, jitter, seed, scale, scale, result);
  return result;
};

function asphalt(u: number, v: number, seed: number): TexelSample {
  const coarse = sampleVoronoi(u, v, 44, 0.72, seed);
  const coarseStone = coarse.cellId > 0.2 ? smoothstep(0.05, 0.25, coarse.edge) : 0;
  const medium = sampleVoronoi(u, v, 96, 0.72, seed + 7);
  const mediumStone = medium.cellId > 0.18 ? smoothstep(0.05, 0.24, medium.edge) * 0.65 : 0;
  const stone = Math.max(coarseStone, mediumStone);
  const grit = fbm(u, v, 64, seed + 11, 3);

  // Subtle sealed tar hairline cracks meandering across the surface.
  const crackField = Math.abs(fbm(u, v, 5, seed + 19, 3) - 0.5);
  const crack = 1 - smoothstep(0.008, 0.026, crackField);

  const binder = mixRgb([0.02, 0.021, 0.024], [0.04, 0.041, 0.044], grit);
  const tone = coarseStone >= mediumStone ? coarse.cellId : medium.cellId;
  const rock = mixRgb([0.042, 0.044, 0.049], [0.135, 0.132, 0.128], tone * tone);
  const worn = 1 + smoothstep(0.75, 1, coarseStone) * 0.3 + (fbm(u, v, 3, seed + 29) - 0.5) * 0.45;
  const baseAlbedo = mixRgb(binder, rock, stone * 0.85);
  const crackedAlbedo = mixRgb(baseAlbedo, [0.014, 0.014, 0.016], crack * 0.75);

  const height = clampUnit(0.14 + stone * 0.68 + grit * 0.18 - crack * 0.22);
  const polish = smoothstep(0.55, 0.98, coarseStone) * 0.2;
  const roughness = clampUnit(0.88 - stone * 0.22 - polish + crack * 0.08);
  return {
    albedo: [crackedAlbedo[0] * worn, crackedAlbedo[1] * worn, crackedAlbedo[2] * worn],
    height,
    roughness,
    metalness: 0,
  };
}

function sampleStarTuft(u: number, v: number, cells: number, seed: number): { readonly tip: number; readonly variety: number } {
  const x = u * cells;
  const y = v * cells;
  let tip = 0;
  let variety = 0;
  for (let offsetY = -1; offsetY <= 1; offsetY += 1) {
    for (let offsetX = -1; offsetX <= 1; offsetX += 1) {
      const cellX = ((Math.floor(x) + offsetX) % cells + cells) % cells;
      const cellY = ((Math.floor(y) + offsetY) % cells + cells) % cells;
      const dx = x - (Math.floor(x) + offsetX + 0.2 + 0.6 * hash2(cellX, cellY, seed));
      const dy = y - (Math.floor(y) + offsetY + 0.2 + 0.6 * hash2(cellX, cellY, seed + 1));
      const id = hash2(cellX, cellY, seed + 2);
      const arms = id > 0.5 ? 6 : 5;
      const reach = 0.85 * (0.62 + 0.38 * Math.abs(Math.cos((Math.atan2(dy, dx) * arms) / 2 + id * 6.283)) ** 2);
      const value = Math.max(0, 1 - Math.hypot(dx, dy) / reach);
      if (value > tip) {
        tip = value;
        variety = id;
      }
    }
  }
  return { tip, variety };
}

function grass(u: number, v: number, seed: number): TexelSample {
  const primary = sampleStarTuft(u, v, 22, seed);
  const secondary = sampleStarTuft(u, v, 36, seed + 41);
  const tip = Math.max(primary.tip, secondary.tip * 0.78);
  const variety = primary.tip >= secondary.tip * 0.78 ? primary.variety : secondary.variety;
  const fine = fbm(u, v, 80, seed + 5, 3);
  const leaf = mixRgb(mixRgb([0.03, 0.085, 0.012], [0.135, 0.28, 0.036], tip), [0.2, 0.25, 0.05], variety * 0.42);
  const albedo = mixRgb([0.026, 0.042, 0.015], leaf, smoothstep(0, 0.3, tip));
  const patch = 0.8 + fbm(u, v, 4, seed + 9) * 0.45;
  const speck = 0.85 + fine * 0.3;

  const height = clampUnit(tip * 0.78 + fine * 0.22);
  const roughness = clampUnit(0.95 - tip * 0.16 + (fine - 0.5) * 0.06);
  return {
    albedo: [albedo[0] * patch * speck, albedo[1] * patch * speck, albedo[2] * patch * speck],
    height,
    roughness,
    metalness: 0,
  };
}

function gravel(u: number, v: number, seed: number): TexelSample {
  const large = sampleVoronoi(u, v, 18, 0.82, seed);
  const medium = sampleVoronoi(u, v, 38, 0.8, seed + 13);
  const fine = sampleVoronoi(u, v, 82, 0.76, seed + 31);

  const largeStone = smoothstep(0.03, 0.26, large.edge);
  const mediumStone = smoothstep(0.04, 0.24, medium.edge) * 0.82;
  const fineStone = smoothstep(0.04, 0.22, fine.edge) * 0.56;
  const stoneMask = Math.max(largeStone, Math.max(mediumStone, fineStone));

  const dominantId = largeStone >= mediumStone ? large.cellId : medium.cellId;
  const dome = Math.sqrt(clampUnit(stoneMask));
  const mineralBase = mixRgb([0.32, 0.26, 0.19], [0.58, 0.5, 0.38], dominantId);
  const warmTint = mixRgb(mineralBase, [0.46, 0.39, 0.29], fbm(u, v, 6, seed + 17) * 0.5);
  const grit = fbm(u, v, 64, seed + 23, 2);
  const creviceColor: Rgb = [0.16, 0.13, 0.095];
  const shaded = mixRgb(creviceColor, [warmTint[0] * (0.88 + grit * 0.24), warmTint[1] * (0.88 + grit * 0.24), warmTint[2] * (0.88 + grit * 0.24)], smoothstep(0.08, 0.65, dome));

  const height = clampUnit(dome * 0.82 + grit * 0.18);
  const roughness = clampUnit(0.95 - dome * 0.16 + (grit - 0.5) * 0.06);
  return { albedo: shaded, height, roughness, metalness: 0 };
}

function curb(u: number, v: number, seed: number): TexelSample {
  const periodicU = ((u % 1) + 1) % 1;
  const periodicV = ((v % 1) + 1) % 1;
  const stripe = periodicU < 0.5;
  // Expansion joint seams every half tile (at each red/white block boundary).
  const jointDistance = Math.min(Math.abs(periodicU - 0.5), Math.min(periodicU, 1 - periodicU));
  const jointSeam = 1 - smoothstep(0.008, 0.025, jointDistance);

  // Longitudinal drainage ribs and concrete texture underneath the paint.
  const ribPhase = Math.abs((((periodicV * 6) % 1) + 1) % 1 - 0.5);
  const ribGroove = 1 - smoothstep(0.08, 0.18, ribPhase);
  const concreteNoise = fbm(u, v, 36, seed + 7, 3);
  const chipNoise = fbm(u, v, 14, seed + 29, 3);
  const edgeWear = smoothstep(0.68, 0.82, chipNoise + (periodicV < 0.15 || periodicV > 0.85 ? 0.14 : 0));

  const paintBase: Rgb = stripe ? [0.64, 0.09, 0.07] : [0.76, 0.74, 0.69];
  const bareConcrete: Rgb = [0.34, 0.34, 0.33];
  const painted = mixRgb(paintBase, bareConcrete, edgeWear * 0.75);

  // Dark tire rubber scuffs brushing across the racing side of the curb.
  const scuffBand = smoothstep(0.45, 0.02, periodicV) * smoothstep(0.48, 0.78, fbm(u, v, 8, seed + 53, 2));
  const scuffed = mixRgb(painted, [0.06, 0.06, 0.065], scuffBand * 0.55);
  const grooved = mixRgb(scuffed, [scuffed[0] * 0.65, scuffed[1] * 0.65, scuffed[2] * 0.65], jointSeam * 0.7 + ribGroove * 0.28);
  const mottled = 0.9 + concreteNoise * 0.2;

  const height = clampUnit(0.62 + (concreteNoise - 0.5) * 0.22 - ribGroove * 0.2 - jointSeam * 0.42 - edgeWear * 0.12);
  const roughness = clampUnit(0.58 + edgeWear * 0.26 + jointSeam * 0.25 - scuffBand * 0.12 + (concreteNoise - 0.5) * 0.08);
  return {
    albedo: [grooved[0] * mottled, grooved[1] * mottled, grooved[2] * mottled],
    height,
    roughness,
    metalness: 0,
  };
}

function concrete(u: number, v: number, seed: number): TexelSample {
  const pores = sampleVoronoi(u, v, 28, 0.9, seed);
  const hole = pores.cellId > 0.8 ? 1 - smoothstep(0.08, 0.22, pores.f1) : 0;
  const mottle = fbm(u, v, 5, seed + 3);
  const grain = fbm(u, v, 48, seed + 4, 3);
  const seam = 1 - smoothstep(0, 0.022, Math.abs((((v * 4) % 1) + 1) % 1 - 0.5));

  // Formwork tie-rod dimples on a 2x2 tile grid.
  const tieU = Math.abs((((u * 2) % 1) + 1) % 1 - 0.5);
  const tieV = Math.abs((((v * 2) % 1) + 1) % 1 - 0.5);
  const tieDimple = 1 - smoothstep(0.035, 0.065, Math.hypot(tieU, tieV));

  // Near white so the barrier's per-instance tint (red or white) multiplies cleanly.
  const shade = 0.63 + mottle * 0.38 + (grain - 0.5) * 0.18 - hole * 0.3 - seam * 0.14 - tieDimple * 0.24;
  const height = clampUnit(0.58 + (grain - 0.5) * 0.22 - hole * 0.45 - seam * 0.22 - tieDimple * 0.38);
  const roughness = clampUnit(0.76 + (1 - mottle) * 0.1 + hole * 0.14 + seam * 0.1 + tieDimple * 0.12);
  return { albedo: [shade, shade, shade * 0.98], height, roughness, metalness: 0 };
}

function bump(u: number, v: number, seed: number): TexelSample {
  const wobble = (fbm(u, v, 16, seed, 3) - 0.5) * 0.05;
  const painted = ((((u + v) * 2 + wobble) % 1) + 1) % 1 < 0.5;
  const scuff = smoothstep(0.45, 0.8, fbm(u, v, 7, seed + 2));
  const beadSample = sampleVoronoi(u, v, 64, 0.64, seed + 6);
  const bead = painted && beadSample.cellId > 0.55 ? 1 - smoothstep(0.12, 0.3, beadSample.f1) : 0;
  const base: Rgb = painted
    ? mixRgb([0.82, 0.54, 0.032], [0.56, 0.39, 0.055], scuff * 0.7)
    : mixRgb([0.015, 0.015, 0.018], [0.034, 0.034, 0.038], scuff);
  const height = clampUnit((painted ? 0.62 : 0.38) + bead * 0.36);
  const roughness = clampUnit((painted ? 0.56 + scuff * 0.12 : 0.86) - bead * 0.34);
  return { albedo: mixRgb(base, [0.95, 0.9, 0.7], bead * 0.7), height, roughness, metalness: 0 };
}

const PATTERNS: Readonly<Record<TrackTextureKind, (u: number, v: number, seed: number) => TexelSample>> = {
  asphalt,
  grass,
  gravel,
  curb,
  concrete,
  bump,
};

/**
 * Generates deterministic, tileable PBR maps (albedo, tangent-space normal, height and packed ORM)
 * on the CPU with zero GPU or DOM dependencies.
 */
export function bakeTrackTexture(kind: TrackTextureKind, size: number, seed: number): TrackTexture {
  const pixelCount = size * size;
  const color = new Uint8Array(pixelCount * 4);
  const normal = new Uint8Array(pixelCount * 4);
  const height = new Uint8Array(pixelCount * 4);
  const occlusionRoughnessMetalness = new Uint8Array(pixelCount * 4);
  const heightGrid = new Float32Array(pixelCount);
  const roughnessGrid = new Float32Array(pixelCount);
  const metalnessGrid = new Float32Array(pixelCount);
  const pattern = PATTERNS[kind];

  for (let y = 0; y < size; y += 1) {
    const v = (y + 0.5) / size;
    for (let x = 0; x < size; x += 1) {
      const sample = pattern((x + 0.5) / size, v, seed);
      const index = y * size + x;
      const offset = index * 4;
      color[offset] = encodeSrgb(sample.albedo[0]);
      color[offset + 1] = encodeSrgb(sample.albedo[1]);
      color[offset + 2] = encodeSrgb(sample.albedo[2]);
      color[offset + 3] = 255;

      const heightByte = encodeByte(sample.height);
      height[offset] = heightByte;
      height[offset + 1] = heightByte;
      height[offset + 2] = heightByte;
      height[offset + 3] = 255;

      heightGrid[index] = sample.height;
      roughnessGrid[index] = sample.roughness;
      metalnessGrid[index] = sample.metalness;
    }
  }

  const reliefStrength = NORMAL_STRENGTH_BY_KIND[kind];
  const heightAt = (x: number, y: number): number => heightGrid[((y + size) % size) * size + ((x + size) % size)] ?? 0;

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      const topLeft = heightAt(x - 1, y - 1);
      const top = heightAt(x, y - 1);
      const topRight = heightAt(x + 1, y - 1);
      const left = heightAt(x - 1, y);
      const center = heightAt(x, y);
      const right = heightAt(x + 1, y);
      const bottomLeft = heightAt(x - 1, y + 1);
      const bottom = heightAt(x, y + 1);
      const bottomRight = heightAt(x + 1, y + 1);

      // 3x3 Sobel gradient in OpenGL (+Y) tangent space.
      const sobelX = topRight + 2 * right + bottomRight - (topLeft + 2 * left + bottomLeft);
      const sobelY = bottomLeft + 2 * bottom + bottomRight - (topLeft + 2 * top + topRight);
      const nx = -sobelX * reliefStrength * 0.55;
      const ny = sobelY * reliefStrength * 0.55;
      const invLength = 1 / Math.hypot(nx, ny, 1);

      const index = y * size + x;
      const offset = index * 4;
      normal[offset] = encodeByte(nx * invLength * 0.5 + 0.5);
      normal[offset + 1] = encodeByte(ny * invLength * 0.5 + 0.5);
      normal[offset + 2] = encodeByte(invLength * 0.5 + 0.5);
      normal[offset + 3] = 255;

      // Ambient occlusion from local height cavity (R), per-texel roughness (G), metalness (B).
      const neighborMean = (topLeft + top + topRight + left + right + bottomLeft + bottom + bottomRight) * 0.125;
      const cavity = Math.max(0, neighborMean - center);
      const ambientOcclusion = clampUnit(1 - cavity * reliefStrength * 1.4 - Math.max(0, 0.3 - center) * 0.22);
      const roughness = clampUnit((roughnessGrid[index] ?? 0.85) + cavity * 0.14);
      const metalness = clampUnit(metalnessGrid[index] ?? 0);

      occlusionRoughnessMetalness[offset] = encodeByte(ambientOcclusion);
      occlusionRoughnessMetalness[offset + 1] = encodeByte(roughness);
      occlusionRoughnessMetalness[offset + 2] = encodeByte(metalness);
      occlusionRoughnessMetalness[offset + 3] = 255;
    }
  }

  return { size, color, normal, height, occlusionRoughnessMetalness };
}
