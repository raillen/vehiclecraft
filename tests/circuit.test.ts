// Pirulito circuit (ADR-27): the lap geometry the scene drapes and the physics walls follow.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { groundHeight } from '../src/model/play/drive-physics';
import {
  CIRCUIT_CENTERLINE,
  CIRCUIT_HALF_WIDTH_METERS,
  CIRCUIT_INNER_EDGE,
  CIRCUIT_INNER_KERB_EDGE,
  CIRCUIT_LENGTH_METERS,
  CIRCUIT_OUTER_EDGE,
  CIRCUIT_OUTWARD_NORMALS,
  CIRCUIT_PIRULITO_POSITION,
  CIRCUIT_SAMPLE_COUNT,
  CIRCUIT_START,
  CIRCUIT_TANGENTS,
  CIRCUIT_WALLS,
  circuitSampleDelta,
  nearestCircuitSampleIndex,
} from '../src/model/play/circuit';

const distanceBetween = (a: readonly [number, number], b: readonly [number, number]): number => Math.hypot(a[0] - b[0], a[1] - b[1]);

/** Even-odd ray cast against the centreline ring. */
const isInsideLap = (point: readonly [number, number]): boolean => {
  let inside = false;
  CIRCUIT_CENTERLINE.forEach((vertex, index) => {
    const previous = CIRCUIT_CENTERLINE[(index + CIRCUIT_CENTERLINE.length - 1) % CIRCUIT_CENTERLINE.length] as readonly [number, number];
    if ((vertex[1] > point[1]) !== (previous[1] > point[1]) && point[0] < ((previous[0] - vertex[0]) * (point[1] - vertex[1])) / (previous[1] - vertex[1]) + vertex[0]) inside = !inside;
  });
  return inside;
};

describe('Pirulito circuit', () => {
  it('is a closed lap of a driveable length with even sample spacing', () => {
    assert.ok(CIRCUIT_LENGTH_METERS > 750 && CIRCUIT_LENGTH_METERS < 1020, `lap length ${CIRCUIT_LENGTH_METERS} m`);
    assert.equal(CIRCUIT_CENTERLINE.length, CIRCUIT_SAMPLE_COUNT);
    const spacings = CIRCUIT_CENTERLINE.map((point, index) => distanceBetween(point, CIRCUIT_CENTERLINE[(index + 1) % CIRCUIT_CENTERLINE.length] as readonly [number, number]));
    assert.ok(Math.min(...spacings) > 0.6 && Math.max(...spacings) < 3.2, `spacing ${Math.min(...spacings).toFixed(2)}..${Math.max(...spacings).toFixed(2)} m`);
  });

  it('keeps the asphalt edges at half width on both sides of every sample', () => {
    CIRCUIT_CENTERLINE.forEach((center, index) => {
      assert.ok(Math.abs(distanceBetween(center, CIRCUIT_INNER_EDGE[index] as readonly [number, number]) - CIRCUIT_HALF_WIDTH_METERS) < 1e-6);
      assert.ok(Math.abs(distanceBetween(center, CIRCUIT_OUTER_EDGE[index] as readonly [number, number]) - CIRCUIT_HALF_WIDTH_METERS) < 1e-6);
      const tangent = CIRCUIT_TANGENTS[index] as readonly [number, number];
      assert.ok(Math.abs(Math.hypot(tangent[0], tangent[1]) - 1) < 1e-9);
      // Outward is one consistent side of the tangent on every sample (no flips on the near-radial Afonso
      // Pena legs), and the inner edge lies inside the lap polygon while the outer edge lies outside it.
      // (Distance to the origin cannot judge this: on the radial legs both edges sit ~equidistant.)
      const normal = CIRCUIT_OUTWARD_NORMALS[index] as readonly [number, number];
      const nextNormal = CIRCUIT_OUTWARD_NORMALS[(index + 1) % CIRCUIT_OUTWARD_NORMALS.length] as readonly [number, number];
      assert.ok(normal[0] * nextNormal[0] + normal[1] * nextNormal[1] > 0.9, `normal flip at sample ${index}`);
      assert.ok(isInsideLap(CIRCUIT_INNER_EDGE[index] as readonly [number, number]), `inner edge outside the lap at sample ${index}`);
      assert.ok(!isInsideLap(CIRCUIT_OUTER_EDGE[index] as readonly [number, number]), `outer edge inside the lap at sample ${index}`);
    });
  });

  it('never folds: every turn radius stays above the half width plus a margin', () => {
    let minimumRadius = Number.POSITIVE_INFINITY;
    for (let index = 0; index < CIRCUIT_CENTERLINE.length; index += 1) {
      const before = CIRCUIT_CENTERLINE[(index + CIRCUIT_CENTERLINE.length - 8) % CIRCUIT_CENTERLINE.length] as readonly [number, number];
      const center = CIRCUIT_CENTERLINE[index] as readonly [number, number];
      const after = CIRCUIT_CENTERLINE[(index + 8) % CIRCUIT_CENTERLINE.length] as readonly [number, number];
      const sideA = distanceBetween(center, before);
      const sideB = distanceBetween(after, center);
      const sideC = distanceBetween(after, before);
      const area = Math.abs((center[0] - before[0]) * (after[1] - before[1]) - (center[1] - before[1]) * (after[0] - before[0])) / 2;
      if (area > 1e-6) minimumRadius = Math.min(minimumRadius, (sideA * sideB * sideC) / (4 * area));
    }
    assert.ok(minimumRadius > 20, `tightest turn radius ${minimumRadius.toFixed(1)} m`);
  });

  it('climbs and descends with the Avenida Afonso Pena ground instead of running flat', () => {
    const heights = CIRCUIT_CENTERLINE.map(([x, z]) => groundHeight(x, z));
    const variation = Math.max(...heights) - Math.min(...heights);
    assert.ok(variation > 7, `lap elevation variation ${variation.toFixed(1)} m`);
    // The far hairpin (south-east apex of the lap) sits metres below the start/finish climb.
    const apexIndex = CIRCUIT_CENTERLINE.reduce(
      (lowest, _point, index) => (heights[index] as number) < (heights[lowest] as number) ? index : lowest,
      0,
    );
    const apex = CIRCUIT_CENTERLINE[apexIndex] as readonly [number, number];
    assert.ok(apex[0] > 150 && apex[1] > 150, `lowest point at (${apex[0].toFixed(0)}, ${apex[1].toFixed(0)}), expected the south-east hairpin`);
    assert.ok(groundHeight(CIRCUIT_START.x, CIRCUIT_START.z) > (heights[apexIndex] as number) + 3, 'start line sits well above the hairpin');
  });

  it('holds the Pirulito in the infield, clear of the inner edge', () => {
    const nearestInnerEdge = Math.min(...CIRCUIT_INNER_EDGE.map((point) => distanceBetween(point, CIRCUIT_PIRULITO_POSITION)));
    assert.ok(nearestInnerEdge > 45, `inner edge comes ${nearestInnerEdge.toFixed(1)} m from the Pirulito`);
  });

  it('starts the car on the line heading along the lap, between the walls', () => {
    assert.equal(nearestCircuitSampleIndex(CIRCUIT_START.x, CIRCUIT_START.z), 0);
    const tangent = CIRCUIT_TANGENTS[0] as readonly [number, number];
    assert.ok(Math.abs(Math.sin(CIRCUIT_START.heading) - tangent[0]) < 1e-9);
    assert.ok(Math.abs(Math.cos(CIRCUIT_START.heading) - tangent[1]) < 1e-9);
    assert.equal(CIRCUIT_WALLS.length, 2);
    for (const wall of CIRCUIT_WALLS) assert.equal(wall.length, CIRCUIT_SAMPLE_COUNT);
    const innerWall = CIRCUIT_WALLS[0] as typeof CIRCUIT_INNER_KERB_EDGE;
    assert.equal(innerWall[0], CIRCUIT_INNER_KERB_EDGE[0]);
  });

  it('wraps the sample delta across the start line in the driving direction', () => {
    assert.equal(circuitSampleDelta(CIRCUIT_SAMPLE_COUNT - 2, 1, CIRCUIT_SAMPLE_COUNT), 3);
    assert.equal(circuitSampleDelta(1, CIRCUIT_SAMPLE_COUNT - 2, CIRCUIT_SAMPLE_COUNT), -3);
    assert.equal(circuitSampleDelta(10, 25, CIRCUIT_SAMPLE_COUNT), 15);
    assert.equal(circuitSampleDelta(10, 10, CIRCUIT_SAMPLE_COUNT), 0);
  });
});
