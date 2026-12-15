// Driving dynamics (docs/PHYSICS_PLAN.md, Fase 4b): layer A keeps the arcade feel, layer B holds the physics of the car.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createMulberry32 } from '../src/core/random/prng';
import { simulateStraightLineRun } from '../src/model/physics/dyno';
import { driveDynamicsFromPhysicsSummary, REAR_LATERAL_GRIP_FACTOR, TIRE_SLIP_ANGLE_AT_PEAK_RADIANS, type DriveDynamics } from '../src/model/play/drive-dynamics';
import {
  AT_REST_DRIVE_TELEMETRY,
  driveBodyOf,
  forwardSpeed,
  NO_DRIVE_INPUT,
  PHYSICS_STEP,
  steerRangeRadians,
  stepDrive,
  type DriveBody,
  type DriveInput,
  type DriveState,
  FLAT_GROUND,
} from '../src/model/play/drive-physics';
import { surfaceAt, TRACK_MEDIANS, TRACK_START, TRACK_WALLS } from '../src/model/play/track';
import { generateValid, pointInsideRing, PRESETS, presetRecipe, recipeWith } from './helpers';

const STEPS_PER_SECOND = Math.round(1 / PHYSICS_STEP);
const KILOMETERS_PER_HOUR = 3.6;
const GRAVITY = 9.81;
const HUNDRED_KILOMETERS_PER_HOUR = 100 / KILOMETERS_PER_HOUR;
const STEADY_TURN_SECONDS = 12;
const STEADY_TURN_SETTLED_FROM_SECONDS = 8;
/** Above the fastest car compared here (about 73 m/s): a car that gets past it has gained energy from nowhere. */
const FASTEST_ACCEPTABLE_SPEED_METERS_PER_SECOND = 80;

const defaultMetadata = generateValid(recipeWith({})).metadata;
const defaultPhysics = defaultMetadata.physics;
if (!defaultPhysics) throw new Error('the default car has no physics summary');
const body = driveBodyOf(defaultMetadata);

function bodyOfPreset(presetId: string): DriveBody {
  const preset = PRESETS.find((candidate) => candidate.id === presetId);
  if (!preset) throw new Error(`preset ${presetId} not found`);
  return driveBodyOf(generateValid(presetRecipe(preset, 0)).metadata);
}

function dynamicsOf(driven: DriveBody): DriveDynamics {
  if (!driven.dynamics) throw new Error('the car has no dynamics');
  return driven.dynamics;
}

/** Heading 0 looks along +Z, so a car at `speed` just has `vz`. */
const atRest = (speed = 0): DriveState => ({ x: 0, z: 0, heading: 0, vx: 0, vz: speed, steer: 0, ...AT_REST_DRIVE_TELEMETRY });

/** Layer A/B measure the car on flat asphalt only: surface and ground are injected constant, position stays irrelevant. */
const ASPHALT_SURFACE = surfaceAt(TRACK_START.x, TRACK_START.z);
type SurfaceOf = (x: number, z: number) => ReturnType<typeof surfaceAt>;
const step = (state: DriveState, input: Partial<DriveInput>, driven: DriveBody = body, surfaceOf: SurfaceOf = () => ASPHALT_SURFACE): DriveState =>
  stepDrive({ state, input: { ...NO_DRIVE_INPUT, ...input }, body: driven, walls: [], surfaceOf, groundOf: FLAT_GROUND });

function advance(state: DriveState, input: Partial<DriveInput>, seconds: number, driven: DriveBody = body, surfaceOf?: SurfaceOf): DriveState {
  let next = state;
  for (let count = 0; count < seconds * STEPS_PER_SECOND; count += 1) next = step(next, input, driven, surfaceOf);
  return next;
}

/** Throttle and brake that keep a constant speed (closed loop, as a player would). */
const holdingSpeed = (state: DriveState, target: number): Pick<DriveInput, 'throttle' | 'brake'> => ({
  throttle: forwardSpeed(state) < target - 0.05,
  brake: forwardSpeed(state) > target + 0.3,
});

const wrapAngle = (angle: number): number => Math.atan2(Math.sin(angle), Math.cos(angle));

function secondsToHundred(driven: DriveBody): number {
  let state = atRest();
  for (let count = 1; count <= 60 * STEPS_PER_SECOND; count += 1) {
    const before = forwardSpeed(state);
    state = step(state, { throttle: true }, driven);
    const speed = forwardSpeed(state);
    if (speed >= HUNDRED_KILOMETERS_PER_HOUR) return (count - 1 + (HUNDRED_KILOMETERS_PER_HOUR - before) / (speed - before)) * PHYSICS_STEP;
  }
  return Number.POSITIVE_INFINITY;
}

function brakeFrom(driven: DriveBody, speed: number): { distanceMeters: number; peakGripUtilization: number } {
  let state = atRest(speed);
  let distanceMeters = 0;
  let peakGripUtilization = 0;
  for (let count = 0; count < 30 * STEPS_PER_SECOND && forwardSpeed(state) > 0.3; count += 1) {
    const before = state;
    state = step(state, { brake: true }, driven);
    distanceMeters += Math.hypot(state.x - before.x, state.z - before.z);
    peakGripUtilization = Math.max(peakGripUtilization, state.gripUtilization);
  }
  return { distanceMeters, peakGripUtilization };
}

/** Radius, yaw rate and mean speed of a turn held at constant speed (as far as the tires allow), measured once the car has settled. */
function steadyTurn(driven: DriveBody, kilometersPerHour: number, steerFraction: number): { radiusMeters: number; yawRate: number; meanSpeed: number } {
  const target = kilometersPerHour / KILOMETERS_PER_HOUR;
  const settledFrom = STEADY_TURN_SETTLED_FROM_SECONDS * STEPS_PER_SECOND;
  let state = atRest(target);
  let distance = 0;
  let heading = 0;
  for (let count = 0; count < STEADY_TURN_SECONDS * STEPS_PER_SECOND; count += 1) {
    const before = state;
    const range = steerRangeRadians(driven, forwardSpeed(state));
    state = step(state, { ...holdingSpeed(state, target), left: state.steer < steerFraction * range }, driven);
    if (count < settledFrom) continue;
    distance += Math.hypot(state.x - before.x, state.z - before.z);
    heading += wrapAngle(state.heading - before.heading);
  }
  const settledSeconds = STEADY_TURN_SECONDS - STEADY_TURN_SETTLED_FROM_SECONDS;
  return { radiusMeters: distance / Math.abs(heading), yawRate: heading / settledSeconds, meanSpeed: distance / settledSeconds };
}

/** Seconds a held key takes, from straight ahead, to turn the wheels by `goalRadians`. */
function steerResponseSeconds(driven: DriveBody, kilometersPerHour: number, goalRadians: number): number {
  const target = kilometersPerHour / KILOMETERS_PER_HOUR;
  const goal = goalRadians;
  let state = atRest(target);
  for (let count = 0; count < 2 * STEPS_PER_SECOND; count += 1) state = step(state, holdingSpeed(state, target), driven);
  for (let count = 1; count <= 2 * STEPS_PER_SECOND; count += 1) {
    state = step(state, { ...holdingSpeed(state, target), left: true }, driven);
    if (state.steer >= goal) return count * PHYSICS_STEP;
  }
  return Number.POSITIVE_INFINITY;
}

/** Cars the physics is compared on: the default, a light classic, an all-wheel-drive truck and a fast all-wheel-drive coupe. */
const COMPARED_CARS = [
  { name: 'default car', driven: body },
  { name: 'car.mini-classico', driven: bodyOfPreset('car.mini-classico') },
  { name: 'car.picape-cabine-dupla', driven: bodyOfPreset('car.picape-cabine-dupla') },
  { name: 'car.skyline-r34', driven: bodyOfPreset('car.skyline-r34') },
] as const;

describe('layer B: the physics of the car against the dynamometer', () => {
  for (const { name, driven } of COMPARED_CARS) {
    const dynamics = dynamicsOf(driven);
    const run = simulateStraightLineRun({
      ...dynamics.drivetrain,
      massKilograms: dynamics.massKilograms,
      centerOfMassHeightMeters: dynamics.centerOfMassHeightMeters,
      wheelbaseMeters: dynamics.wheelbaseMeters,
      frontWeightFraction: dynamics.frontWeightFraction,
      drivenAxles: dynamics.drivenAxles,
      frictionCoefficient: dynamics.frictionCoefficient,
      rollingResistanceCoefficient: dynamics.rollingResistanceCoefficient,
      dragAreaSquareMeters: dynamics.dragAreaSquareMeters,
    });

    const { zeroToHundredSeconds, topSpeedKilometersPerHour } = run;
    if (zeroToHundredSeconds === null || topSpeedKilometersPerHour === null) throw new Error(`${name}: the dynamometer reached neither 100 km/h nor a top speed`);

    it(`${name}: 0 to 100 km/h within 0.3 s of the dynamometer`, () => {
      const seconds = secondsToHundred(driven);
      assert.ok(Math.abs(seconds - zeroToHundredSeconds) <= 0.3, `${seconds} vs ${zeroToHundredSeconds}`);
    });

    it(`${name}: top speed within 5 % of the dynamometer`, () => {
      const topSpeed = forwardSpeed(advance(atRest(), { throttle: true }, 150, driven)) * KILOMETERS_PER_HOUR;
      assert.ok(Math.abs(topSpeed / topSpeedKilometersPerHour - 1) <= 0.05, `${topSpeed} vs ${topSpeedKilometersPerHour}`);
    });

    it(`${name}: brakes from 100 km/h in 40 to 48 m, using the tire grip and not more`, () => {
      const { distanceMeters, peakGripUtilization } = brakeFrom(driven, HUNDRED_KILOMETERS_PER_HOUR);
      assert.ok(distanceMeters >= 40 && distanceMeters <= 48, `${distanceMeters.toFixed(1)} m`);
      assert.ok(peakGripUtilization > 0.95 && peakGripUtilization <= 1.01, `${peakGripUtilization}`);
    });

    it(`${name}: no tight turn beats the tire limit`, () => {
      // The front-drive car at the limit cannot hold its speed, so the circle is checked at the speed it really kept.
      const { frictionCoefficient, frontWeightFraction } = dynamics;
      const lateralLimit = frictionCoefficient * GRAVITY * (frontWeightFraction + (1 - frontWeightFraction) * REAR_LATERAL_GRIP_FACTOR);
      for (const kilometersPerHour of [60, 100]) {
        const { radiusMeters, meanSpeed } = steadyTurn(driven, kilometersPerHour, 1);
        assert.ok(radiusMeters >= meanSpeed ** 2 / lateralLimit, `${name} at ${kilometersPerHour} km/h: ${radiusMeters.toFixed(1)} m at ${(meanSpeed * KILOMETERS_PER_HOUR).toFixed(0)} km/h`);
      }
    });
  }

  it('a pickup needs at least a second more than a sports coupe to reach 100 km/h', () => {
    const pickup = secondsToHundred(bodyOfPreset('car.picape-cabine-dupla'));
    const coupe = secondsToHundred(bodyOfPreset('car.skyline-r34'));
    assert.ok(pickup - coupe >= 1, `${pickup} vs ${coupe}`);
  });

  it('shifts up on the way to the top speed without hunting between gears', () => {
    let state = atRest();
    let shifts = 0;
    for (let count = 0; count < 120 * STEPS_PER_SECOND; count += 1) {
      const gearBefore = state.gearIndex;
      state = step(state, { throttle: true });
      if (state.gearIndex !== gearBefore) shifts += 1;
    }
    assert.ok(state.gearIndex >= 3, `ended in gear ${state.gearIndex + 1}`);
    assert.ok(shifts <= 8, `${shifts} shifts`);
  });

  it('reports engine speed inside the idle-to-redline range while driving', () => {
    const dynamics = dynamicsOf(body);
    let state = atRest();
    for (let count = 0; count < 20 * STEPS_PER_SECOND; count += 1) {
      state = step(state, { throttle: true });
      assert.ok(state.engineRevolutionsPerMinute <= dynamics.drivetrain.engine.redlineRevolutionsPerMinute, `${state.engineRevolutionsPerMinute} rpm`);
      if (count > STEPS_PER_SECOND) assert.ok(state.engineRevolutionsPerMinute >= dynamics.drivetrain.engine.idleRevolutionsPerMinute);
    }
  });

  it('slows a car that lifts off the pedal, more than rolling and drag alone would', () => {
    const cruising = atRest(30);
    const coasting = advance(cruising, {}, 3);
    const dynamics = dynamicsOf(body);
    const rollingAndDragDeceleration = dynamics.rollingResistanceCoefficient * GRAVITY + (0.5 * 1.225 * dynamics.dragAreaSquareMeters * 30 ** 2) / dynamics.massKilograms;
    assert.ok(forwardSpeed(cruising) - forwardSpeed(coasting) > 3 * rollingAndDragDeceleration, `${forwardSpeed(coasting)}`);
  });
});

describe('layer A: the feel the arcade car had', () => {
  it('turns the wheels at the arcade rate at a crawl, and to the tire peak slip angle within a fifth of a second at speed', () => {
    const crawlGoal = 0.63 * steerRangeRadians(body, 10 / KILOMETERS_PER_HOUR);
    const crawlSeconds = steerResponseSeconds(body, 10, crawlGoal);
    const crawlExpected = crawlGoal / 2.5; // 2.5 rad/s: the arcade steering slew rate
    assert.ok(crawlSeconds >= crawlExpected * 0.8 && crawlSeconds <= crawlExpected + 2 * PHYSICS_STEP, `${crawlSeconds} vs ${crawlExpected}`);
    for (const kilometersPerHour of [60, 120]) {
      const seconds = steerResponseSeconds(body, kilometersPerHour, 0.63 * TIRE_SLIP_ANGLE_AT_PEAK_RADIANS);
      assert.ok(seconds <= 0.2, `${kilometersPerHour} km/h: ${seconds} s`);
    }
  });

  it('half lock at 30 km/h draws a circle of about 10.8 m, within 15 %', () => {
    const { radiusMeters } = steadyTurn(body, 30, 0.5);
    assert.ok(Math.abs(radiusMeters / 10.8 - 1) <= 0.15, `${radiusMeters}`);
  });

  it('crawling at 10 km/h on full lock draws a circle of about 3.8 m, within 10 %', () => {
    const { radiusMeters } = steadyTurn(body, 10, 1);
    assert.ok(Math.abs(radiusMeters / 3.8 - 1) <= 0.1, `${radiusMeters}`);
  });

  it('yaws at low speed within 25 % of the kinematic car', () => {
    const speed = 20 / KILOMETERS_PER_HOUR;
    const kinematic = (speed * Math.tan(steerRangeRadians(body, speed))) / body.wheelbase;
    const { yawRate } = steadyTurn(body, 20, 1);
    assert.ok(Math.abs(yawRate / kinematic - 1) <= 0.25, `${yawRate} vs ${kinematic}`);
  });

  it('stands still when parked with the wheels turned', () => {
    let state = atRest();
    for (let count = 0; count < 10 * STEPS_PER_SECOND; count += 1) state = step(state, { left: count % 240 < 120, right: count % 240 >= 120 });
    assert.ok(Math.hypot(state.x, state.z) < 1e-9 && Math.abs(state.heading) < 1e-9);
  });

  it('steers while creeping forward, so a parking manoeuvre still works', () => {
    let state = atRest();
    for (let count = 0; count < 3 * STEPS_PER_SECOND; count += 1) state = step(state, { throttle: count < 60, left: true });
    assert.ok(state.heading > 0.3, `${state.heading}`);
  });

  it('mirrors left and right exactly, forward and in reverse', () => {
    for (const speed of [10, -4]) {
      const left = advance(atRest(speed), { left: true }, 1);
      const right = advance(atRest(speed), { right: true }, 1);
      assert.ok(Math.abs(left.heading + right.heading) < 1e-9 && Math.abs(left.x + right.x) < 1e-9, `${speed}`);
      assert.ok(Math.abs(left.heading) > 0.01);
    }
  });
});

describe('weight transfer and traction', () => {
  const lowGrip = (drivenAxles: DriveDynamics['drivenAxles'], frontWeightFraction: number): DriveBody => ({
    ...body,
    dynamics: driveDynamicsFromPhysicsSummary({ ...defaultPhysics, drivenAxles, frontWeightFraction, tire: { ...defaultPhysics.tire, frictionCoefficient: 0.3 } }, 0),
  });
  const secondsToFifty = (driven: DriveBody): number => {
    let state = atRest();
    for (let count = 1; count <= 60 * STEPS_PER_SECOND; count += 1) {
      state = step(state, { throttle: true }, driven);
      if (forwardSpeed(state) >= 50 / KILOMETERS_PER_HOUR) return count * PHYSICS_STEP;
    }
    return Number.POSITIVE_INFINITY;
  };

  it('on ice all-wheel drive pulls away first, then the axle that carries the weight', () => {
    const front = secondsToFifty(lowGrip('front', 0.65));
    const rear = secondsToFifty(lowGrip('rear', 0.65));
    const all = secondsToFifty(lowGrip('all', 0.65));
    assert.ok(all < front && front < rear, `all ${all}, front ${front}, rear ${rear}`);
  });

  it('on ice a rear-heavy car pulls away better driven by the rear', () => {
    const front = secondsToFifty(lowGrip('front', 0.4));
    const rear = secondsToFifty(lowGrip('rear', 0.4));
    assert.ok(rear < front, `front ${front}, rear ${rear}`);
  });

  it('pulling the handbrake in a turn reports a slide, and a straight cruise does not', () => {
    const cruising = advance(atRest(), { throttle: true }, 6);
    assert.equal(advance(cruising, {}, 1).slipping, false);
    assert.equal(advance(cruising, { left: true, handbrake: true }, 1).slipping, true);
    assert.ok(advance(cruising, { left: true, handbrake: true }, 1).gripUtilization > 1);
  });
});

describe('the numbers the car brings in', () => {
  it('measure the centre of mass height from the ground, whatever the pivot or the scale', () => {
    const reference = dynamicsOf(body).centerOfMassHeightMeters;
    for (const parameters of [{ 'base.pivotMode': 'bounds-center' }, { 'base.pivotMode': 'rear-axle' }, { 'base.scaleMultiplier': 2 }, { 'base.pivotMode': 'bounds-center', 'base.scaleMultiplier': 2 }]) {
      const height = dynamicsOf(driveBodyOf(generateValid(recipeWith(parameters)).metadata)).centerOfMassHeightMeters;
      assert.ok(Math.abs(height - reference) < 1e-3, `${JSON.stringify(parameters)}: ${height} vs ${reference}`);
    }
  });

  it('fall back to the arcade car when the summary is missing', () => {
    const { physics: _physics, ...withoutPhysics } = defaultMetadata;
    assert.equal(driveBodyOf(withoutPhysics).dynamics, null);
  });

  it('refuse what cannot be driven instead of throwing', () => {
    const invalid: Readonly<Record<string, Parameters<typeof driveDynamicsFromPhysicsSummary>[0]>> = {
      'no mass': { ...defaultPhysics, massKilograms: 0 },
      'mass not a number': { ...defaultPhysics, massKilograms: Number.NaN },
      'no friction': { ...defaultPhysics, tire: { ...defaultPhysics.tire, frictionCoefficient: 0 } },
      'friction beyond any tire': { ...defaultPhysics, tire: { ...defaultPhysics.tire, frictionCoefficient: 3 } },
      'no weight on the front': { ...defaultPhysics, frontWeightFraction: 0 },
      'no weight on the rear': { ...defaultPhysics, frontWeightFraction: 1 },
      'no wheelbase': { ...defaultPhysics, wheelbaseMeters: 0 },
      'no yaw inertia': { ...defaultPhysics, yawInertiaKilogramSquareMeters: 0 },
      'empty torque curve': { ...defaultPhysics, engine: { ...defaultPhysics.engine, torqueCurve: [] } },
      'torque curve out of order': { ...defaultPhysics, engine: { ...defaultPhysics.engine, torqueCurve: [...defaultPhysics.engine.torqueCurve].reverse() } },
      'no gears': { ...defaultPhysics, gearing: { ...defaultPhysics.gearing, gearRatios: [] } },
      'efficiency above one': { ...defaultPhysics, gearing: { ...defaultPhysics.gearing, efficiency: 1.2 } },
    };
    for (const [label, summary] of Object.entries(invalid)) assert.equal(driveDynamicsFromPhysicsSummary(summary, 0), null, label);
    assert.equal(driveDynamicsFromPhysicsSummary(defaultPhysics, 5), null, 'ground above the centre of mass');
    assert.notEqual(driveDynamicsFromPhysicsSummary(defaultPhysics, 0), null);
  });
});

describe('stability', () => {
  it('is deterministic: the same keys give the same state, bit for bit', () => {
    const drive = (): string => {
      const rng = createMulberry32(21);
      let state: DriveState = { ...TRACK_START, vx: 0, vz: 0, steer: 0, ...AT_REST_DRIVE_TELEMETRY };
      for (let second = 0; second < 60; second += 1) {
        const input = { throttle: rng.nextFloat() < 0.8, brake: rng.nextFloat() < 0.15, left: rng.nextFloat() < 0.35, right: rng.nextFloat() < 0.35, handbrake: rng.nextFloat() < 0.1 };
        for (let count = 0; count < STEPS_PER_SECOND; count += 1) state = stepDrive({ state, input: { ...NO_DRIVE_INPUT, ...input }, body, walls: TRACK_WALLS });
      }
      return JSON.stringify(state);
    };
    assert.equal(drive(), drive());
  });

  it('stays finite and under the top speed whatever the keys do, walls included', () => {
    for (const { name, driven } of COMPARED_CARS) {
      const rng = createMulberry32(12345);
      let state: DriveState = { ...TRACK_START, vx: 0, vz: 0, steer: 0, ...AT_REST_DRIVE_TELEMETRY };
      for (let second = 0; second < 200; second += 1) {
        const input = { throttle: rng.nextFloat() < 0.8, brake: rng.nextFloat() < 0.15, left: rng.nextFloat() < 0.35, right: rng.nextFloat() < 0.35, handbrake: rng.nextFloat() < 0.1 };
        for (let count = 0; count < STEPS_PER_SECOND; count += 1) {
          state = stepDrive({ state, input: { ...NO_DRIVE_INPUT, ...input }, body: driven, walls: TRACK_WALLS });
          const numbers = [state.x, state.z, state.heading, state.vx, state.vz, state.steer, state.yawRateRadiansPerSecond, state.engineRevolutionsPerMinute, state.gripUtilization];
          assert.ok(numbers.every(Number.isFinite), `${name} at second ${second}`);
        }
        assert.ok(Math.hypot(state.vx, state.vz) <= FASTEST_ACCEPTABLE_SPEED_METERS_PER_SECOND, `${name}: ${Math.hypot(state.vx, state.vz)} m/s at second ${second}`);
      }
    }
  });

  it('settles the wheel braking straight after a turn: no swing around 5 m/s with the key released', () => {
    for (const { name, driven } of COMPARED_CARS) {
      let state = advance(atRest(15), { throttle: true, left: true }, 1, driven);
      let largestSlowSteer = 0;
      let yawSignChanges = 0;
      for (let count = 0; count < 4 * STEPS_PER_SECOND; count += 1) {
        const next = step(state, { brake: true }, driven);
        if (forwardSpeed(next) < 9) largestSlowSteer = Math.max(largestSlowSteer, Math.abs(next.steer));
        if (next.yawRateRadiansPerSecond * state.yawRateRadiansPerSecond < 0 && Math.abs(next.yawRateRadiansPerSecond) > 0.01) yawSignChanges += 1;
        state = next;
      }
      assert.ok(largestSlowSteer < 0.02, `${name}: wheel at ${largestSlowSteer.toFixed(3)} rad under 9 m/s`);
      assert.ok(yawSignChanges <= 1, `${name}: yaw changed side ${yawSignChanges} times`);
    }
  });

  it('keeps the arcade path when the car has no dynamics: the brake pedal still reverses', () => {
    const arcade: DriveBody = { ...body, dynamics: null };
    const backing = advance(advance(atRest(), { throttle: true }, 2, arcade), { brake: true }, 6, arcade);
    assert.ok(forwardSpeed(backing) < -3 && forwardSpeed(backing) >= -6);
    assert.deepEqual({ ...backing, ...AT_REST_DRIVE_TELEMETRY }, backing, 'telemetry stays at rest');
  });
});

describe('surfaces', () => {
  it('grass cuts the launch grip and adds rolling drag', () => {
    const grass = surfaceAt(...pointInsideRing(TRACK_MEDIANS[0]!));
    assert.equal(grass.kind, 'grass');
    const onGrass = (): SurfaceOf => () => grass;
    const onAsphaltSpeed = forwardSpeed(advance(atRest(), { throttle: true }, 3));
    const onGrassSpeed = forwardSpeed(advance(atRest(), { throttle: true }, 3, body, onGrass()));
    assert.ok(onGrassSpeed < onAsphaltSpeed * 0.7, `${onGrassSpeed.toFixed(1)} vs ${onAsphaltSpeed.toFixed(1)} m/s`);
  });

  it('the same held key draws a wider turn on grass than on asphalt', () => {
    const grass = surfaceAt(...pointInsideRing(TRACK_MEDIANS[0]!));
    const headingAfterTwoSeconds = (surfaceOf?: SurfaceOf): number => {
      let state = atRest(60 / KILOMETERS_PER_HOUR);
      for (let count = 0; count < 2 * STEPS_PER_SECOND; count += 1) state = step(state, { ...holdingSpeed(state, 60 / KILOMETERS_PER_HOUR), left: true }, body, surfaceOf);
      return state.heading;
    };
    const onAsphalt = headingAfterTwoSeconds();
    const onGrass = headingAfterTwoSeconds(() => grass);
    assert.ok(onGrass < onAsphalt * 0.7, `${onGrass} vs ${onAsphalt} rad`);
  });
});

/** One car per driven axle: the default drives the front, the Evo all four, the Fusca the rear. */
const HANDLING_CARS = [
  { name: 'default car (front drive)', driven: body },
  { name: 'car.evo-sedan (all-wheel drive)', driven: bodyOfPreset('car.evo-sedan') },
  { name: 'car.fusca (rear drive)', driven: bodyOfPreset('car.fusca') },
];

/** Below this speed the sideslip angle is noise: the velocity is too small to give it a direction. */
const SIDESLIP_MEASURED_FROM_METERS_PER_SECOND = 3;

const sideslipOf = (state: DriveState): number => wrapAngle(Math.atan2(state.vx, state.vz) - state.heading);

/** Drives `seconds` of binary keys from `kilometersPerHour` straight ahead and records how far the car slid. */
function driveKeys(
  driven: DriveBody,
  kilometersPerHour: number,
  keys: (seconds: number, state: DriveState) => Partial<DriveInput>,
  seconds: number,
): { state: DriveState; peakSideslipRadians: number; peakLateralG: number; turnedRadians: number } {
  let state = atRest(kilometersPerHour / KILOMETERS_PER_HOUR);
  let peakSideslipRadians = 0;
  let peakLateralG = 0;
  let turnedRadians = 0;
  for (let count = 0; count < seconds * STEPS_PER_SECOND; count += 1) {
    const before = state;
    state = step(state, keys(count * PHYSICS_STEP, state), driven);
    turnedRadians += wrapAngle(state.heading - before.heading);
    peakLateralG = Math.max(peakLateralG, Math.abs(state.previousLateralAccelerationMetersPerSecondSquared) / GRAVITY);
    if (Math.hypot(state.vx, state.vz) > SIDESLIP_MEASURED_FROM_METERS_PER_SECOND) peakSideslipRadians = Math.max(peakSideslipRadians, Math.abs(sideslipOf(state)));
  }
  return { state, peakSideslipRadians, peakLateralG, turnedRadians };
}

const degreesOf = (radians: number): number => (radians * 180) / Math.PI;

/** The wheels need this long to reach their peak slip angle; the car is judged once the turn is asked for in full. */
const TURN_ASKED_FROM_SECONDS = 0.3;
/** Below this the stability control and the slip-angle steering hand over to the crawl model. */
const TRAIL_BRAKE_MEASURED_ABOVE_METERS_PER_SECOND = 5;

/**
 * Brake and left held together from `kilometersPerHour` (ADR-24). `lowestYawUse` is the slowest rotation over the rotation the grip carries
 * (`r·u / μg`, 1 is a turn at the tire limit); `peakDecelerationG` is the hardest the car slowed, in g.
 */
function trailBrake(driven: DriveBody, kilometersPerHour: number): { lowestYawUse: number; peakDecelerationG: number } {
  const grip = dynamicsOf(driven).frictionCoefficient * GRAVITY;
  let state = atRest(kilometersPerHour / KILOMETERS_PER_HOUR);
  let lowestYawUse = Number.POSITIVE_INFINITY;
  let peakDecelerationG = 0;
  for (let count = 1; forwardSpeed(state) > TRAIL_BRAKE_MEASURED_ABOVE_METERS_PER_SECOND; count += 1) {
    state = step(state, { brake: true, left: true }, driven);
    if (count * PHYSICS_STEP < TURN_ASKED_FROM_SECONDS) continue;
    lowestYawUse = Math.min(lowestYawUse, (state.yawRateRadiansPerSecond * forwardSpeed(state)) / grip);
    peakDecelerationG = Math.max(peakDecelerationG, -state.previousLongitudinalAccelerationMetersPerSecondSquared / GRAVITY);
  }
  return { lowestYawUse, peakDecelerationG };
}

/** How long the handbrake turns the car in before it is let go, and how long the car is then driven. */
const HANDBRAKE_TURN_PULL_SECONDS = 0.6;
const HANDBRAKE_TURN_AFTER_SECONDS = 3.4;

/**
 * Left and handbrake from 60 km/h, then `keys` once the handbrake is let go (ADR-28). `lowestYawRateAfterRelease` below 0 is the car rotating
 * to the right, against the left turn; `heldDriftSeconds` is how long the drift lasted after the release.
 */
function handbrakeTurn(driven: DriveBody, keys: (state: DriveState) => Partial<DriveInput>) {
  let lowestYawRateAfterRelease = Number.POSITIVE_INFINITY;
  let heldDriftSeconds = 0;
  const run = driveKeys(
    driven,
    60,
    (seconds, state) => {
      if (seconds < HANDBRAKE_TURN_PULL_SECONDS) return { left: true, handbrake: true };
      lowestYawRateAfterRelease = Math.min(lowestYawRateAfterRelease, state.yawRateRadiansPerSecond);
      if (state.isDriftHeld) heldDriftSeconds += PHYSICS_STEP;
      return keys(state);
    },
    HANDBRAKE_TURN_PULL_SECONDS + HANDBRAKE_TURN_AFTER_SECONDS,
  );
  return { ...run, lowestYawRateAfterRelease, heldDriftSeconds };
}

describe('handling: assisted and recoverable on the keyboard', () => {
  for (const { name, driven } of HANDLING_CARS) {
    it(`${name}: full throttle in a turn at 80 km/h pulls more than 0.8 g without sliding`, () => {
      const run = driveKeys(driven, 80, () => ({ throttle: true, left: true }), 3);
      assert.ok(run.peakLateralG > 0.8, `${run.peakLateralG} g`);
      assert.ok(degreesOf(run.peakSideslipRadians) < 10, `${degreesOf(run.peakSideslipRadians)}°`);
    });

    it(`${name}: lifting off in a turn at 80 km/h does not spin the car`, () => {
      const run = driveKeys(driven, 80, () => ({ left: true }), 3);
      assert.ok(degreesOf(run.peakSideslipRadians) < 10, `${degreesOf(run.peakSideslipRadians)}°`);
    });

    it(`${name}: braking hard in a turn at 100 km/h keeps turning and stays under 20° of slide`, () => {
      const run = driveKeys(driven, 100, () => ({ brake: true, left: true }), 2.5);
      assert.ok(degreesOf(run.peakSideslipRadians) < 20, `${degreesOf(run.peakSideslipRadians)}°`);
      assert.ok(degreesOf(run.turnedRadians) > 20, `turned ${degreesOf(run.turnedRadians)}°`);
    });

    for (const kilometersPerHour of [70, 100]) {
      it(`${name}: braking and turning at ${kilometersPerHour} km/h keeps rotating into the turn, never past what the tires hold`, () => {
        const run = trailBrake(driven, kilometersPerHour);
        assert.ok(run.lowestYawUse > 0.3, `slowest rotation ${run.lowestYawUse.toFixed(2)} of the grip`);
        assert.ok(run.peakDecelerationG < dynamicsOf(driven).frictionCoefficient, `${run.peakDecelerationG.toFixed(2)} g`);
      });
    }

    it(`${name}: a slalom at 80 km/h stays under 10° of slide`, () => {
      const target = 80 / KILOMETERS_PER_HOUR;
      const run = driveKeys(driven, 80, (seconds, state) => ({ ...holdingSpeed(state, target), left: Math.floor(seconds) % 2 === 0, right: Math.floor(seconds) % 2 === 1 }), 6);
      assert.ok(degreesOf(run.peakSideslipRadians) < 10, `${degreesOf(run.peakSideslipRadians)}°`);
    });

    it(`${name}: a handbrake flick at 60 km/h slides past 15°, then straightens within 2 s of letting go`, () => {
      const release = 0.6;
      const run = driveKeys(driven, 60, (seconds) => ({ left: true, handbrake: seconds < release, throttle: seconds >= release }), release + 2);
      assert.ok(degreesOf(run.peakSideslipRadians) > 15, `${degreesOf(run.peakSideslipRadians)}°`);
      assert.ok(degreesOf(Math.abs(sideslipOf(run.state))) < 5, `${degreesOf(sideslipOf(run.state))}°`);
    });

    it(`${name}: a handbrake turn held into the turn on the throttle never swings the car to the other side (ADR-28)`, () => {
      const run = handbrakeTurn(driven, () => ({ left: true, throttle: true }));
      assert.ok(run.lowestYawRateAfterRelease > -0.15, `${run.lowestYawRateAfterRelease.toFixed(2)} rad/s against the key`);
      assert.ok(degreesOf(Math.abs(sideslipOf(run.state))) < 5, `${degreesOf(sideslipOf(run.state))}° left at the end`);
    });

    it(`${name}: a handbrake turn held into the turn off the throttle does not spin (ADR-28)`, () => {
      const run = handbrakeTurn(driven, () => ({ left: true }));
      assert.ok(degreesOf(run.peakSideslipRadians) < 50, `${degreesOf(run.peakSideslipRadians)}°`);
      assert.ok(degreesOf(run.turnedRadians) > 90, `turned ${degreesOf(run.turnedRadians)}°`);
    });

    it(`${name}: letting go of the key at 90 km/h brings the car back to straight`, () => {
      const target = 90 / KILOMETERS_PER_HOUR;
      const run = driveKeys(driven, 90, (seconds, state) => ({ ...holdingSpeed(state, target), left: seconds < 1.5 }), 4);
      assert.ok(Math.abs(run.state.yawRateRadiansPerSecond) < 0.05, `${run.state.yawRateRadiansPerSecond} rad/s`);
      assert.ok(Math.abs(run.state.steer) < 0.01, `${run.state.steer} rad`);
    });
  }
});

describe('a drift held after the handbrake (ADR-28)', () => {
  const frontDriven = body;
  const powerfulRearDriven = bodyOfPreset('car.tuner-rx7');

  it('lasts longer on the throttle in a powerful rear-driven car than in a front-driven one: the drivetrain decides', () => {
    const rear = handbrakeTurn(powerfulRearDriven, () => ({ left: true, throttle: true }));
    const front = handbrakeTurn(frontDriven, () => ({ left: true, throttle: true }));
    assert.ok(rear.heldDriftSeconds > front.heldDriftSeconds + 0.5, `rear ${rear.heldDriftSeconds.toFixed(2)} s, front ${front.heldDriftSeconds.toFixed(2)} s`);
  });

  it('a rear-driven car on the throttle can be held at a drift angle and still lines up afterwards', () => {
    const run = handbrakeTurn(powerfulRearDriven, () => ({ left: true, throttle: true }));
    assert.ok(degreesOf(run.peakSideslipRadians) > 30, `${degreesOf(run.peakSideslipRadians)}°`);
    assert.ok(degreesOf(Math.abs(sideslipOf(run.state))) < 5, `${degreesOf(sideslipOf(run.state))}° left at the end`);
  });

  it('starts with the handbrake at speed, not at a crawl', () => {
    assert.equal(step(atRest(60 / KILOMETERS_PER_HOUR), { left: true, handbrake: true }).isDriftHeld, true);
    assert.equal(step(atRest(2), { left: true, handbrake: true }).isDriftHeld, false);
  });

  it('ends when the throttle is lifted or the brake pedal is pressed', () => {
    const pulled = advance(atRest(60 / KILOMETERS_PER_HOUR), { left: true, handbrake: true }, HANDBRAKE_TURN_PULL_SECONDS);
    assert.equal(step(pulled, { left: true, throttle: true }).isDriftHeld, true);
    assert.equal(step(pulled, { left: true }).isDriftHeld, false);
    assert.equal(step(pulled, { left: true, throttle: true, brake: true }).isDriftHeld, false);
  });

  it('lets the rear wheels spin and keeps the stability control from catching the slide', () => {
    const pulled = advance(atRest(60 / KILOMETERS_PER_HOUR), { left: true, handbrake: true }, HANDBRAKE_TURN_PULL_SECONDS, powerfulRearDriven);
    const drifting = step(pulled, { left: true, throttle: true }, powerfulRearDriven);
    assert.equal(drifting.telemetry.isTractionControlActive, false);
    assert.equal(drifting.telemetry.isStabilityControlActive, false);
  });
});

describe('arcade drift (ADR-30)', () => {
  const DRIFT_SPEED = 70 / KILOMETERS_PER_HOUR;
  const arcadeStep = (state: DriveState, input: Partial<DriveInput>): DriveState =>
    stepDrive({ state, input: { ...NO_DRIVE_INPUT, ...input }, body, walls: [], surfaceOf: () => ASPHALT_SURFACE, drivingStyle: 'arcade' });
  const arcadeAdvance = (state: DriveState, input: Partial<DriveInput>, seconds: number): DriveState => {
    let next = state;
    for (let count = 0; count < seconds * STEPS_PER_SECOND; count += 1) next = arcadeStep(next, input);
    return next;
  };
  const held = arcadeAdvance(arcadeAdvance(atRest(DRIFT_SPEED), { left: true, handbrake: true }, 0.2), { left: true, throttle: true }, 2);

  it('starts with the handbrake and a key at speed, toward the key, and not at a crawl', () => {
    assert.deepEqual(arcadeStep(atRest(DRIFT_SPEED), { right: true, handbrake: true }).arcadeDrift, { direction: -1, phase: 'held' });
    assert.equal(arcadeStep(atRest(DRIFT_SPEED), { left: true, handbrake: true }).isDriftHeld, true);
    assert.equal(arcadeStep(atRest(2), { left: true, handbrake: true }).arcadeDrift, null);
    assert.equal(arcadeStep(atRest(DRIFT_SPEED), { handbrake: true }).arcadeDrift, null);
  });

  it('holds the body at the drift angle with the key alone, turning toward it and counter-steering, without losing much speed', () => {
    assert.deepEqual(held.arcadeDrift, { direction: 1, phase: 'held' });
    assert.ok(Math.abs(degreesOf(-sideslipOf(held)) - 30) < 2, `${degreesOf(-sideslipOf(held)).toFixed(1)}°`);
    assert.ok(held.yawRateRadiansPerSecond > 0.3, `yaw ${held.yawRateRadiansPerSecond.toFixed(2)} rad/s`);
    assert.ok(held.steer < -0.3, `steer ${held.steer.toFixed(2)} rad`);
    assert.ok(held.previousLateralAccelerationMetersPerSecondSquared > 3, 'the body rolls into the drift');
    assert.ok(Math.hypot(held.vx, held.vz) > DRIFT_SPEED - 4, `${(Math.hypot(held.vx, held.vz) * KILOMETERS_PER_HOUR).toFixed(0)} km/h`);
  });

  it('straightens out when the key is let go, then gives the car back to the tires lined up', () => {
    assert.equal(arcadeStep(held, { throttle: true }).arcadeDrift?.phase, 'recovering');
    const out = arcadeAdvance(held, { throttle: true }, 1);
    assert.equal(out.arcadeDrift, null);
    assert.equal(out.isDriftHeld, false);
    assert.ok(degreesOf(Math.abs(sideslipOf(out))) < 2, `${degreesOf(sideslipOf(out)).toFixed(1)}° left`);
  });

  it('ends on the brake pedal or the other key, and a handbrake flick turns it to the other side', () => {
    assert.equal(arcadeStep(held, { left: true, brake: true }).arcadeDrift?.phase, 'recovering');
    assert.equal(arcadeStep(held, { right: true }).arcadeDrift?.phase, 'recovering');
    assert.deepEqual(arcadeStep(held, { right: true, handbrake: true }).arcadeDrift, { direction: -1, phase: 'held' });
  });

  it('never runs in sim-cade, the default of the physics', () => {
    const simcade = advance(advance(atRest(DRIFT_SPEED), { left: true, handbrake: true }, 0.2), { left: true, throttle: true }, 2);
    assert.equal(simcade.arcadeDrift, null);
  });
});
