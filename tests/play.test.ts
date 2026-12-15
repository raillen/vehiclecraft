// Play mode (ADR-18, ADR-26): the open streets of downtown Belo Horizonte, its terrain, the driving physics and its walls.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { bakeTrackTexture, type TrackTextureKind } from '../src/core/materials/track-textures';
import { createMulberry32 } from '../src/core/random/prng';
import { chaseView, startChase, updateChase, type ChaseCar, type ChaseState } from '../src/model/play/chase-camera';
import { AT_REST_DRIVE_TELEMETRY, BUMP_HEIGHT, BUMP_LENGTH, bumpHeight, driveBodyOf, FLAT_GROUND, forwardSpeed, groundHeight, groundHeightAtAxles, NO_DRIVE_INPUT, stepDrive, type DriveBody, type DriveInput, type DriveState } from '../src/model/play/drive-physics';
import { surfaceAt, TRACK_BOUNDARY, TRACK_CURBS, TRACK_LANE_MARKINGS, TRACK_MEDIANS, TRACK_START, TRACK_STREET_BARRIER_INSET_METERS, TRACK_STREET_BARRIERS, TRACK_STREET_LIGHT_POINTS, TRACK_TERRAIN, TRACK_TRAFFIC_LIGHT_POINTS, TRACK_WALLS, type TrackBump, type TrackPoint, type TrackSurface } from '../src/model/play/track';
import { TRACK_BUILDINGS } from '../src/model/play/track-buildings';
import { generateValid, pointInsideRing, recipeWith } from './helpers';

const body = driveBodyOf(generateValid(recipeWith({})).metadata);
const arcadeBody: DriveBody = { ...body, dynamics: null };
const parked: DriveState = { ...TRACK_START, vx: 0, vz: 0, steer: 0, ...AT_REST_DRIVE_TELEMETRY };

/** Even-odd: is (x, z) inside the ring? */
const insideRing = (x: number, z: number, ring: readonly TrackPoint[]): boolean =>
  ring.reduce((inside, [xi, zi], index) => {
    const [xj, zj] = ring[(index + 1) % ring.length] as TrackPoint;
    return zi > z !== zj > z && x < ((xj - xi) * (z - zi)) / (zj - zi) + xi ? !inside : inside;
  }, false);

const buildingRings: readonly (readonly TrackPoint[])[] = TRACK_BUILDINGS.map((building) =>
  Array.from({ length: building.footprint.length / 2 }, (_, index): TrackPoint => [building.footprint[index * 2] ?? 0, building.footprint[index * 2 + 1] ?? 0]),
);

/** Inside the square and outside every building, sidewalk and median: where a car may be. */
const insideCity = (x: number, z: number): boolean =>
  insideRing(x, z, TRACK_BOUNDARY) &&
  !buildingRings.some((building) => insideRing(x, z, building)) &&
  !TRACK_CURBS.some((curb) => insideRing(x, z, curb)) &&
  !TRACK_MEDIANS.some((median) => insideRing(x, z, median));

/** Half the side of the drivable square, read off its boundary. */
const SQUARE_HALF_SIDE_METERS = Math.max(...TRACK_BOUNDARY.flatMap((point) => point.map((value) => Math.abs(value))));

const distanceToRing = (p: TrackPoint, ring: readonly TrackPoint[]): number => Math.min(...ring.map((a, index) => {
  const b = ring[(index + 1) % ring.length] as TrackPoint;
  const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
  const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
  return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
}));

/** A 12 m wide, 2 km long corridor along +Z on flat ground: one straight wall on each side of x = 0. */
const CORRIDOR: readonly (readonly TrackPoint[])[] = [[[-6, -1000], [6, -1000], [6, 1000], [-6, 1000]]];

/** Drives a body with fixed input for `seconds`: in the city (walls and relief), on open flat ground, on the open relief, or in the flat corridor. */
const driverOf = (driven: DriveBody) => {
  const drive = (state: DriveState, input: Partial<DriveInput>, seconds: number, walls: typeof TRACK_WALLS, isFlat: boolean): DriveState => {
    let next = state;
    for (let step = 0; step < seconds * 120; step += 1) {
      next = stepDrive({ state: next, input: { ...NO_DRIVE_INPUT, ...input }, body: driven, walls, ...(isFlat ? { groundOf: FLAT_GROUND } : {}) });
    }
    return next;
  };
  const run = (state: DriveState, input: Partial<DriveInput>, seconds: number): DriveState => drive(state, input, seconds, TRACK_WALLS, false);
  const open = (state: DriveState, input: Partial<DriveInput>, seconds: number): DriveState => drive(state, input, seconds, [], true);
  const onRelief = (state: DriveState, input: Partial<DriveInput>, seconds: number): DriveState => drive(state, input, seconds, [], false);
  const inCorridor = (state: DriveState, input: Partial<DriveInput>, seconds: number): DriveState => drive(state, input, seconds, CORRIDOR, true);
  return { run, open, onRelief, inCorridor };
};

describe('city', () => {
  it('starts on the asphalt, walled by the edge, the sidewalks, the medians, the barriers and every building', () => {
    assert.equal(
      TRACK_WALLS.length,
      TRACK_BUILDINGS.length + TRACK_CURBS.length + TRACK_MEDIANS.length + TRACK_STREET_BARRIERS.length + 1,
    );
    for (const curb of TRACK_CURBS) assert.ok(TRACK_WALLS.includes(curb), `curb wall at ${curb[0]!.join(', ')}`);
    for (const median of TRACK_MEDIANS) assert.ok(TRACK_WALLS.includes(median), `median wall at ${median[0]!.join(', ')}`);
    for (const barrier of TRACK_STREET_BARRIERS) assert.ok(TRACK_WALLS.includes(barrier), `barrier at ${barrier[0]!.join(', ')}`);
    assert.equal(surfaceAt(TRACK_START.x, TRACK_START.z).kind, 'asphalt');
    assert.ok(insideCity(TRACK_START.x, TRACK_START.z));
  });

  it('closes every street with a barrier inside the edge of the square', () => {
    assert.ok(TRACK_STREET_BARRIERS.length > 0);
    const insetCoordinate = SQUARE_HALF_SIDE_METERS - TRACK_STREET_BARRIER_INSET_METERS;
    for (const barrier of TRACK_STREET_BARRIERS) {
      const [from, to] = [barrier[0] as TrackPoint, barrier[barrier.length - 1] as TrackPoint];
      const midpoint: TrackPoint = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      assert.ok(Math.hypot(to[0] - from[0], to[1] - from[1]) >= 8, `barrier at ${midpoint.join(', ')} is wide enough to cross a street`);
      assert.equal(surfaceAt(...midpoint).kind, 'asphalt', `barrier midpoint ${midpoint.join(', ')} stands on the street`);
      // Most barriers stand the full inset inside; one that closes a street bending away from the inward
      // normal stands where the walk lost the asphalt, still inside the inset line.
      assert.ok(
        Math.max(Math.abs(midpoint[0]), Math.abs(midpoint[1])) >= insetCoordinate - 0.01,
        `barrier midpoint ${midpoint.join(', ')} stands at least ${TRACK_STREET_BARRIER_INSET_METERS} m inside the edge`,
      );
      assert.ok(
        insideCity(...midpoint),
        `barrier midpoint ${midpoint.join(', ')} stands inside the square`,
      );
    }
  });

  it('stops at the barrier instead of leaving the square down a closed street', () => {
    const approach = TRACK_STREET_BARRIERS.flatMap((barrier) => {
      const [from, to] = [barrier[0] as TrackPoint, barrier[barrier.length - 1] as TrackPoint];
      const midpoint: TrackPoint = [(from[0] + to[0]) / 2, (from[1] + to[1]) / 2];
      const length = Math.hypot(to[0] - from[0], to[1] - from[1]);
      const candidates = [
        [-(to[1] - from[1]) / length, (to[0] - from[0]) / length],
        [(to[1] - from[1]) / length, -(to[0] - from[0]) / length],
      ] as const;
      // The inward normal points back toward Praça Sete.
      const inward = candidates.find(([nx, nz]) => nx * -midpoint[0] + nz * -midpoint[1] > 0) as TrackPoint;
      const start: TrackPoint = [midpoint[0] + inward[0] * 25, midpoint[1] + inward[1] * 25];
      return surfaceAt(...start).kind === 'asphalt' && insideCity(...start) ? [{ midpoint, inward, start }] : [];
    })[0];
    assert.ok(approach !== undefined, 'a barrier with open asphalt 25 m inside it');
    const heading = Math.atan2(approach.midpoint[0] - approach.start[0], approach.midpoint[1] - approach.start[1]);
    let state: DriveState = {
      x: approach.start[0],
      z: approach.start[1],
      heading,
      vx: Math.sin(heading) * 8,
      vz: Math.cos(heading) * 8,
      steer: 0,
      ...AT_REST_DRIVE_TELEMETRY,
    };
    for (let step = 0; step < 6 * 120; step += 1) {
      state = stepDrive({ state, input: { ...NO_DRIVE_INPUT, throttle: true }, body: arcadeBody, walls: TRACK_WALLS, groundOf: FLAT_GROUND });
    }
    const beyondBarrierMeters = (state.x - approach.midpoint[0]) * -approach.inward[0] + (state.z - approach.midpoint[1]) * -approach.inward[1];
    assert.ok(beyondBarrierMeters < 3, `stopped at the barrier, ${beyondBarrierMeters.toFixed(1)} m past its line`);
    assert.ok(Math.abs(state.x) < SQUARE_HALF_SIDE_METERS && Math.abs(state.z) < SQUARE_HALF_SIDE_METERS);
  });

  it('never climbs the sidewalk', () => {
    const approach = TRACK_CURBS.flatMap((curb) => {
      const inside = pointInsideRing(curb);
      const longestEdge = curb
        .map((corner, index) => ({ corner, next: curb[(index + 1) % curb.length] as TrackPoint }))
        .reduce((best, edge) => (Math.hypot(edge.next[0] - edge.corner[0], edge.next[1] - edge.corner[1]) > Math.hypot(best.next[0] - best.corner[0], best.next[1] - best.corner[1]) ? edge : best));
      const edgeLength = Math.hypot(longestEdge.next[0] - longestEdge.corner[0], longestEdge.next[1] - longestEdge.corner[1]);
      const inward: TrackPoint = [-(longestEdge.next[1] - longestEdge.corner[1]) / edgeLength, (longestEdge.next[0] - longestEdge.corner[0]) / edgeLength];
      const street: TrackPoint = [inside[0] - inward[0] * 3, inside[1] - inward[1] * 3];
      return surfaceAt(...street).kind === 'asphalt' && !buildingRings.some((ring) => insideRing(...street, ring)) ? [{ curb, inside, street }] : [];
    })[0];
    assert.ok(approach !== undefined, 'a curb with open asphalt beside it');
    const heading = Math.atan2(approach.inside[0] - approach.street[0], approach.inside[1] - approach.street[1]);
    let state: DriveState = {
      x: approach.street[0],
      z: approach.street[1],
      heading,
      vx: Math.sin(heading) * 5,
      vz: Math.cos(heading) * 5,
      steer: 0,
      ...AT_REST_DRIVE_TELEMETRY,
    };
    for (let step = 0; step < 3 * 120; step += 1) {
      state = stepDrive({ state, input: { ...NO_DRIVE_INPUT, throttle: true }, body: arcadeBody, walls: TRACK_WALLS, groundOf: FLAT_GROUND });
    }
    assert.ok(!insideRing(state.x, state.z, approach.curb), 'the car stayed off the sidewalk');
    assert.equal(surfaceAt(state.x, state.z).kind, 'asphalt');
  });

  it('carries street lights, traffic lights and lane markings inside the square', () => {
    assert.ok(TRACK_STREET_LIGHT_POINTS.length > 200, `${TRACK_STREET_LIGHT_POINTS.length} street lights`);
    assert.ok(TRACK_TRAFFIC_LIGHT_POINTS.length >= 20, `${TRACK_TRAFFIC_LIGHT_POINTS.length} traffic lights`);
    for (const [x, z] of [...TRACK_STREET_LIGHT_POINTS, ...TRACK_TRAFFIC_LIGHT_POINTS]) {
      assert.ok(Math.abs(x) <= SQUARE_HALF_SIDE_METERS && Math.abs(z) <= SQUARE_HALF_SIDE_METERS, `point ${x}, ${z}`);
    }
    assert.ok(TRACK_LANE_MARKINGS.length > 300, `${TRACK_LANE_MARKINGS.length} lane dashes`);
    for (const [x, z, endX, endZ] of TRACK_LANE_MARKINGS) {
      assert.ok(Math.abs(x) <= SQUARE_HALF_SIDE_METERS && Math.abs(z) <= SQUARE_HALF_SIDE_METERS, `dash from ${x}, ${z}`);
      assert.ok(Math.abs(endX) <= SQUARE_HALF_SIDE_METERS && Math.abs(endZ) <= SQUARE_HALF_SIDE_METERS, `dash to ${endX}, ${endZ}`);
    }
  });

  it('keeps the start clear of every wall', () => {
    for (const wall of TRACK_WALLS) assert.ok(distanceToRing([TRACK_START.x, TRACK_START.z], wall) > 3);
  });

  it('is sidewalk inside every curb and grass inside every median, joined rather than alternating', () => {
    for (const curb of TRACK_CURBS) assert.notEqual(surfaceAt(...pointInsideRing(curb)).kind, 'asphalt', `curb at ${curb[0]!.join(', ')}`);
    for (const median of TRACK_MEDIANS) assert.equal(surfaceAt(...pointInsideRing(median)).kind, 'grass', `median at ${median[0]!.join(', ')}`);
  });
});

/** The car with a physics summary (ADR-21) and the arcade one it falls back to; the numbers differ, the behaviour must not. The physical ceiling is the dynamometer's ~58 m/s top speed. */
const DRIVEN_CARS = [
  { name: 'with physics', driver: driverOf(body), brakeDropInHalfSecond: 3.5, turnInOneSecond: 0.25, speedCeiling: 60 },
  { name: 'arcade, without a physics summary', driver: driverOf(arcadeBody), brakeDropInHalfSecond: 6, turnInOneSecond: 0.3, speedCeiling: 30 },
] as const;
// A force limit of 6 m/s cuts the throttle one 1/120 s step late, hence the sliver past it.
const REVERSE_OVERSHOOT_METERS_PER_SECOND = 0.1;

for (const { name, driver, brakeDropInHalfSecond, turnInOneSecond, speedCeiling } of DRIVEN_CARS) {
  const { run, open } = driver;
  describe(`driving physics, ${name}`, () => {
    it('accelerates forward and stays under the top speed', () => {
      const quick = open(parked, { throttle: true }, 3);
      const travelled = (quick.x - parked.x) * Math.sin(parked.heading) + (quick.z - parked.z) * Math.cos(parked.heading);
      assert.ok(forwardSpeed(quick) > 12 && travelled > 15, `along the start heading: ${travelled.toFixed(1)} m`);
      assert.ok(forwardSpeed(open(parked, { throttle: true }, 60)) < speedCeiling);
    });

    it('brakes to a stop and then reverses', () => {
      const rolling = open(parked, { throttle: true }, 3);
      assert.ok(forwardSpeed(open(rolling, { brake: true }, 0.5)) < forwardSpeed(rolling) - brakeDropInHalfSecond);
      const backing = open(rolling, { brake: true }, 5);
      assert.ok(forwardSpeed(backing) < -3 && forwardSpeed(backing) >= -6 - REVERSE_OVERSHOOT_METERS_PER_SECOND);
    });

    it('turns left and right, mirrored', () => {
      const rolling = open(parked, { throttle: true }, 1);
      const left = open(rolling, { throttle: true, left: true }, 1);
      const right = open(rolling, { throttle: true, right: true }, 1);
      assert.ok(left.heading > rolling.heading + turnInOneSecond && left.steer > 0);
      assert.ok(Math.abs((left.heading - rolling.heading) + (right.heading - rolling.heading)) < 1e-9);
    });

    it('slides when the handbrake is pulled in a turn', () => {
      const rolling = open(parked, { throttle: true }, 3);
      const slip = (state: DriveState): number => Math.abs(state.vx * Math.cos(state.heading) - state.vz * Math.sin(state.heading));
      const gripped = open(rolling, { left: true }, 0.6);
      const drifting = open(rolling, { left: true, handbrake: true }, 0.6);
      assert.ok(slip(drifting) > slip(gripped) * 2, `${slip(drifting)} vs ${slip(gripped)}`);
      assert.ok(forwardSpeed(drifting) < forwardSpeed(gripped));
    });

    it('never leaves the city nor enters a building, whatever the keys do', () => {
      const rng = createMulberry32(7);
      const random = (): number => rng.nextFloat();
      let state = parked;
      for (let second = 0; second < 400; second += 1) {
        const input = { throttle: random() < 0.8, brake: random() < 0.15, left: random() < 0.35, right: random() < 0.35, handbrake: random() < 0.1 };
        state = run(state, input, 1);
        assert.ok(insideCity(state.x, state.z), `escaped at second ${second}: ${state.x.toFixed(1)}, ${state.z.toFixed(1)}`);
      }
    });

    it('stays inside when held flat out against a wall', () => {
      const state = run(parked, { throttle: true }, 30);
      assert.ok(insideCity(state.x, state.z));
    });

    it('slides along a wall hit at a shallow angle instead of stopping', () => {
      // In the corridor, 20° into its +X wall: from rest it covers some 16 m in 3 s and meets the wall at about 11 m.
      const state = driver.inCorridor({ ...parked, x: 1, z: 0, heading: 0.35 }, { throttle: true }, 3);
      assert.ok(state.x > 4 && state.x < 6, `pressed against the wall: x ${state.x.toFixed(2)}`);
      const travelled = state.z;
      // Free, it would reach some 14 m/s; scraping costs speed, but the car lines up with the wall and keeps going.
      assert.ok(Math.abs(state.heading) < 0.1, `lined up with the wall: ${state.heading.toFixed(3)} rad`);
      assert.ok(forwardSpeed(state) > 5 && travelled > 12, `speed ${forwardSpeed(state).toFixed(1)}, travelled ${travelled.toFixed(1)}`);
    });
  });
}

describe('driving physics', () => {
  it('keeps the arcade car exactly reproducible, step by step', () => {
    // Pinned on the open PBH streets around Praça Sete (ADR-26): the same 400 random seconds as the
    // city test, 48 000 steps, no drift. Refit when walls change (14/12/2026: curb, median and barrier walls).
    const rng = createMulberry32(7);
    const random = (): number => rng.nextFloat();
    let state = parked;
    for (let second = 0; second < 400; second += 1) {
      const input = { throttle: random() < 0.8, brake: random() < 0.15, left: random() < 0.35, right: random() < 0.35, handbrake: random() < 0.1 };
      state = driverOf(arcadeBody).run(state, input, 1);
    }
    const pinned = { x: -121.54557601537607, z: 107.94883894020876, heading: -3.8144158996621367, vx: 3.746411942699675, vz: -4.701458234438531, steer: 0 };
    for (const [field, value] of Object.entries(pinned)) assert.ok(Math.abs(state[field as keyof typeof pinned] - value) < 1e-9, `${field}: ${state[field as keyof typeof pinned]} vs ${value}`);
  });

  it('reads the car size whatever the forward axis', () => {
    const turned = driveBodyOf(generateValid(recipeWith({ 'base.forwardAxis': '+x' })).metadata);
    assert.ok(Math.abs(turned.wheelbase - body.wheelbase) < 1e-6 && Math.abs(turned.halfLength - body.halfLength) < 1e-6);
    assert.ok(body.halfLength > body.halfWidth);
  });

  it('is switched on by a viewport command that rejects non-booleans', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('session.setViewport', { viewport: { playMode: true } }).ok, true);
    assert.equal(agent.getSnapshot().viewport.playMode, true);
    assert.equal(agent.registry.dispatch('session.setViewport', { viewport: { playMode: 'sim' } }).ok, false);
  });
});

describe('drive game pause and exit', () => {
  it('pauses and resumes only inside the game, and leaving the game closes the pause menu', () => {
    const agent = createStudioAgent();
    assert.equal(agent.registry.dispatch('drive.pause', { paused: true }).diagnostics[0]?.code, 'DRIVE_NOT_ACTIVE');
    agent.registry.dispatch('session.setViewport', { viewport: { playMode: true } });
    assert.equal(agent.registry.dispatch('drive.pause', { paused: true }).ok, true);
    assert.equal(agent.getSnapshot().viewport.drivePaused, true);
    assert.equal(agent.registry.dispatch('drive.pause', { paused: false }).ok, true);
    assert.equal(agent.getSnapshot().viewport.drivePaused, false);
    agent.registry.dispatch('drive.pause', { paused: true });
    assert.equal(agent.registry.dispatch('drive.exit').ok, true);
    const { playMode, drivePaused } = agent.getSnapshot().viewport;
    assert.deepEqual({ playMode, drivePaused }, { playMode: false, drivePaused: false });
    assert.equal(agent.registry.dispatch('drive.exit').diagnostics[0]?.code, 'DRIVE_NOT_ACTIVE');
  });

  it('keeps the pause out of session.setViewport, and switching playMode off there clears it too', () => {
    const agent = createStudioAgent();
    agent.registry.dispatch('session.setViewport', { viewport: { playMode: true } });
    assert.equal(agent.registry.dispatch('session.setViewport', { viewport: { drivePaused: true } }).ok, false);
    agent.registry.dispatch('drive.pause', { paused: true });
    agent.registry.dispatch('session.setViewport', { viewport: { playMode: false } });
    assert.equal(agent.getSnapshot().viewport.drivePaused, false);
  });
});

describe('drive telemetry for the HUD', () => {
  const { run, open } = driverOf(body);
  const ASPHALT_SURFACE: TrackSurface = { kind: 'asphalt', frictionFactor: 1, rollingResistanceFactor: 1 };
  const countSteps = (start: DriveState, input: Partial<DriveInput>, seconds: number, lit: (state: DriveState) => boolean): number => {
    let state = start;
    let count = 0;
    for (let step = 0; step < seconds * 120; step += 1) {
      // Flat asphalt regardless of where the city sampler would put the car: this pins the dynamics, not the map.
      state = stepDrive({ state, input: { ...NO_DRIVE_INPUT, ...input }, body, walls: [], surfaceOf: () => ASPHALT_SURFACE, groundOf: FLAT_GROUND });
      if (lit(state)) count += 1;
    }
    return count;
  };

  it('stays at rest while parked and in the arcade model', () => {
    const rested = run(parked, {}, 0.5).telemetry;
    // Parked on the city's start slope the car creeps a whisper, so the wheel grips read ~0 rather than exactly 0.
    assert.ok(rested.wheelGripUtilizations.every((use) => Math.abs(use) < 1e-6));
    assert.deepEqual({ ...rested, wheelGripUtilizations: [], frontDriveShare: 0 }, { ...AT_REST_DRIVE_TELEMETRY.telemetry, wheelGripUtilizations: [] });
    assert.deepEqual(driverOf(arcadeBody).open(parked, { throttle: true }, 1).telemetry, AT_REST_DRIVE_TELEMETRY.telemetry);
  });

  it('lights traction control on a full-throttle launch and anti-lock when braking in a turn', () => {
    assert.ok(countSteps(parked, { throttle: true }, 1, (state) => state.telemetry.isTractionControlActive) > 0);
    const moving = open(parked, { throttle: true }, 4);
    assert.ok(countSteps(moving, { brake: true, left: true }, 1, (state) => state.telemetry.isAntilockActive) > 0);
    assert.equal(countSteps(moving, {}, 1, (state) => state.telemetry.isAntilockActive || state.telemetry.isTractionControlActive), 0);
  });

  it('lights stability control when a handbrake flick steps the tail out under power', () => {
    // On the old studio track this stepped out on the low-grip surface the car crossed; on flat asphalt the steer
    // assist alone catches a plain power turn, so a handbrake flick at speed initiates the step-out being caught.
    let state = parked;
    let stabilityControlSteps = 0;
    const step = (input: Partial<DriveInput>): void => {
      state = stepDrive({ state, input: { ...NO_DRIVE_INPUT, ...input }, body, walls: [], surfaceOf: () => ASPHALT_SURFACE, groundOf: FLAT_GROUND });
    };
    for (let stepIndex = 0; stepIndex < 6 * 120; stepIndex += 1) step({ throttle: true });
    for (let stepIndex = 0; stepIndex < 3 * 120; stepIndex += 1) {
      step(stepIndex < 30 ? { throttle: true, left: true, handbrake: true } : { throttle: true, left: true });
      if (state.telemetry.isStabilityControlActive) stabilityControlSteps += 1;
    }
    assert.ok(stabilityControlSteps > 0);
  });

  it('reports four wheel grips and the torque split of the driven axles', () => {
    const moving = open(parked, { throttle: true }, 2);
    assert.equal(moving.telemetry.wheelGripUtilizations.length, 4);
    assert.ok(moving.telemetry.wheelGripUtilizations.every((use) => use >= 0));
    // The studio's initial car drives the front wheels.
    assert.equal(body.dynamics?.drivenAxles, 'front');
    assert.equal(moving.telemetry.frontDriveShare, 1);
  });
});

describe('terrain and speed bumps', () => {
  /** Street points every 10 m, with the grade and the uphill heading of the ground there. */
  const streetSlopes = Array.from({ length: 69 * 69 }, (_, index) => {
    const [x, z] = [-340 + (index % 69) * 10, -340 + Math.floor(index / 69) * 10];
    const [gradientX, gradientZ] = [(groundHeight(x + 1, z) - groundHeight(x - 1, z)) / 2, (groundHeight(x, z + 1) - groundHeight(x, z - 1)) / 2];
    return { x, z, heading: Math.atan2(gradientX, gradientZ), slope: Math.hypot(gradientX, gradientZ) };
  }).filter(({ x, z }) => surfaceAt(x, z).kind === 'asphalt');

  it('is level at the start and climbs and falls across downtown, within street grades', () => {
    // Heights are written with one decimal, so the start sits within a few centimeters of zero.
    assert.ok(Math.abs(groundHeight(TRACK_START.x, TRACK_START.z)) < 0.1);
    const heights = streetSlopes.map(({ x, z }) => groundHeight(x, z));
    assert.ok(Math.max(...heights) - Math.min(...heights) > 20, 'downtown sits on a slope');
    // BH streets are steep: the smoothed contours still reach some 18 % in places.
    assert.ok(streetSlopes.every(({ slope }) => slope < 0.2), 'no grade steeper than 20 %');
    assert.equal(TRACK_TERRAIN.heights.length, TRACK_TERRAIN.columns * TRACK_TERRAIN.rows);
  });

  it('slows a coasting car uphill and speeds it downhill', () => {
    const steepest = streetSlopes.reduce((best, candidate) => (candidate.slope > best.slope ? candidate : best));
    const uphillHeading = steepest.heading;
    const ground = groundHeightAtAxles(steepest.x, steepest.z, uphillHeading, body.wheelbase);
    assert.ok(ground.slope > 0.01 && !ground.isOnBump, `nose up: ${ground.slope}`);
    const coasting = (heading: number): DriveState => ({ x: steepest.x, z: steepest.z, heading, vx: Math.sin(heading) * 12, vz: Math.cos(heading) * 12, steer: 0, ...AT_REST_DRIVE_TELEMETRY });
    for (const { name, driver } of DRIVEN_CARS) {
      const uphill = forwardSpeed(driver.onRelief(coasting(uphillHeading), {}, 1));
      const downhill = forwardSpeed(driver.onRelief(coasting(uphillHeading + Math.PI), {}, 1));
      assert.ok(downhill > uphill + 0.2, `${name}: downhill ${downhill.toFixed(2)} vs uphill ${uphill.toFixed(2)}`);
    }
  });

  it('pulls away uphill after rolling back a little at the start', () => {
    // Regression: gravity left the car creeping backwards each step, the throttle read that as "brake" and pinned it.
    const driver = driverOf(body);
    const rolledBack = driver.onRelief(parked, {}, 4);
    assert.ok(forwardSpeed(rolledBack) < 0, 'the start sits on a slope, so a parked car rolls back');
    assert.ok(forwardSpeed(driver.onRelief(rolledBack, { throttle: true }, 3)) > 10);
  });

  it('shapes a speed bump as data, though these streets have none', () => {
    const bump: TrackBump = { x: 10, z: 20, heading: 0, span: 12 };
    assert.ok(Math.abs(bumpHeight(10, 20, [bump]) - BUMP_HEIGHT) < 1e-9);
    assert.equal(bumpHeight(10, 20 + BUMP_LENGTH, [bump]), 0);
    assert.equal(bumpHeight(10 + bump.span, 20, [bump]), 0);
  });
});

/** Beyond this distance from Praça Sete the blocks may be cut by the edge of the square (half side 350 m). */
const EDGE_WITHOUT_CURBS_METERS = 310;

describe('street buildings', () => {
  it('stand on the blocks, off the street', () => {
    assert.ok(TRACK_BUILDINGS.length > 500);
    for (const building of TRACK_BUILDINGS) {
      assert.ok(building.footprint.length >= 6 && building.footprint.length % 2 === 0, `footprint of ${building.id}`);
      assert.ok(building.heightMeters > 2, `height of ${building.id}`);
      // Where a block crosses the edge of the square its curb is cut off, so its buildings read as street there.
      const nearEdge = Math.max(Math.abs(building.footprint[0]!), Math.abs(building.footprint[1]!)) > EDGE_WITHOUT_CURBS_METERS;
      assert.ok(nearEdge || surfaceAt(building.footprint[0]!, building.footprint[1]!).kind !== 'asphalt', `${building.id} stands on the street`);
    }
  });
});

describe('chase camera', () => {
  const car = (heading: number, speed = 0, direction = heading): ChaseCar => ({ x: 0, y: 0, z: 0, heading, vx: Math.sin(direction) * speed, vz: Math.cos(direction) * speed });
  const still = { yaw: 0, pitch: 0, dragging: false };
  const follow = (state: ChaseState, target: ChaseCar, seconds: number, fps = 60): ChaseState => {
    let next = state;
    for (let frame = 0; frame < seconds * fps; frame += 1) next = updateChase(next, target, next.look, 1 / fps);
    return next;
  };

  it('starts turning gently and settles behind without overshooting', () => {
    const turned = car(1.5);
    let state = startChase(car(0));
    const first = updateChase(state, turned, still, 1 / 60);
    assert.ok(first.yaw > 0 && first.yaw < 0.03, `no snap: ${first.yaw}`);
    for (let frame = 0; frame < 180; frame += 1) {
      state = updateChase(state, turned, still, 1 / 60);
      assert.ok(state.yaw <= 1.5 + 1e-6, 'overshoot');
    }
    assert.ok(Math.abs(state.yaw - 1.5) < 0.01);
  });

  it('moves the same at 30 and 120 frames per second', () => {
    const slow = follow(startChase(car(0)), car(1), 0.5, 30);
    const fast = follow(startChase(car(0)), car(1), 0.5, 120);
    assert.ok(Math.abs(slow.yaw - fast.yaw) < 0.02, `${slow.yaw} vs ${fast.yaw}`);
  });

  it('leans toward the motion in a drift, but stays behind the nose when reversing', () => {
    assert.ok(Math.abs(follow(startChase(car(0)), car(0, 15, 0.6), 3).yaw - 0.3) < 0.01);
    assert.ok(Math.abs(follow(startChase(car(0)), car(0, 5, Math.PI), 3).yaw) < 1e-6);
  });

  it('pulls back and widens with speed', () => {
    const rest = chaseView(startChase(car(0)), car(0));
    const racing = chaseView(follow(startChase(car(0)), car(0, 30), 3), car(0, 30));
    assert.ok(racing.fov > rest.fov + 10);
    assert.ok(racing.position[2] < rest.position[2] - 1, 'further back');
    assert.ok(racing.target[2] > rest.target[2] + 2, 'looks further ahead');
  });

  it('keeps a free look while dragging and recentres afterwards', () => {
    const looking = updateChase(startChase(car(0)), car(0), { yaw: 2, pitch: 0.2, dragging: true }, 1 / 60);
    assert.equal(looking.look.yaw, 2);
    assert.equal(follow(looking, car(0), 0).look.yaw, 2);
    const released = updateChase(looking, car(0), { ...looking.look, dragging: false }, 1 / 60);
    assert.ok(follow(released, car(0), 1).look.yaw > 1.9, 'waits before returning');
    assert.ok(Math.abs(follow(released, car(0), 5).look.yaw) < 0.01);
  });
});

describe('track textures', () => {
  const kinds: readonly TrackTextureKind[] = ['asphalt', 'grass', 'gravel', 'curb', 'concrete', 'bump'];

  it('are deterministic, opaque and change with the seed', () => {
    for (const kind of kinds) {
      const a = bakeTrackTexture(kind, 64, 3);
      const again = bakeTrackTexture(kind, 64, 3);
      assert.deepEqual(again.color, a.color, kind);
      assert.deepEqual(again.normal, a.normal, kind);
      assert.deepEqual(again.height, a.height, kind);
      assert.deepEqual(again.occlusionRoughnessMetalness, a.occlusionRoughnessMetalness, kind);
      assert.notDeepEqual(bakeTrackTexture(kind, 64, 4).color, a.color, kind);
      for (const buffer of [a.color, a.normal, a.height, a.occlusionRoughnessMetalness]) {
        assert.ok(buffer.every((value, index) => index % 4 !== 3 || value === 255), kind);
      }
      // Height and ORM channels carry actual relief and roughness variation (not flat placeholders).
      const heights = new Set<number>();
      const roughnesses = new Set<number>();
      for (let i = 0; i < a.height.length; i += 4) {
        heights.add(a.height[i]!);
        roughnesses.add(a.occlusionRoughnessMetalness[i + 1]!);
      }
      assert.ok(heights.size > 8, `${kind}: height variation`);
      assert.ok(roughnesses.size > 4, `${kind}: roughness variation`);
    }
  });

  it('tile without a seam horizontally and vertically across all maps', () => {
    for (const kind of kinds) {
      const baked = bakeTrackTexture(kind, 128, 1);
      const size = baked.size;
      for (const [label, buffer, channel] of [
        ['color', baked.color, 1],
        ['height', baked.height, 0],
        ['normal', baked.normal, 0],
        ['orm', baked.occlusionRoughnessMetalness, 1],
      ] as const) {
        const colStep = (from: number, to: number): number => {
          let total = 0;
          for (let y = 0; y < size; y += 1) total += Math.abs((buffer[(y * size + from) * 4 + channel] ?? 0) - (buffer[(y * size + to) * 4 + channel] ?? 0));
          return total / size;
        };
        const rowStep = (from: number, to: number): number => {
          let total = 0;
          for (let x = 0; x < size; x += 1) total += Math.abs((buffer[(from * size + x) * 4 + channel] ?? 0) - (buffer[(to * size + x) * 4 + channel] ?? 0));
          return total / size;
        };
        let maxInnerCol = 0;
        let maxInnerRow = 0;
        for (let index = 1; index < size; index += 1) {
          maxInnerCol = Math.max(maxInnerCol, colStep(index - 1, index));
          maxInnerRow = Math.max(maxInnerRow, rowStep(index - 1, index));
        }
        assert.ok(colStep(size - 1, 0) <= maxInnerCol * 1.1 + 1, `${kind}/${label} X seam`);
        assert.ok(rowStep(size - 1, 0) <= maxInnerRow * 1.1 + 1, `${kind}/${label} Y seam`);
      }
    }
  });
});
