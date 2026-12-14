// Play mode (ADR-18): the traced circuit, the driving physics and its walls.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { bakeTrackTexture, type TrackTextureKind } from '../src/core/materials/track-textures';
import { createMulberry32 } from '../src/core/random/prng';
import { chaseView, startChase, updateChase, type ChaseCar, type ChaseState } from '../src/model/play/chase-camera';
import { AT_REST_DRIVE_TELEMETRY, BUMP_HEIGHT, driveBodyOf, forwardSpeed, groundHeight, groundHeightAtAxles, NO_DRIVE_INPUT, stepDrive, type DriveBody, type DriveInput, type DriveState } from '../src/model/play/drive-physics';
import { surfaceAt, TRACK_BUMPS, TRACK_GRAVEL_OUTER, TRACK_START, TRACK_WALLS, type TrackPoint } from '../src/model/play/track';
import { generateValid, recipeWith } from './helpers';

const body = driveBodyOf(generateValid(recipeWith({})).metadata);
const arcadeBody: DriveBody = { ...body, dynamics: null };
const parked: DriveState = { ...TRACK_START, vx: 0, vz: 0, steer: 0, ...AT_REST_DRIVE_TELEMETRY };

const onAsphalt = (x: number, z: number): boolean => {
  const kind = surfaceAt(x, z).kind;
  return kind === 'asphalt' || kind === 'curb';
};

/** Drives a body with fixed input for `seconds`, with or without walls. */
const driverOf = (driven: DriveBody) => {
  const run = (state: DriveState, input: Partial<DriveInput>, seconds: number, walls = TRACK_WALLS): DriveState => {
    let next = state;
    for (let step = 0; step < seconds * 120; step += 1) next = stepDrive({ state: next, input: { ...NO_DRIVE_INPUT, ...input }, body: driven, walls });
    return next;
  };
  const open = (state: DriveState, input: Partial<DriveInput>, seconds: number): DriveState => run(state, input, seconds, []);
  return { run, open };
};

describe('circuit', () => {
  it('starts on the asphalt, on two closed walls', () => {
    assert.equal(TRACK_WALLS.length, 2);
    assert.ok(onAsphalt(TRACK_START.x, TRACK_START.z));
  });

  it('classifies the start straight, its gravel band and the far grass', () => {
    assert.equal(surfaceAt(TRACK_START.x, TRACK_START.z).kind, 'asphalt');
    // Midpoint between the outer wall and the gravel ring at the start straight.
    const outerIndex = TRACK_WALLS[0]!.reduce((best, point, index) => (Math.hypot(point[0] - TRACK_START.x, point[1] - TRACK_START.z) < Math.hypot(TRACK_WALLS[0]![best]![0] - TRACK_START.x, TRACK_WALLS[0]![best]![1] - TRACK_START.z) ? index : best), 0);
    const outerPoint = TRACK_WALLS[0]![outerIndex]!;
    const gravelPoint = TRACK_GRAVEL_OUTER[outerIndex]!;
    const midX = (outerPoint[0] + gravelPoint[0]) / 2;
    const midZ = (outerPoint[1] + gravelPoint[1]) / 2;
    assert.ok(Math.hypot(gravelPoint[0] - outerPoint[0], gravelPoint[1] - outerPoint[1]) > 2, 'gravel band has width at the start');
    assert.equal(surfaceAt(midX, midZ).kind, 'gravel');
    assert.equal(surfaceAt(TRACK_START.x + 400, TRACK_START.z + 400).kind, 'grass');
  });

  it('is nowhere too narrow for a car between two different walls', () => {
    const distance = (p: TrackPoint, wall: readonly TrackPoint[]): number => Math.min(...wall.map((a, index) => {
      const b = wall[(index + 1) % wall.length] as TrackPoint;
      const [dx, dz] = [b[0] - a[0], b[1] - a[1]];
      const t = Math.min(1, Math.max(0, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz || 1)));
      return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t);
    }));
    for (const wall of TRACK_WALLS) {
      for (const other of TRACK_WALLS.filter((candidate) => candidate !== wall)) {
        for (const point of wall) assert.ok(distance(point, other) > 5, `gap at ${point.join(', ')}`);
      }
    }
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

    it('never leaves the asphalt, whatever the keys do', () => {
      const rng = createMulberry32(7);
      const random = (): number => rng.nextFloat();
      let state = parked;
      for (let second = 0; second < 400; second += 1) {
        const input = { throttle: random() < 0.8, brake: random() < 0.15, left: random() < 0.35, right: random() < 0.35, handbrake: random() < 0.1 };
        state = run(state, input, 1);
        assert.ok(onAsphalt(state.x, state.z), `escaped at second ${second}: ${state.x.toFixed(1)}, ${state.z.toFixed(1)}`);
      }
    });

    it('stays inside when held flat out against a wall', () => {
      const state = run(parked, { throttle: true }, 30);
      assert.ok(onAsphalt(state.x, state.z));
    });

    it('slides along a wall hit at a shallow angle instead of stopping', () => {
      // On the start straight, 20° into the infield wall (left-hand side): from rest it covers some 16 m in 3 s.
      const startX = TRACK_START.x - Math.sin(TRACK_START.heading) * 12;
      const startZ = TRACK_START.z - Math.cos(TRACK_START.heading) * 12;
      const state = run({ ...parked, x: startX, z: startZ, heading: TRACK_START.heading + 0.35 }, { throttle: true }, 3);
      assert.ok(onAsphalt(state.x, state.z));
      const travelled = (state.x - startX) * Math.sin(TRACK_START.heading) + (state.z - startZ) * Math.cos(TRACK_START.heading);
      assert.ok(forwardSpeed(state) > 8 && travelled > 12, `speed ${forwardSpeed(state).toFixed(1)}, travelled ${travelled.toFixed(1)}`);
    });
  });
}

describe('driving physics', () => {
  it('keeps the arcade car exactly reproducible, step by step', () => {
    // Pinned at the Interlagos layout with per-axle surface factors (replaces the 825e9a8 pin on the first
    // layout): the same 400 random seconds as the asphalt test, 48 000 steps, no drift.
    const rng = createMulberry32(7);
    const random = (): number => rng.nextFloat();
    let state = parked;
    for (let second = 0; second < 400; second += 1) {
      const input = { throttle: random() < 0.8, brake: random() < 0.15, left: random() < 0.35, right: random() < 0.35, handbrake: random() < 0.1 };
      state = driverOf(arcadeBody).run(state, input, 1);
    }
    const pinned = { x: -52.464617847829885, z: 112.66424801954764, heading: 12.558218281727092, vx: -0.04716077325999834, vz: 5.768950211601873, steer: 0 };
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
  const countSteps = (start: DriveState, input: Partial<DriveInput>, seconds: number, lit: (state: DriveState) => boolean): number => {
    let state = start;
    let count = 0;
    for (let step = 0; step < seconds * 120; step += 1) {
      state = stepDrive({ state, input: { ...NO_DRIVE_INPUT, ...input }, body, walls: [] });
      if (lit(state)) count += 1;
    }
    return count;
  };

  it('stays at rest while parked and in the arcade model', () => {
    assert.deepEqual({ ...run(parked, {}, 0.5).telemetry, frontDriveShare: 0 }, AT_REST_DRIVE_TELEMETRY.telemetry);
    assert.deepEqual(driverOf(arcadeBody).open(parked, { throttle: true }, 1).telemetry, AT_REST_DRIVE_TELEMETRY.telemetry);
  });

  it('lights traction control on a full-throttle launch and anti-lock when braking in a turn', () => {
    assert.ok(countSteps(parked, { throttle: true }, 1, (state) => state.telemetry.isTractionControlActive) > 0);
    const moving = open(parked, { throttle: true }, 4);
    assert.ok(countSteps(moving, { brake: true, left: true }, 1, (state) => state.telemetry.isAntilockActive) > 0);
    assert.equal(countSteps(moving, {}, 1, (state) => state.telemetry.isAntilockActive || state.telemetry.isTractionControlActive), 0);
  });

  it('lights stability control when the tail steps out under power in a turn', () => {
    const moving = open(parked, { throttle: true }, 4);
    assert.ok(countSteps(moving, { throttle: true, left: true }, 2, (state) => state.telemetry.isStabilityControlActive) > 0);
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

describe('speed bumps', () => {
  it('sit on the asphalt and span the whole track', () => {
    assert.ok(TRACK_BUMPS.length >= 3);
    for (const bump of TRACK_BUMPS) {
      assert.ok(onAsphalt(bump.x, bump.z), `bump at ${bump.x}, ${bump.z}`);
      assert.ok(bump.span > 12, 'wider than 12 m');
      assert.ok(Math.abs(groundHeight(bump.x, bump.z) - BUMP_HEIGHT) < 1e-9);
    }
    assert.equal(groundHeight(TRACK_START.x, TRACK_START.z), 0);
  });

  it('tilts the car and costs speed', () => {
    const bump = TRACK_BUMPS[0]!;
    const directionX = Math.sin(bump.heading);
    const directionZ = Math.cos(bump.heading);
    const ride = groundHeightAtAxles(bump.x - directionX * 1.4, bump.z - directionZ * 1.4, bump.heading, body.wheelbase);
    assert.ok(ride.heightMeters > 0 && ride.slope > 0.03, `climbing: ${ride.slope}`);
    const entering = (behindMeters: number): DriveState => ({
      x: bump.x - directionX * behindMeters,
      z: bump.z - directionZ * behindMeters,
      heading: bump.heading,
      vx: directionX * 10,
      vz: directionZ * 10,
      steer: 0,
      ...AT_REST_DRIVE_TELEMETRY,
    });
    for (const { name, driver } of DRIVEN_CARS) {
      const crossing = driver.open(entering(3), {}, 0.7);
      const flat = driver.open(entering(20), {}, 0.7);
      assert.ok(forwardSpeed(crossing) < forwardSpeed(flat) - 0.3, `${name}: ${forwardSpeed(crossing)} vs ${forwardSpeed(flat)}`);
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
