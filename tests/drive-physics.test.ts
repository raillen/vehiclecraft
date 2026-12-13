// Driving dynamics (docs/PHYSICS_PLAN.md, Fase 4b): layer A keeps the arcade feel, layer B holds the physics of the car.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createMulberry32 } from '../src/core/random/prng';
import { simulateStraightLineRun } from '../src/model/physics/dyno';
import { driveDynamicsFromPhysicsSummary, type DriveDynamics } from '../src/model/play/drive-dynamics';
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
} from '../src/model/play/drive-physics';
import { surfaceAt, TRACK_START, TRACK_WALLS } from '../src/model/play/track';
import { generateValid, PRESETS, presetRecipe, recipeWith } from './helpers';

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

/** Layer A/B measure the car on asphalt only: the surface is injected constant, position stays irrelevant. */
const ASPHALT_SURFACE = surfaceAt(TRACK_START.x, TRACK_START.z);
type SurfaceOf = (x: number, z: number) => ReturnType<typeof surfaceAt>;
const step = (state: DriveState, input: Partial<DriveInput>, driven: DriveBody = body, surfaceOf: SurfaceOf = () => ASPHALT_SURFACE): DriveState =>
  stepDrive({ state, input: { ...NO_DRIVE_INPUT, ...input }, body: driven, walls: [], surfaceOf });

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

/** Radius and yaw rate of a turn held at constant speed, measured once the car has settled. */
function steadyTurn(driven: DriveBody, kilometersPerHour: number, steerFraction: number): { radiusMeters: number; yawRate: number } {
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
  return { radiusMeters: distance / Math.abs(heading), yawRate: heading / (STEADY_TURN_SECONDS - STEADY_TURN_SETTLED_FROM_SECONDS) };
}

/** Seconds a held key takes to bring the wheels to 63 % of the range at that speed (grip cap included, as the car steers). */
function steerResponseSeconds(driven: DriveBody, kilometersPerHour: number): number {
  const target = kilometersPerHour / KILOMETERS_PER_HOUR;
  const dynamics = driven.dynamics;
  const range = steerRangeRadians(driven, target, dynamics ? { frictionCoefficient: dynamics.frictionCoefficient, wheelbaseMeters: driven.wheelbase } : undefined);
  const goal = 0.63 * range;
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
      const { frictionCoefficient } = dynamics;
      for (const kilometersPerHour of [60, 100]) {
        const speed = kilometersPerHour / KILOMETERS_PER_HOUR;
        const { radiusMeters } = steadyTurn(driven, kilometersPerHour, 1);
        assert.ok(radiusMeters >= speed ** 2 / (frictionCoefficient * GRAVITY), `${name} at ${kilometersPerHour} km/h: ${radiusMeters.toFixed(1)} m`);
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
  it('turns the wheels at the arcade rate: 63 % of the grip-capped range at the arcade slew rate', () => {
    const dynamics = dynamicsOf(body);
    const range = steerRangeRadians(body, 60 / KILOMETERS_PER_HOUR, { frictionCoefficient: dynamics.frictionCoefficient, wheelbaseMeters: body.wheelbase });
    const expectedSeconds = (0.63 * range) / 2.5; // 2.5 rad/s: the arcade steering slew rate, unchanged by the grip cap
    const seconds = steerResponseSeconds(body, 60);
    // Two steps of slack: at the small capped range the response is only a few 1/120 s steps long.
    assert.ok(seconds >= expectedSeconds * 0.8 && seconds <= expectedSeconds + 2 * PHYSICS_STEP, `${seconds} vs ${expectedSeconds}`);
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

  it('keeps the arcade path when the car has no dynamics: the brake pedal still reverses', () => {
    const arcade: DriveBody = { ...body, dynamics: null };
    const backing = advance(advance(atRest(), { throttle: true }, 2, arcade), { brake: true }, 6, arcade);
    assert.ok(forwardSpeed(backing) < -3 && forwardSpeed(backing) >= -6);
    assert.deepEqual({ ...backing, ...AT_REST_DRIVE_TELEMETRY }, backing, 'telemetry stays at rest');
  });
});

describe('surfaces', () => {
  it('grass cuts the launch grip and adds rolling drag', () => {
    const grass = surfaceAt(1000, 1000);
    assert.equal(grass.kind, 'grass');
    const onGrass = (): SurfaceOf => () => grass;
    const onAsphaltSpeed = forwardSpeed(advance(atRest(), { throttle: true }, 3));
    const onGrassSpeed = forwardSpeed(advance(atRest(), { throttle: true }, 3, body, onGrass()));
    assert.ok(onGrassSpeed < onAsphaltSpeed * 0.7, `${onGrassSpeed.toFixed(1)} vs ${onAsphaltSpeed.toFixed(1)} m/s`);
  });

  it('the steering range shrinks with the surface grip at speed', () => {
    const dynamics = dynamicsOf(body);
    const speed = 60 / KILOMETERS_PER_HOUR;
    const asphaltRange = steerRangeRadians(body, speed, { frictionCoefficient: dynamics.frictionCoefficient, wheelbaseMeters: body.wheelbase });
    const grass = surfaceAt(1000, 1000);
    const grassRange = steerRangeRadians(body, speed, { frictionCoefficient: dynamics.frictionCoefficient * grass.frictionFactor, wheelbaseMeters: body.wheelbase });
    assert.ok(grassRange < asphaltRange, `${grassRange} vs ${asphaltRange}`);
    // The demand at the capped range stays within the front grip share.
    const demanded = (speed * speed * Math.tan(asphaltRange)) / body.wheelbase;
    assert.ok(demanded <= 0.9 * dynamics.frictionCoefficient * GRAVITY * 1.05, `${demanded} m/s²`);
  });
});
