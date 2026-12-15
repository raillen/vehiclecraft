// Body roll and pitch on the springs while driving (ADR-29): the lean the viewport draws, pure and headless.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import type { AssetMetadata } from '../src/model/assets/contract';
import { bodyAttitudeSpecOf, LEVEL_BODY_ATTITUDE, stepBodyAttitude, wheelTravelSharesOf, type BodyAttitude, type BodyAttitudeSpec } from '../src/model/play/body-attitude';
import { driveBodyOf, PHYSICS_STEP } from '../src/model/play/drive-physics';
import { generateValid, PRESETS, presetRecipe, recipeWith } from './helpers';

const GRAVITY = 9.81;
const DEGREES_PER_RADIAN = 180 / Math.PI;
const STEPS_PER_SECOND = Math.round(1 / PHYSICS_STEP);

function specOf(metadata: AssetMetadata): BodyAttitudeSpec {
  const body = driveBodyOf(metadata);
  assert.ok(metadata.physics && body.dynamics, 'the car has physics');
  const spec = bodyAttitudeSpecOf(metadata.physics, body.dynamics);
  assert.ok(spec, 'the car leans');
  return spec;
}

const DEFAULT_SPEC = specOf(generateValid(recipeWith({})).metadata);

function hold(spec: BodyAttitudeSpec, lateralG: number, longitudinalG: number, seconds: number, from: BodyAttitude = LEVEL_BODY_ATTITUDE): BodyAttitude {
  let attitude = from;
  for (let step = 0; step < seconds * STEPS_PER_SECOND; step += 1) {
    attitude = stepBodyAttitude(attitude, spec, lateralG * GRAVITY, longitudinalG * GRAVITY, PHYSICS_STEP);
  }
  return attitude;
}

/** Drop of the lowest wheel corner as a share of its visible travel, measured with the true sines the screen shows. */
function deepestDropShare(attitude: BodyAttitude, spec: BodyAttitudeSpec): number {
  const roll = Math.abs(Math.sin(attitude.rollRadians));
  const pitch = Math.sin(attitude.pitchRadians);
  return Math.max(
    (spec.frontHalfTrackMeters * roll + spec.centerOfMassToFrontAxleMeters * pitch) / spec.frontVisualJounceMeters,
    (spec.rearHalfTrackMeters * roll - spec.centerOfMassToRearAxleMeters * pitch) / spec.rearVisualJounceMeters,
  );
}

describe('body attitude (ADR-29)', () => {
  it('rolls out of the turn: turning left raises the left side, turning right the right side', () => {
    assert.ok(hold(DEFAULT_SPEC, 0.3, 0, 2).rollRadians > 0);
    assert.ok(hold(DEFAULT_SPEC, -0.3, 0, 2).rollRadians < 0);
  });

  it('settles on the static lean the springs give under the bump stop', () => {
    const attitude = hold(DEFAULT_SPEC, 0.3, 0, 3);
    const expected = DEFAULT_SPEC.rollRadiansPerLateralAcceleration * 0.3 * GRAVITY;
    assert.ok(Math.abs(attitude.rollRadians - expected) < 1e-4, `${attitude.rollRadians} vs ${expected}`);
  });

  it('dives the nose under braking and squats under throttle', () => {
    assert.ok(hold(DEFAULT_SPEC, 0, -0.8, 2).pitchRadians > 0);
    assert.ok(hold(DEFAULT_SPEC, 0, 0.4, 2).pitchRadians < 0);
  });

  it('springs back past level once and then rests, at the car ride frequency', () => {
    const leaning = hold(DEFAULT_SPEC, 0.3, 0, 3);
    let attitude = leaning;
    let overshoot = 0;
    for (let step = 0; step < 3 * STEPS_PER_SECOND; step += 1) {
      attitude = stepBodyAttitude(attitude, DEFAULT_SPEC, 0, 0, PHYSICS_STEP);
      overshoot = Math.min(overshoot, attitude.rollRadians);
    }
    assert.ok(overshoot < 0, 'a damped spring passes level once');
    assert.ok(Math.abs(overshoot) < leaning.rollRadians / 2, 'but not by half the lean');
    assert.ok(Math.abs(attitude.rollRadians) < 1e-4);
  });

  it('never lowers a corner past the wheel visible travel, even braking hard in a hard turn', () => {
    for (const [lateralG, longitudinalG] of [[1.5, 0], [0, -1.5], [0, 1], [1.2, -1.2], [-1.2, 0.8]] as const) {
      const attitude = hold(DEFAULT_SPEC, lateralG, longitudinalG, 2);
      assert.ok(deepestDropShare(attitude, DEFAULT_SPEC) <= 1 + 1e-9, `${lateralG} g lateral, ${longitudinalG} g forward`);
    }
  });

  it('reads the travel used per wheel for the HUD: the outer side in a turn, the nose braking, the stop at 1', () => {
    assert.deepEqual(wheelTravelSharesOf(LEVEL_BODY_ATTITUDE, DEFAULT_SPEC), [0, 0, 0, 0]);
    const [leftTurnFrontLeft, leftTurnFrontRight, leftTurnRearLeft, leftTurnRearRight] = wheelTravelSharesOf(hold(DEFAULT_SPEC, 0.8, 0, 2), DEFAULT_SPEC);
    assert.ok(leftTurnFrontRight > 0.1 && leftTurnRearRight > 0.1, 'turning left loads the right side');
    assert.equal(leftTurnFrontLeft, 0);
    assert.equal(leftTurnRearLeft, 0);
    const [brakeFrontLeft, brakeFrontRight, brakeRearLeft] = wheelTravelSharesOf(hold(DEFAULT_SPEC, 0, -1, 2), DEFAULT_SPEC);
    assert.ok(brakeFrontLeft > 0.1 && Math.abs(brakeFrontLeft - brakeFrontRight) < 1e-9, 'braking dives both front wheels alike');
    assert.equal(brakeRearLeft, 0);
    const onStop = wheelTravelSharesOf(hold(DEFAULT_SPEC, 1.5, -1.5, 2), DEFAULT_SPEC);
    assert.ok(Math.abs(Math.max(...onStop) - 1) < 0.02, `deepest ${Math.max(...onStop).toFixed(3)}`);
  });

  it('a softer suspension leans more for the same turn', () => {
    const soft = specOf(generateValid(recipeWith({ 'suspension.rideFrequencyHertz': 1.1 })).metadata);
    const firm = specOf(generateValid(recipeWith({ 'suspension.rideFrequencyHertz': 1.9 })).metadata);
    assert.ok(soft.rollRadiansPerLateralAcceleration > firm.rollRadiansPerLateralAcceleration * 2);
  });

  it('every car preset leans 1.5–6° per g in roll and 0.5–4° per g in pitch', () => {
    for (const preset of PRESETS) {
      const spec = specOf(generateValid(presetRecipe(preset)).metadata);
      const rollPerG = spec.rollRadiansPerLateralAcceleration * GRAVITY * DEGREES_PER_RADIAN;
      const pitchPerG = -spec.pitchRadiansPerLongitudinalAcceleration * GRAVITY * DEGREES_PER_RADIAN;
      assert.ok(rollPerG > 1.5 && rollPerG < 6, `${preset.id} roll ${rollPerG.toFixed(2)}°/g`);
      assert.ok(pitchPerG > 0.5 && pitchPerG < 4, `${preset.id} pitch ${pitchPerG.toFixed(2)}°/g`);
    }
  });

  it('refuses a summary with no visible wheel travel, so the car is drawn level', () => {
    const metadata = generateValid(recipeWith({})).metadata;
    const body = driveBodyOf(metadata);
    assert.ok(metadata.physics && body.dynamics);
    const front = { ...metadata.physics.suspension.front, visualJounceMillimeters: 0 };
    const physics = { ...metadata.physics, suspension: { ...metadata.physics.suspension, front } };
    assert.equal(bodyAttitudeSpecOf(physics, body.dynamics), null);
  });

  it('the physics summary carries the visible travel, never more than the physical jounce', () => {
    for (const preset of PRESETS) {
      const physics = generateValid(presetRecipe(preset)).metadata.physics;
      assert.ok(physics, preset.id);
      for (const axle of [physics.suspension.front, physics.suspension.rear]) {
        assert.ok(axle.visualJounceMillimeters > 0 && axle.visualJounceMillimeters <= axle.jounceTravelMillimeters, preset.id);
      }
    }
  });
});
