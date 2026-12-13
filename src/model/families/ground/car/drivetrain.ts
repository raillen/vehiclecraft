// Engine, gearbox, tires and the inputs of the headless dynamometer for `ground.car`
// (docs/vehicles/modules/powertrain.md "v6", wheel-set.md, docs/PHYSICS_PLAN.md Fase 3).
// Pure derivations live in src/model/physics/{engine,tire,dyno}.ts; here the recipe is read and handed to them.
// Not part of `metadata.physics` and not a command yet: the 3D dyno room and `physics.dyno` come in Fase 5.
import type { ParameterRecord } from '../../../assets/contract';
import { readDrivenAxles, readGearingProfile, readOutputClass, readPowertrainType, type DrivenAxles } from '../../../modules/powertrain';
import { readTreadPattern } from '../../../modules/wheel-set';
import type { DynoPullInput, StraightLineRunInput } from '../../../physics/dyno';
import type { DragEstimate } from '../../../physics/aero';
import { deriveEngine, deriveGearing, type DerivedEngine, type DerivedGearing } from '../../../physics/engine';
import { deriveTire, type DerivedTire } from '../../../physics/tire';
import { deriveCarDragEstimate } from './aero';
import { computeCarLayout, type CarLayout } from './layout';
import { deriveCarMassProperties } from './physics';

/**
 * Drag area (Cd · A) used only by cars the Cd estimator refuses (single-seater, open cockpit, pioneer replica): the middle of the
 * provisional 0.62–0.72 m² band of Fase 3 (`design-range`). Every other car uses its own estimate (`deriveCarDragEstimate`).
 * shortcut: valor fixo para os carros fora do escopo do estimador, trocar quando houver Cd medido de um monoposto ou de um pioneiro.
 */
export const CAR_FALLBACK_DRAG_AREA_SQUARE_METERS = 0.67;

export interface CarDrivetrainProperties {
  readonly engine: DerivedEngine;
  readonly gearing: DerivedGearing;
  readonly frontTire: DerivedTire;
  readonly rearTire: DerivedTire;
  readonly drivenAxles: DrivenAxles;
  /** Null when the car is out of the estimator's scope; the run then uses `CAR_FALLBACK_DRAG_AREA_SQUARE_METERS`. */
  readonly dragEstimate: DragEstimate | null;
  /** Ready for `runDynoPull`: the driven axle's tire sets the wheel speed. */
  readonly dynoPullInput: DynoPullInput;
  /** Ready for `simulateStraightLineRun`. */
  readonly straightLineRunInput: StraightLineRunInput;
}

/** Null when the powertrain layout is not available (the weight distribution is then unknown), as `deriveCarSuspension` does. */
export function deriveCarDrivetrain(parameters: ParameterRecord, layout: CarLayout = computeCarLayout(parameters)): CarDrivetrainProperties | null {
  const mass = deriveCarMassProperties(parameters, layout);
  if (!mass.frontWeight || !mass.centerOfMass) return null;
  const powertrainType = readPowertrainType(parameters);
  const drivenAxles = readDrivenAxles(parameters);
  const treadPattern = readTreadPattern(parameters);
  const engine = deriveEngine({ powertrainType, outputClass: readOutputClass(parameters) });
  const gearing = deriveGearing({ powertrainType, gearingProfile: readGearingProfile(parameters) });
  const frontTire = deriveTire({ treadPattern, tireRadiusMeters: layout.wheel.tireRadius });
  const rearTire = deriveTire({ treadPattern, tireRadiusMeters: layout.rearWheel.tireRadius });
  const drivenTire = drivenAxles === 'rear' ? rearTire : frontTire;
  const dragEstimate = deriveCarDragEstimate(parameters);
  const dynoPullInput: DynoPullInput = {
    engine,
    gearing,
    tireRadiusMeters: drivenTire.radiusMeters,
    drivetrainEfficiency: gearing.efficiency,
  };
  return {
    engine,
    gearing,
    frontTire,
    rearTire,
    drivenAxles,
    dragEstimate,
    dynoPullInput,
    straightLineRunInput: {
      ...dynoPullInput,
      massKilograms: mass.massKilograms,
      centerOfMassHeightMeters: mass.centerOfMass.y,
      wheelbaseMeters: layout.zFrontAxle - layout.zRearAxle,
      frontWeightFraction: mass.frontWeight.fraction,
      drivenAxles,
      frictionCoefficient: drivenTire.frictionCoefficient,
      rollingResistanceCoefficient: drivenTire.rollingResistanceCoefficient,
      dragAreaSquareMeters: dragEstimate?.dragAreaSquareMeters ?? CAR_FALLBACK_DRAG_AREA_SQUARE_METERS,
    },
  };
}
