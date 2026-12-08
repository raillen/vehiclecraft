// Floor panels, contoured fender aprons and inner wheel-house tubs of the engine bay and the cargo bay.
import type { MeshData } from '../../../../model/assets/contract';
import { createMeshBuilder, finalizeMesh, mergeMeshes, pushTriangle, pushVertex } from '../../../../core/geometry/mesh-math';
import { buildBoxMesh, buildExtrudedOutlineMesh, createSurfaceFrame, type OutlinePoint } from '../../../shared/panel';
import { normalizePolygon } from '../../../shared/polygon';

/**
 * Builds a contoured inner wall following the curved body plan-view `outerXAt(z)`,
 * sloped upper edge `topYAt(z)`, and arched lower boundary `bottomYAt(z)` (which curves
 * strictly ABOVE wheel arch cutouts so the apron NEVER enters or occludes the wheels).
 */
export function buildContouredInnerApron(
  side: 1 | -1,
  zs: readonly number[],
  outerXAt: (z: number) => number,
  topYAt: (z: number) => number,
  bottomYAt: (z: number) => number,
  shelfInnerX: number,
  wallThickness = 0.022,
  includeOuterBack = true,
): MeshData {
  const b = createMeshBuilder();
  const n = zs.length;
  const emitTri = (
    pa: readonly [number, number, number],
    pb: readonly [number, number, number],
    pc: readonly [number, number, number],
    tx: number,
    ty: number,
    tz: number,
  ): void => {
    const ux = pb[0] - pa[0];
    const uy = pb[1] - pa[1];
    const uz = pb[2] - pa[2];
    const vx = pc[0] - pa[0];
    const vy = pc[1] - pa[1];
    const vz = pc[2] - pa[2];
    let cx = uy * vz - uz * vy;
    let cy = uz * vx - ux * vz;
    let cz = ux * vy - uy * vx;
    const len = Math.hypot(cx, cy, cz);
    if (len < 1e-8) return;
    const flip = cx * tx + cy * ty + cz * tz < 0;
    if (flip) {
      cx = -cx;
      cy = -cy;
      cz = -cz;
    }
    const nx = cx / len;
    const ny = cy / len;
    const nz = cz / len;
    const ia = pushVertex(b, pa[0], pa[1], pa[2], nx, ny, nz, 0, 0);
    const ib = pushVertex(b, pb[0], pb[1], pb[2], nx, ny, nz, 1, 0);
    const ic = pushVertex(b, pc[0], pc[1], pc[2], nx, ny, nz, 1, 1);
    if (flip) pushTriangle(b, ia, ic, ib);
    else pushTriangle(b, ia, ib, ic);
  };

  const emitStrip = (
    p00: readonly [number, number, number],
    p01: readonly [number, number, number],
    p11: readonly [number, number, number],
    p10: readonly [number, number, number],
    tx: number,
    ty: number,
    tz: number,
  ): void => {
    emitTri(p00, p01, p11, tx, ty, tz);
    emitTri(p00, p11, p10, tx, ty, tz);
  };

  for (let i = 0; i < n - 1; i += 1) {
    const z0 = zs[i] as number;
    const z1 = zs[i + 1] as number;
    const x0 = Math.max(0.16, outerXAt(z0));
    const x1 = Math.max(0.16, outerXAt(z1));
    const y0 = topYAt(z0);
    const y1 = topYAt(z1);
    const b0 = Math.min(y0, bottomYAt(z0));
    const b1 = Math.min(y1, bottomYAt(z1));
    const xi0 = Math.max(0.12, x0 - wallThickness);
    const xi1 = Math.max(0.12, x1 - wallThickness);
    const s0 = Math.min(x0, Math.max(0.12, shelfInnerX));
    const s1 = Math.min(x1, Math.max(0.12, shelfInnerX));

    // Only emit vertical apron wall where top edge sits above the wheel-arch clearance boundary
    if (y0 - b0 > 0.004 || y1 - b1 > 0.004) {
      // Inward-facing vertical apron wall (visible from inside engine bay or trunk)
      emitStrip(
        [side * xi0, b0, z0],
        [side * xi0, y0, z0],
        [side * xi1, y1, z1],
        [side * xi1, b1, z1],
        -side,
        0,
        0,
      );
      if (includeOuterBack) {
        emitStrip(
          [side * x0, b0, z0],
          [side * x1, b1, z1],
          [side * x1, y1, z1],
          [side * x0, y0, z0],
          side,
          0,
          0,
        );
      }
    }
    // Top shoulder flange bridging cleanly from outer fender edge inward to the opening edge
    emitStrip(
      [side * x0, y0, z0],
      [side * s0, y0, z0],
      [side * s1, y1, z1],
      [side * x1, y1, z1],
      0,
      1,
      0,
    );
    if (includeOuterBack) {
      emitStrip(
        [side * x0, y0 - 0.012, z0],
        [side * x1, y1 - 0.012, z1],
        [side * s1, y1 - 0.012, z1],
        [side * s0, y0 - 0.012, z0],
        0,
        -1,
        0,
      );
    }
  }
  return finalizeMesh(b);
}

/**
 * Generates sorted Z stations along `[zMin, zMax]` with extra density around a wheel arch
 * so the contoured fender apron hugs the circular wheel-arch clearance curve tightly.
 */
export function sampleApronZ(zMin: number, zMax: number, axleZ: number, archR: number, baseSteps: number, detailed: boolean): number[] {
  const raw: number[] = [];
  for (let k = 0; k <= baseSteps; k += 1) {
    raw.push(zMin + ((zMax - zMin) * k) / baseSteps);
  }
  const archOffsets = detailed
    ? [-1.01, -0.995, -0.78, -0.45, 0, 0.45, 0.78, 0.995, 1.01]
    : baseSteps >= 2
      ? [-1.01, -0.995, -0.45, 0.45, 0.995, 1.01]
      : [-1.01, -0.995, 0, 0.995, 1.01];
  for (const f of archOffsets) {
    const z = axleZ + f * archR;
    if (z > zMin + 0.003 && z < zMax - 0.003) raw.push(z);
  }
  raw.sort((a, b) => a - b);
  const out: number[] = [];
  for (const z of raw) {
    const prev = out[out.length - 1];
    if (prev === undefined || z - prev > 0.002) out.push(z);
  }
  return out;
}

/**
 * Full-width left & right outboard floor panels bridging from the center floor pan (`innerX`)
 * out to the contoured outer fender wall (`outerXAt(z)`) across any Z span outside the wheel arch.
 */
export function buildOutboardFloorPair(
  zStart: number,
  zEnd: number,
  floorYVal: number,
  thickness: number,
  innerX: number,
  outerXAt: (z: number) => number,
): MeshData[] {
  if (zEnd - zStart < 0.015) return [];
  const zMid = (zStart + zEnd) * 0.5;
  // A box covers the whole span, so it must stop at the narrowest skin of the span (the nose and tail narrow in plan).
  let minOuterX = Infinity;
  // Sample the box's real span (it overhangs each end by 6 mm).
  for (let k = 0; k <= 6; k += 1) minOuterX = Math.min(minOuterX, outerXAt(zStart - 0.006 + ((zEnd - zStart + 0.012) * k) / 6));
  const xIn = Math.max(0.14, innerX - 0.014);
  if (minOuterX - xIn < 0.012) return []; // The skin is already narrower than the inboard floor here.
  const xOut = minOuterX;
  const w = xOut - xIn;
  const xCenter = xIn + w * 0.5;
  const len = zEnd - zStart + 0.012;
  return [
    buildBoxMesh([xCenter, floorYVal, zMid], [w, thickness, len]),
    buildBoxMesh([-xCenter, floorYVal, zMid], [w, thickness, len]),
  ];
}

/**
 * Hollow automotive inner wheel-house enclosure:
 * 1) Inboard vertical arch bulkhead strictly INBOARD of the tire's inner sidewall (NEVER touches tire/rim);
 * 2) Curved over-arch ceiling shell at `r = archRadius` wrapping strictly OUTSIDE the tire radius
 *    from the inboard bulkhead out to the outer fender apron, with vertical end drops down to `floorY`
 *    at `|z - axleZ| >= archRadius` so the wheel-house tub seals tightly to the bay floor.
 */
export function buildWheelHouseTub(
  side: 1 | -1,
  axleZ: number,
  hubY: number,
  archRadius: number,
  floorY: number,
  maxTopY: number,
  inboardWallX: number,
  outerFenderXAt: (z: number) => number,
  zMin: number,
  zMax: number,
  segments: number,
): MeshData | null {
  const outerAtAxle = outerFenderXAt(axleZ);
  if (outerAtAxle - inboardWallX < 0.03) return null;
  const zLeft = Math.max(zMin, axleZ - archRadius);
  const zRight = Math.min(zMax, axleZ + archRadius);
  if (zRight - zLeft < 0.06) return null;

  const pieces: MeshData[] = [];
  const wallThick = 0.022;
  const xWallInner = Math.max(0.18, inboardWallX - wallThick);

  // 1) Inboard vertical wheel-house bulkhead (strictly inboard of the tire's inner sidewall!)
  if (segments <= 3) {
    const topY = Math.max(floorY + 0.06, Math.min(maxTopY, hubY + archRadius * 0.94));
    const midX = side * (xWallInner + wallThick * 0.5);
    pieces.push(buildBoxMesh([midX, (floorY + topY) * 0.5, (zLeft + zRight) * 0.5], [wallThick, topY - floorY, zRight - zLeft]));
  } else {
    const steps = Math.max(6, segments);
    const raw: OutlinePoint[] = [];
    for (let k = 0; k <= steps; k += 1) {
      const z = zRight - ((zRight - zLeft) * k) / steps;
      const dz = z - axleZ;
      const y = Math.max(floorY + 0.015, Math.min(maxTopY, hubY + Math.sqrt(Math.max(0, archRadius * archRadius - dz * dz))));
      raw.push([-z, y]);
    }
    raw.push([-zLeft, floorY], [-zRight, floorY]);
    const outline = normalizePolygon(raw) as OutlinePoint[];
    if (outline.length >= 3) {
      const xStart = side === 1 ? xWallInner : -inboardWallX;
      pieces.push(
        buildExtrudedOutlineMesh({
          outline,
          frame: createSurfaceFrame([xStart, 0, 0], [1, 0, 0], [0, 1, 0]),
          depth: wallThick,
          includeBack: true,
        }),
      );
    }
  }

  // 2) Hollow over-arch ceiling shell (every vertex lies strictly at r >= archRadius OUTSIDE the tire!)
  const archSteps = Math.max(3, segments);
  const b = createMeshBuilder();
  const pts: { z: number; y: number; outX: number; ny: number; nz: number }[] = [];
  const outXRight = Math.max(inboardWallX + 0.01, outerFenderXAt(zRight) + 0.006);
  if (zRight >= axleZ + archRadius - 0.012) {
    pts.push({ z: zRight, y: floorY - 0.004, outX: outXRight, ny: 0, nz: 1 });
  }
  for (let k = 0; k <= archSteps; k += 1) {
    const z = zRight - ((zRight - zLeft) * k) / archSteps;
    const dz = z - axleZ;
    const dy = Math.sqrt(Math.max(0, archRadius * archRadius - dz * dz));
    const y = Math.max(floorY + 0.015, hubY + dy);
    const outX = Math.max(inboardWallX + 0.01, outerFenderXAt(z) + 0.006);
    const invR = 1 / Math.max(1e-4, Math.hypot(dz, dy));
    pts.push({ z, y, outX, ny: dy * invR, nz: dz * invR });
  }
  const outXLeft = Math.max(inboardWallX + 0.01, outerFenderXAt(zLeft) + 0.006);
  if (zLeft <= axleZ - archRadius + 0.012) {
    pts.push({ z: zLeft, y: floorY - 0.004, outX: outXLeft, ny: 0, nz: -1 });
  }
  for (let k = 0; k < pts.length - 1; k += 1) {
    const p0 = pts[k]!;
    const p1 = pts[k + 1]!;
    const pa: readonly [number, number, number] = [side * xWallInner, p0.y, p0.z];
    const pb: readonly [number, number, number] = [side * p0.outX, p0.y, p0.z];
    const pc: readonly [number, number, number] = [side * p1.outX, p1.y, p1.z];
    const pd: readonly [number, number, number] = [side * xWallInner, p1.y, p1.z];
    const tx = 0;
    const ty = (p0.ny + p1.ny) * 0.5;
    const tz = (p0.nz + p1.nz) * 0.5;
    const emit = (
      q0: readonly [number, number, number],
      q1: readonly [number, number, number],
      q2: readonly [number, number, number],
    ): void => {
      const ux = q1[0] - q0[0];
      const uy = q1[1] - q0[1];
      const uz = q1[2] - q0[2];
      const vx = q2[0] - q0[0];
      const vy = q2[1] - q0[1];
      const vz = q2[2] - q0[2];
      let cx = uy * vz - uz * vy;
      let cy = uz * vx - ux * vz;
      let cz = ux * vy - uy * vx;
      const len = Math.hypot(cx, cy, cz);
      if (len < 1e-8) return;
      const flip = cx * tx + cy * ty + cz * tz < 0;
      if (flip) {
        cx = -cx;
        cy = -cy;
        cz = -cz;
      }
      const nx = cx / len;
      const ny = cy / len;
      const nz = cz / len;
      const i0 = pushVertex(b, q0[0], q0[1], q0[2], nx, ny, nz, 0, 0);
      const i1 = pushVertex(b, q1[0], q1[1], q1[2], nx, ny, nz, 1, 0);
      const i2 = pushVertex(b, q2[0], q2[1], q2[2], nx, ny, nz, 1, 1);
      if (flip) pushTriangle(b, i0, i2, i1);
      else pushTriangle(b, i0, i1, i2);
    };
    emit(pa, pb, pc);
    emit(pa, pc, pd);
  }
  const roofShell = finalizeMesh(b);
  if (roofShell.indices.length > 0) pieces.push(roofShell);

  return pieces.length > 0 ? mergeMeshes(pieces) : null;
}
