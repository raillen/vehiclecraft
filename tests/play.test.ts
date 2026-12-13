// Play mode (ADR-18): the traced circuit, the driving physics and its walls.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { bakeTrackTexture, type TrackTextureKind } from '../src/core/materials/track-textures';
import { createMulberry32 } from '../src/core/random/prng';
import { chaseView, startChase, updateChase, type ChaseCar, type ChaseState } from '../src/model/play/chase-camera';
import { AT_REST_DRIVE_TELEMETRY, BUMP_HEIGHT, driveBodyOf, forwardSpeed, groundHeight, groundHeightAtAxles, NO_DRIVE_INPUT, stepDrive, type DriveBody, type DriveInput, type DriveState } from '../src/model/play/drive-physics';
import { TRACK_BUMPS, TRACK_INFIELD, TRACK_ISLAND, TRACK_OUTER, TRACK_START, TRACK_WALLS, type TrackPoint } from '../src/model/play/track';
import { generateValid, recipeWith } from './helpers';

const body = driveBodyOf(generateValid(recipeWith({})).metadata);
const arcadeBody: DriveBody = { ...body, dynamics: null };
const parked: DriveState = { ...TRACK_START, vx: 0, vz: 0, steer: 0, ...AT_REST_DRIVE_TELEMETRY };

const inside = (x: number, z: number, polygon: readonly TrackPoint[]): boolean => {
  let odd = false;
  polygon.forEach(([ax, az], index) => {
    const [bx, bz] = polygon[(index + 1) % polygon.length] as TrackPoint;
    if (az > z !== bz > z && x < ax + ((z - az) / (bz - az)) * (bx - ax)) odd = !odd;
  });
  return odd;
};
const onAsphalt = (x: number, z: number): boolean => inside(x, z, TRACK_OUTER) && !inside(x, z, TRACK_INFIELD) && !inside(x, z, TRACK_ISLAND);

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
  it('starts on the asphalt, on three closed walls', () => {
    assert.equal(TRACK_WALLS.length, 3);
    assert.ok(onAsphalt(TRACK_START.x, TRACK_START.z));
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
      assert.ok(forwardSpeed(quick) > 12 && quick.x > parked.x + 15, 'eastward');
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
      // Heading east on the bottom straight, 20° into the infield wall: from rest it covers about 16 m in 3 s.
      const state = run({ ...parked, x: -30, heading: Math.PI / 2 + 0.35 }, { throttle: true }, 3);
      assert.ok(onAsphalt(state.x, state.z));
      assert.ok(forwardSpeed(state) > 8 && state.x > -15, `speed ${forwardSpeed(state).toFixed(1)}, x ${state.x.toFixed(1)}`);
    });
  });
}

describe('driving physics', () => {
  it('keeps the arcade car exactly as it was before the physics, step by step', () => {
    // Pinned from the Phase 4a code (825e9a8) with the same 400 random seconds as the asphalt test: 48 000 steps, no drift.
    const rng = createMulberry32(7);
    const random = (): number => rng.nextFloat();
    let state = parked;
    for (let second = 0; second < 400; second += 1) {
      const input = { throttle: random() < 0.8, brake: random() < 0.15, left: random() < 0.35, right: random() < 0.35, handbrake: random() < 0.1 };
      state = driverOf(arcadeBody).run(state, input, 1);
    }
    const pinned = { x: -19.81468225174018, z: -11.717358953836674, heading: 2.12627596866073, vx: -0.07666532051590731, vz: -0.09243420419608132, steer: 0 };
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
    const ride = groundHeightAtAxles(bump.x - 1.4, bump.z, bump.heading, body.wheelbase);
    assert.ok(ride.heightMeters > 0 && ride.slope > 0.03, `climbing: ${ride.slope}`);
    const entering = (x: number): DriveState => ({ x, z: bump.z, heading: bump.heading, vx: 10, vz: 0, steer: 0, ...AT_REST_DRIVE_TELEMETRY });
    for (const { name, driver } of DRIVEN_CARS) {
      const crossing = driver.open(entering(bump.x - 3), {}, 0.7);
      const flat = driver.open(entering(bump.x - 20), {}, 0.7);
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
  const kinds: readonly TrackTextureKind[] = ['asphalt', 'grass', 'concrete', 'bump'];

  it('are deterministic, opaque and change with the seed', () => {
    for (const kind of kinds) {
      const a = bakeTrackTexture(kind, 64, 3);
      assert.deepEqual(bakeTrackTexture(kind, 64, 3).color, a.color, kind);
      assert.notDeepEqual(bakeTrackTexture(kind, 64, 4).color, a.color, kind);
      assert.ok(a.color.every((value, index) => index % 4 !== 3 || value === 255), kind);
    }
  });

  it('tile without a seam', () => {
    for (const kind of kinds) {
      const { color, size } = bakeTrackTexture(kind, 128, 1);
      const step = (from: number, to: number): number => {
        let total = 0;
        for (let y = 0; y < size; y += 1) total += Math.abs((color[(y * size + from) * 4 + 1] ?? 0) - (color[(y * size + to) * 4 + 1] ?? 0));
        return total / size;
      };
      let inner = 0;
      for (let x = 1; x < size; x += 1) inner = Math.max(inner, step(x - 1, x));
      assert.ok(step(size - 1, 0) <= inner * 1.05, `${kind}: seam ${step(size - 1, 0).toFixed(1)} vs ${inner.toFixed(1)}`);
    }
  });
});
