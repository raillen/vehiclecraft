// Headless dynamometer and straight-line run (docs/PHYSICS_PLAN.md, Fase 3; `physics.dyno` and the dyno room of Fase 5 only play back what is computed here).
// Pure and deterministic: no clock, no random source, no DOM. Every number comes in through a named input object.
// Knows no family: the family hands in the mass, the drive layout, the tire and the engine (`deriveCarDrivetrain`).
import type { DrivenAxles } from '../modules/powertrain';
import {
  powerKilowattsAt,
  revolutionsPerMinuteToRadiansPerSecond,
  torqueAtRevolutions,
  type DerivedEngine,
  type DerivedGearing,
} from './engine';
import { rotationalMassFactor } from './rotating-mass';
import { GRAVITY_METERS_PER_SECOND_SQUARED } from './suspension';

/** The fixed step of the studio (and of the dyno run): 1/120 s. */
export const DYNO_STEP_SECONDS = 1 / 120;
export const AIR_DENSITY_KILOGRAMS_PER_CUBIC_METER = 1.225;
export const RUN_TIME_LIMIT_SECONDS = 60;
/** Time between two samples of a straight-line run: 6 steps of the studio. */
export const DEFAULT_SAMPLE_INTERVAL_SECONDS = 0.05;

const KILOMETERS_PER_HOUR_PER_METER_PER_SECOND = 3.6;
export const ZERO_TO_HUNDRED_TARGET_KILOMETERS_PER_HOUR = 100;
export const QUARTER_MILE_METERS = 402.336;
const TOP_SPEED_SWEEP_STEP_KILOMETERS_PER_HOUR = 0.1;
const DYNO_CURVE_STEP_REVOLUTIONS_PER_MINUTE = 100;
const ELECTRIC_DYNO_START_REVOLUTIONS_PER_MINUTE = 500;
const SECONDS_PER_MINUTE = 60;
const FULL_CIRCLE_RADIANS = 2 * Math.PI;

const toMetersPerSecond = (kilometersPerHour: number): number => kilometersPerHour / KILOMETERS_PER_HOUR_PER_METER_PER_SECOND;
const toKilometersPerHour = (metersPerSecond: number): number => metersPerSecond * KILOMETERS_PER_HOUR_PER_METER_PER_SECOND;

/** What the straight-line helpers read of a drivetrain: a `DerivedEngine`/`DerivedGearing` or the same fields of a `VehiclePhysicsSummary`. */
export interface DrivetrainView {
  readonly engine: Pick<DerivedEngine, 'powertrainType' | 'torqueCurve' | 'constantPowerWatts' | 'idleRevolutionsPerMinute' | 'redlineRevolutionsPerMinute'>;
  readonly gearing: Pick<DerivedGearing, 'gearRatios' | 'finalDriveRatio'>;
  readonly tireRadiusMeters: number;
  readonly drivetrainEfficiency: number;
}

function validateDrivetrain(input: DrivetrainView): void {
  if (!Number.isFinite(input.tireRadiusMeters) || input.tireRadiusMeters <= 0) throw new RangeError('Tire radius must be positive.');
  if (!Number.isFinite(input.drivetrainEfficiency) || input.drivetrainEfficiency <= 0 || input.drivetrainEfficiency > 1) {
    throw new RangeError('Drivetrain efficiency must be in (0, 1].');
  }
  if (input.gearing.gearRatios.length === 0 || input.gearing.gearRatios.some((ratio) => !(ratio > 0)) || !(input.gearing.finalDriveRatio > 0)) {
    throw new RangeError('Gear ratios and final drive ratio must be positive.');
  }
}

/** Gear ratio times final drive (`NaN` for a gear the box does not have). */
export const overallGearRatio = (gearing: DrivetrainView['gearing'], gearIndex: number): number => (gearing.gearRatios[gearIndex] ?? Number.NaN) * gearing.finalDriveRatio;

export const engineRevolutionsPerMinute = (drive: DrivetrainView, gearIndex: number, speedMetersPerSecond: number): number =>
  (((speedMetersPerSecond / drive.tireRadiusMeters) * overallGearRatio(drive.gearing, gearIndex)) * SECONDS_PER_MINUTE) / FULL_CIRCLE_RADIANS;

/** Engine torque at `revolutionsPerMinute`, multiplied by the overall ratio and the drivetrain efficiency. */
export const wheelTorqueNewtonMetersAt = (drive: DrivetrainView, gearIndex: number, revolutionsPerMinute: number): number =>
  torqueAtRevolutions(drive.engine, revolutionsPerMinute) * overallGearRatio(drive.gearing, gearIndex) * drive.drivetrainEfficiency;

/** Gear whose box ratio is the closest to 1.0 (the dyno gear); the single ratio of an electric. Ties keep the lower gear. */
function dynoGearIndex(gearing: DrivetrainView['gearing']): number {
  let bestIndex = 0;
  gearing.gearRatios.forEach((ratio, index) => {
    const best = gearing.gearRatios[bestIndex] ?? Number.POSITIVE_INFINITY;
    if (Math.abs(ratio - 1) < Math.abs(best - 1)) bestIndex = index;
  });
  return bestIndex;
}

export interface DynoPullInput extends DrivetrainView {}

export interface DynoEnginePoint {
  readonly revolutionsPerMinute: number;
  readonly torqueNewtonMeters: number;
  readonly powerKilowatts: number;
}

export interface DynoWheelPoint {
  readonly revolutionsPerMinute: number;
  readonly speedKilometersPerHour: number;
  readonly wheelTorqueNewtonMeters: number;
  /** Engine power times the drivetrain efficiency. */
  readonly wheelPowerKilowatts: number;
}

export interface DynoPeak {
  readonly value: number;
  readonly revolutionsPerMinute: number;
}

export interface DynoPullResult {
  /** 1-based number of the gear the wheel curve was taken in. */
  readonly dynoGear: number;
  readonly dynoGearRatio: number;
  readonly engineCurve: readonly DynoEnginePoint[];
  readonly wheelCurve: readonly DynoWheelPoint[];
  readonly peakEngineTorque: DynoPeak;
  readonly peakEnginePower: DynoPeak;
  readonly peakWheelTorque: DynoPeak;
  readonly peakWheelPower: DynoPeak;
}

function dynoRevolutionsPerMinute(engine: DrivetrainView['engine']): readonly number[] {
  const start = engine.idleRevolutionsPerMinute > 0 ? engine.idleRevolutionsPerMinute : ELECTRIC_DYNO_START_REVOLUTIONS_PER_MINUTE;
  const steps: number[] = [];
  for (let rpm = start; rpm < engine.redlineRevolutionsPerMinute; rpm += DYNO_CURVE_STEP_REVOLUTIONS_PER_MINUTE) steps.push(rpm);
  steps.push(engine.redlineRevolutionsPerMinute);
  return steps;
}

function peakOf<Point extends { readonly revolutionsPerMinute: number }>(points: readonly Point[], valueOf: (point: Point) => number): DynoPeak {
  let best: DynoPeak = { value: Number.NEGATIVE_INFINITY, revolutionsPerMinute: 0 };
  for (const point of points) {
    const value = valueOf(point);
    if (value > best.value) best = { value, revolutionsPerMinute: point.revolutionsPerMinute };
  }
  return best;
}

/** Engine curve every 100 rpm from idle (500 rpm on an electric) to the redline, and the same pull at the wheel in the dyno gear. */
export function runDynoPull(input: DynoPullInput): DynoPullResult {
  validateDrivetrain(input);
  const gearIndex = dynoGearIndex(input.gearing);
  const ratio = overallGearRatio(input.gearing, gearIndex);
  const revolutionsPerMinuteSteps = dynoRevolutionsPerMinute(input.engine);
  const engineCurve: DynoEnginePoint[] = revolutionsPerMinuteSteps.map((revolutionsPerMinute) => ({
    revolutionsPerMinute,
    torqueNewtonMeters: torqueAtRevolutions(input.engine, revolutionsPerMinute),
    powerKilowatts: powerKilowattsAt(input.engine, revolutionsPerMinute),
  }));
  const wheelCurve: DynoWheelPoint[] = engineCurve.map((point) => ({
    revolutionsPerMinute: point.revolutionsPerMinute,
    speedKilometersPerHour: toKilometersPerHour((revolutionsPerMinuteToRadiansPerSecond(point.revolutionsPerMinute) / ratio) * input.tireRadiusMeters),
    wheelTorqueNewtonMeters: wheelTorqueNewtonMetersAt(input, gearIndex, point.revolutionsPerMinute),
    wheelPowerKilowatts: point.powerKilowatts * input.drivetrainEfficiency,
  }));
  return {
    dynoGear: gearIndex + 1,
    dynoGearRatio: input.gearing.gearRatios[gearIndex] ?? Number.NaN,
    engineCurve,
    wheelCurve,
    peakEngineTorque: peakOf(engineCurve, (point) => point.torqueNewtonMeters),
    peakEnginePower: peakOf(engineCurve, (point) => point.powerKilowatts),
    peakWheelTorque: peakOf(wheelCurve, (point) => point.wheelTorqueNewtonMeters),
    peakWheelPower: peakOf(wheelCurve, (point) => point.wheelPowerKilowatts),
  };
}

export interface StraightLineRunInput extends DrivetrainView {
  readonly massKilograms: number;
  readonly centerOfMassHeightMeters: number;
  readonly wheelbaseMeters: number;
  readonly frontWeightFraction: number;
  readonly drivenAxles: DrivenAxles;
  readonly frictionCoefficient: number;
  readonly rollingResistanceCoefficient: number;
  readonly dragAreaSquareMeters: number;
}

/** Each field is `null` when the run does not reach it within 60 s (or, for the top speed, when no gear can pull). */
export interface StraightLineRunResult {
  readonly zeroToHundredSeconds: number | null;
  readonly quarterMileSeconds: number | null;
  readonly quarterMileSpeedKilometersPerHour: number | null;
  readonly topSpeedKilometersPerHour: number | null;
}

function validateRun(input: StraightLineRunInput): void {
  validateDrivetrain(input);
  const positive: readonly [string, number][] = [
    ['Mass', input.massKilograms],
    ['Wheelbase', input.wheelbaseMeters],
    ['Friction coefficient', input.frictionCoefficient],
    ['Drag area', input.dragAreaSquareMeters],
  ];
  for (const [name, value] of positive) if (!Number.isFinite(value) || value <= 0) throw new RangeError(`${name} must be positive.`);
  if (!Number.isFinite(input.centerOfMassHeightMeters) || input.centerOfMassHeightMeters < 0) throw new RangeError('Center of mass height must be non-negative.');
  if (!Number.isFinite(input.rollingResistanceCoefficient) || input.rollingResistanceCoefficient < 0) throw new RangeError('Rolling resistance must be non-negative.');
  if (!(input.frontWeightFraction >= 0 && input.frontWeightFraction <= 1)) throw new RangeError('Front weight fraction must be in [0, 1].');
}

const resistanceNewtons = (input: StraightLineRunInput, speedMetersPerSecond: number): number =>
  input.rollingResistanceCoefficient * input.massKilograms * GRAVITY_METERS_PER_SECOND_SQUARED +
  0.5 * AIR_DENSITY_KILOGRAMS_PER_CUBIC_METER * input.dragAreaSquareMeters * speedMetersPerSecond * speedMetersPerSecond;

/**
 * Load on the driven axle(s): the static split, with the longitudinal transfer `ΔN = m·a·h/L` moving weight to the rear.
 * `previousAccelerationMetersPerSecondSquared` is the acceleration of the last step, so the force does not depend on itself
 * (that would be an algebraic loop inside one explicit Euler step).
 */
function drivenAxleLoadNewtons(input: StraightLineRunInput, previousAccelerationMetersPerSecondSquared: number): number {
  const weightNewtons = input.massKilograms * GRAVITY_METERS_PER_SECOND_SQUARED;
  const transferNewtons = (input.massKilograms * previousAccelerationMetersPerSecondSquared * input.centerOfMassHeightMeters) / input.wheelbaseMeters;
  const frontLoadNewtons = Math.max(0, weightNewtons * input.frontWeightFraction - transferNewtons);
  const rearLoadNewtons = Math.max(0, weightNewtons * (1 - input.frontWeightFraction) + transferNewtons);
  if (input.drivenAxles === 'front') return frontLoadNewtons;
  if (input.drivenAxles === 'rear') return rearLoadNewtons;
  return frontLoadNewtons + rearLoadNewtons;
}

/**
 * Engine speed seen by the torque curve. shortcut: na 1ª marcha de combustão a embreagem patina e o motor nunca fica
 * abaixo do giro do torque de pico; sem modelo de embreagem, trocar quando houver fonte.
 */
export function curveRevolutionsPerMinute(input: DrivetrainView, gearIndex: number, speedMetersPerSecond: number): number {
  const revolutionsPerMinute = engineRevolutionsPerMinute(input, gearIndex, speedMetersPerSecond);
  const isLaunchGear = gearIndex === 0 && input.engine.powertrainType !== 'electric';
  if (!isLaunchGear) return revolutionsPerMinute;
  const launchRevolutionsPerMinute = input.engine.torqueCurve[1]?.revolutionsPerMinute ?? input.engine.idleRevolutionsPerMinute;
  return Math.max(revolutionsPerMinute, launchRevolutionsPerMinute);
}

/** Shift up at the redline, with no shift time. */
export function nextGearIndex(input: DrivetrainView, gearIndex: number, speedMetersPerSecond: number): number {
  const isLastGear = gearIndex >= input.gearing.gearRatios.length - 1;
  if (isLastGear) return gearIndex;
  return engineRevolutionsPerMinute(input, gearIndex, speedMetersPerSecond) >= input.engine.redlineRevolutionsPerMinute ? gearIndex + 1 : gearIndex;
}

interface RunMarks {
  zeroToHundredSeconds: number | null;
  quarterMileSeconds: number | null;
  quarterMileSpeedKilometersPerHour: number | null;
}

/** One point of the run: the state at the start of a step, with the gear and engine speed that step uses. */
export interface StraightLineSample {
  readonly timeSeconds: number;
  readonly speedKilometersPerHour: number;
  readonly distanceMeters: number;
  readonly revolutionsPerMinute: number;
  /** 0-based, as the `gearIndex` of the drive state; the UI adds 1 to show it. */
  readonly gearIndex: number;
}

interface SimulatedRun {
  readonly marks: RunMarks;
  /** Empty when the run was not asked to sample. */
  readonly samples: readonly StraightLineSample[];
}

/**
 * Explicit Euler at the studio step: position advances with the old speed, speed with the acceleration of this step.
 * `samplesEverySteps` only adds a read-only copy of the state: it never changes an operation that feeds the marks.
 */
function simulateRun(input: StraightLineRunInput, samplesEverySteps: number | null): SimulatedRun {
  const marks: RunMarks = { zeroToHundredSeconds: null, quarterMileSeconds: null, quarterMileSpeedKilometersPerHour: null };
  const samples: StraightLineSample[] = [];
  const targetSpeedMetersPerSecond = toMetersPerSecond(ZERO_TO_HUNDRED_TARGET_KILOMETERS_PER_HOUR);
  const stepLimit = Math.round(RUN_TIME_LIMIT_SECONDS / DYNO_STEP_SECONDS);
  let speed = 0;
  let distance = 0;
  let gearIndex = 0;
  let previousAcceleration = 0;
  let step = 0;
  const sampleNow = (): void => {
    samples.push({
      timeSeconds: step * DYNO_STEP_SECONDS,
      speedKilometersPerHour: toKilometersPerHour(speed),
      distanceMeters: distance,
      revolutionsPerMinute: curveRevolutionsPerMinute(input, gearIndex, speed),
      gearIndex,
    });
  };
  for (; step < stepLimit && (marks.zeroToHundredSeconds === null || marks.quarterMileSeconds === null); step += 1) {
    const time = step * DYNO_STEP_SECONDS;
    gearIndex = nextGearIndex(input, gearIndex, speed);
    if (samplesEverySteps !== null && step % samplesEverySteps === 0) sampleNow();
    const engineForce = wheelTorqueNewtonMetersAt(input, gearIndex, curveRevolutionsPerMinute(input, gearIndex, speed)) / input.tireRadiusMeters;
    const tractionLimit = input.frictionCoefficient * drivenAxleLoadNewtons(input, previousAcceleration);
    // The engine pays for the spinning parts before the tire (Gillespie); a tire at its limit accelerates the car by its mass alone.
    const roadForce = Math.min(engineForce / rotationalMassFactor(overallGearRatio(input.gearing, gearIndex)), tractionLimit);
    const acceleration = (roadForce - resistanceNewtons(input, speed)) / input.massKilograms;
    const nextSpeed = Math.max(0, speed + acceleration * DYNO_STEP_SECONDS);
    const nextDistance = distance + speed * DYNO_STEP_SECONDS;
    if (marks.zeroToHundredSeconds === null && nextSpeed >= targetSpeedMetersPerSecond) {
      marks.zeroToHundredSeconds = time + (DYNO_STEP_SECONDS * (targetSpeedMetersPerSecond - speed)) / (nextSpeed - speed);
    }
    if (marks.quarterMileSeconds === null && nextDistance >= QUARTER_MILE_METERS) {
      const fraction = (QUARTER_MILE_METERS - distance) / (nextDistance - distance);
      marks.quarterMileSeconds = time + DYNO_STEP_SECONDS * fraction;
      marks.quarterMileSpeedKilometersPerHour = toKilometersPerHour(speed + fraction * (nextSpeed - speed));
    }
    speed = nextSpeed;
    distance = nextDistance;
    previousAcceleration = acceleration;
  }
  if (samplesEverySteps !== null) sampleNow();
  return { marks, samples };
}

/** Highest speed (0.1 km/h sweep) at which some gear, between idle and the redline, still pulls at least as hard as the resistance. */
function findTopSpeedKilometersPerHour(input: StraightLineRunInput): number | null {
  const lastGearIndex = input.gearing.gearRatios.length - 1;
  const redlineSpeedMetersPerSecond =
    (revolutionsPerMinuteToRadiansPerSecond(input.engine.redlineRevolutionsPerMinute) / overallGearRatio(input.gearing, lastGearIndex)) * input.tireRadiusMeters;
  const stepCount = Math.ceil(toKilometersPerHour(redlineSpeedMetersPerSecond) / TOP_SPEED_SWEEP_STEP_KILOMETERS_PER_HOUR);
  let top: number | null = null;
  for (let index = 1; index <= stepCount; index += 1) {
    const kilometersPerHour = index * TOP_SPEED_SWEEP_STEP_KILOMETERS_PER_HOUR;
    const speed = toMetersPerSecond(kilometersPerHour);
    const resistance = resistanceNewtons(input, speed);
    const canPull = input.gearing.gearRatios.some((_, gearIndex) => {
      const revolutionsPerMinute = engineRevolutionsPerMinute(input, gearIndex, speed);
      const isInRange = revolutionsPerMinute >= input.engine.idleRevolutionsPerMinute && revolutionsPerMinute <= input.engine.redlineRevolutionsPerMinute;
      return isInRange && wheelTorqueNewtonMetersAt(input, gearIndex, revolutionsPerMinute) / input.tireRadiusMeters >= resistance;
    });
    if (canPull) top = kilometersPerHour;
  }
  return top;
}

/** 0–100 km/h, the quarter mile (402.336 m) and the top speed of a straight run from a standstill. */
export function simulateStraightLineRun(input: StraightLineRunInput): StraightLineRunResult {
  validateRun(input);
  const { marks } = simulateRun(input, null);
  return { ...marks, topSpeedKilometersPerHour: findTopSpeedKilometersPerHour(input) };
}

/**
 * The same run with its state every `sampleIntervalSeconds` (rounded to whole steps), plus one last sample where the run ended.
 * The marks are exactly those of `simulateStraightLineRun`.
 */
export function simulateStraightLineRunWithSamples(
  input: StraightLineRunInput,
  sampleIntervalSeconds: number = DEFAULT_SAMPLE_INTERVAL_SECONDS,
): StraightLineRunResult & { readonly samples: readonly StraightLineSample[] } {
  validateRun(input);
  if (!Number.isFinite(sampleIntervalSeconds) || sampleIntervalSeconds <= 0) throw new RangeError('Sample interval must be positive.');
  const samplesEverySteps = Math.max(1, Math.round(sampleIntervalSeconds / DYNO_STEP_SECONDS));
  const { marks, samples } = simulateRun(input, samplesEverySteps);
  return { ...marks, topSpeedKilometersPerHour: findTopSpeedKilometersPerHour(input), samples };
}

export type StraightLineMark = 'zero-to-hundred' | 'quarter-mile';

/**
 * The samples up to a mark, ended by one exact sample at the mark: the time and the speed (or the distance) of the mark itself,
 * the other of the two interpolated, the engine speed and gear of the sample before. A mark the run did not reach keeps every sample.
 */
export function clipSamplesToMark(
  run: StraightLineRunResult & { readonly samples: readonly StraightLineSample[] },
  mark: StraightLineMark,
): readonly StraightLineSample[] {
  const isQuarterMile = mark === 'quarter-mile';
  const markSeconds = isQuarterMile ? run.quarterMileSeconds : run.zeroToHundredSeconds;
  const markSpeed = isQuarterMile ? run.quarterMileSpeedKilometersPerHour : ZERO_TO_HUNDRED_TARGET_KILOMETERS_PER_HOUR;
  if (markSeconds === null || markSpeed === null) return run.samples;
  const nextIndex = run.samples.findIndex((sample) => sample.timeSeconds >= markSeconds);
  const previous = run.samples[nextIndex - 1];
  const next = run.samples[nextIndex];
  if (!previous || !next) return run.samples;
  const deltaTimeSeconds = next.timeSeconds - previous.timeSeconds;
  const fraction = deltaTimeSeconds > 0 ? (markSeconds - previous.timeSeconds) / deltaTimeSeconds : 1;
  const atMark: StraightLineSample = {
    timeSeconds: markSeconds,
    speedKilometersPerHour: markSpeed,
    distanceMeters: isQuarterMile ? QUARTER_MILE_METERS : previous.distanceMeters + fraction * (next.distanceMeters - previous.distanceMeters),
    revolutionsPerMinute: previous.revolutionsPerMinute,
    gearIndex: previous.gearIndex,
  };
  return [...run.samples.slice(0, nextIndex), atMark];
}
