// `metadata.physics` of `ground.car` (docs/vehicles/families/ground.car.md "Resumo de física"; PHYSICS_PLAN Fase 4a).
// Gathers what mass, drivetrain and suspension already derive into one pure-data record for a physics consumer.
// Nothing here is computed again: this file only reads the three derivations and names the fields of the contract.
import type { ParameterRecord, PhysicsProvenanceLabel, VehiclePhysicsSummary, VehiclePhysicsSuspensionAxle } from '../../../assets/contract';
import { readDampingRatio, readRideFrequencyHertz } from '../../../modules/suspension';
import type { AxleSuspension } from '../../../physics/suspension';
import { deriveCarDrivetrain } from './drivetrain';
import { computeCarLayout, type CarLayout } from './layout';
import { deriveCarMassProperties, deriveCarSuspension } from './physics';

const METERS_PER_WHEEL_PAIR = 2;
const WATTS_PER_KILOWATT = 1000;

function describeSuspensionAxle(axle: AxleSuspension, parameters: ParameterRecord): VehiclePhysicsSuspensionAxle {
  return {
    rideFrequencyHertz: readRideFrequencyHertz(parameters),
    dampingRatio: readDampingRatio(parameters),
    springRateNewtonsPerMeter: axle.springRateNewtonsPerMeter,
    dampingNewtonSecondsPerMeter: axle.dampingNewtonSecondsPerMeter,
    totalTravelMillimeters: axle.totalTravelMillimeters,
    jounceTravelMillimeters: axle.jounceTravelMillimeters,
    reboundTravelMillimeters: axle.reboundTravelMillimeters,
    visualJounceMillimeters: axle.visualJounceMillimeters,
  };
}

const withPrefix = (prefix: string, labels: Readonly<Record<string, PhysicsProvenanceLabel>>, keys: readonly string[]): Record<string, PhysicsProvenanceLabel> =>
  Object.fromEntries(keys.flatMap((key) => (labels[key] ? [[`${prefix}.${key}`, labels[key]]] : [])));

const SUSPENSION_PROVENANCE_KEYS = [
  'springRateNewtonsPerMeter',
  'dampingNewtonSecondsPerMeter',
  'totalTravelMillimeters',
  'jounceTravelMillimeters',
  'reboundTravelMillimeters',
  'visualJounceMillimeters',
] as const;

/** Null when the powertrain layout is unavailable (the weight distribution is then unknown): the asset carries no `physics`. */
export function deriveCarPhysicsSummary(parameters: ParameterRecord, layout: CarLayout = computeCarLayout(parameters)): VehiclePhysicsSummary | null {
  const mass = deriveCarMassProperties(parameters, layout);
  const drivetrain = deriveCarDrivetrain(parameters, layout);
  const suspension = deriveCarSuspension(parameters, layout);
  if (!mass.frontWeight || !mass.centerOfMass || mass.yawInertiaKilogramSquareMeters === null || !drivetrain || !suspension.front || !suspension.rear) return null;
  const { engine, gearing, frontTire, rearTire, dragEstimate } = drivetrain;
  const aeroProvenance: Record<string, PhysicsProvenanceLabel> = dragEstimate
    ? {
        'aero.dragCoefficient': 'derived',
        'aero.uncertainty': 'derived',
        'aero.frontalAreaSquareMeters': 'derived',
        'aero.dragAreaSquareMeters': 'derived',
      }
    : {};
  return {
    version: 1,
    massKilograms: mass.massKilograms,
    centerOfMassMeters: [mass.centerOfMass.x, mass.centerOfMass.y, mass.centerOfMass.z],
    frontWeightFraction: mass.frontWeight.fraction,
    wheelbaseMeters: layout.zFrontAxle - layout.zRearAxle,
    frontTrackMeters: (layout.halfTrack + layout.wheelShift) * METERS_PER_WHEEL_PAIR,
    rearTrackMeters: (layout.rearHalfTrack + layout.wheelShift) * METERS_PER_WHEEL_PAIR,
    yawInertiaKilogramSquareMeters: mass.yawInertiaKilogramSquareMeters,
    drivenAxles: drivetrain.drivenAxles,
    tire: {
      frictionCoefficient: frontTire.frictionCoefficient,
      rollingResistanceCoefficient: frontTire.rollingResistanceCoefficient,
      frontRadiusMeters: frontTire.radiusMeters,
      rearRadiusMeters: rearTire.radiusMeters,
    },
    engine: {
      type: engine.powertrainType,
      torqueCurve: engine.torqueCurve.map((point) => ({ revolutionsPerMinute: point.revolutionsPerMinute, torqueNewtonMeters: point.torqueNewtonMeters })),
      constantPowerKilowatts: engine.constantPowerWatts === null ? null : engine.constantPowerWatts / WATTS_PER_KILOWATT,
      idleRevolutionsPerMinute: engine.idleRevolutionsPerMinute,
      redlineRevolutionsPerMinute: engine.redlineRevolutionsPerMinute,
      peakPowerKilowatts: engine.peakPowerKilowatts,
      peakTorqueNewtonMeters: engine.peakTorqueNewtonMeters,
    },
    gearing: { gearRatios: gearing.gearRatios, finalDriveRatio: gearing.finalDriveRatio, efficiency: gearing.efficiency },
    ...(dragEstimate
      ? {
          aero: {
            dragCoefficient: dragEstimate.dragCoefficient,
            uncertainty: dragEstimate.uncertainty,
            frontalAreaSquareMeters: dragEstimate.frontalAreaSquareMeters,
            dragAreaSquareMeters: dragEstimate.dragAreaSquareMeters,
          },
        }
      : {}),
    suspension: { front: describeSuspensionAxle(suspension.front, parameters), rear: describeSuspensionAxle(suspension.rear, parameters) },
    provenance: {
      massKilograms: 'derived',
      centerOfMassMeters: 'design-range',
      frontWeightFraction: mass.frontWeight.provenance,
      wheelbaseMeters: 'derived',
      frontTrackMeters: 'derived',
      rearTrackMeters: 'derived',
      yawInertiaKilogramSquareMeters: 'derived',
      drivenAxles: 'derived',
      'tire.frictionCoefficient': frontTire.provenance.frictionCoefficient ?? 'design-range',
      'tire.rollingResistanceCoefficient': frontTire.provenance.rollingResistanceCoefficient ?? 'design-range',
      'tire.frontRadiusMeters': 'derived',
      'tire.rearRadiusMeters': 'derived',
      'engine.type': 'derived',
      'engine.torqueCurve': 'derived',
      'engine.constantPowerKilowatts': 'derived',
      'engine.idleRevolutionsPerMinute': engine.provenance.idleRevolutionsPerMinute ?? 'design-range',
      'engine.redlineRevolutionsPerMinute': engine.provenance.redlineRevolutionsPerMinute ?? 'design-range',
      'engine.peakPowerKilowatts': engine.provenance.peakPowerKilowatts ?? 'design-range',
      'engine.peakTorqueNewtonMeters': engine.provenance.peakTorqueNewtonMeters ?? 'design-range',
      'gearing.gearRatios': gearing.provenance.gearRatios ?? 'design-range',
      'gearing.finalDriveRatio': gearing.provenance.finalDriveRatio ?? 'design-range',
      'gearing.efficiency': gearing.provenance.efficiency ?? 'design-range',
      ...aeroProvenance,
      ...withPrefix('suspension.front', suspension.front.provenance, SUSPENSION_PROVENANCE_KEYS),
      ...withPrefix('suspension.rear', suspension.rear.provenance, SUSPENSION_PROVENANCE_KEYS),
      'suspension.front.rideFrequencyHertz': 'design-range',
      'suspension.front.dampingRatio': 'design-range',
      'suspension.rear.rideFrequencyHertz': 'design-range',
      'suspension.rear.dampingRatio': 'design-range',
    },
  };
}
