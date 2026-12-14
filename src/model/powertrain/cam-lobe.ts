// Harmonic cam lobe: `lift(x) = lift · (0.5 + 0.5·cos(k·x))^gamma`, with `k` from the lobe generator of engine-sim's scripting
// layer (MIT, Ange Yaghi; THIRD_PARTY_NOTICES.md). The formula is kept as upstream has it: it lands on exactly 0.050 in at the
// stated duration for gamma = 1, and at 0.050·2^(1−gamma) in for other gammas, so the shapes match engine-sim's.

const MILLIMETERS_PER_INCH = 25.4;
const REFERENCE_LIFT_INCHES = 0.05;
const DEGREES_PER_RADIAN = 180 / Math.PI;
/** A cam turns once per two crank turns. */
const CRANK_DEGREES_PER_CAM_DEGREE = 2;
/** The lobe duration is quoted over its two flanks, and half of the cam duration reaches 0.050 in on each side. */
const DURATION_TO_FLANK_ANGLE_DIVISOR = 4;

export interface HarmonicCamLobeSpecification {
  /** The nominal duration in crank degrees, where the lift reaches its 0.050 in reference (exactly so for gamma = 1). */
  readonly durationAtFiftyThousandthsCrankDegrees: number;
  readonly liftMillimeters: number;
  readonly gamma: number;
}

/** Plain numbers only: the lobe travels inside the engine sound profile to the audio worklet, where functions cannot be cloned. */
export interface HarmonicCamLobe {
  /** Crank degrees from the lobe centre beyond which the valve is closed. */
  readonly halfExtentCrankDegrees: number;
  readonly angularWavenumber: number;
  readonly gamma: number;
}

export function createHarmonicCamLobe(specification: HarmonicCamLobeSpecification): HarmonicCamLobe {
  const { durationAtFiftyThousandthsCrankDegrees, liftMillimeters, gamma } = specification;
  const liftInches = liftMillimeters / MILLIMETERS_PER_INCH;
  const cosineAtReferenceLift = Math.pow((2 * REFERENCE_LIFT_INCHES) / liftInches, 1 / gamma) - 1;
  if (!(cosineAtReferenceLift >= -1 && cosineAtReferenceLift <= 1) || !(durationAtFiftyThousandthsCrankDegrees > 0)) {
    throw new Error(
      `Lóbulo de came impossível (duração ${durationAtFiftyThousandthsCrankDegrees}°, levantamento ${liftMillimeters} mm, gamma ${gamma}): ` +
        'o levantamento deve passar de 1,27 mm (0,050 pol) e a duração deve ser positiva.',
    );
  }
  const flankAngleRadians = (durationAtFiftyThousandthsCrankDegrees / DURATION_TO_FLANK_ANGLE_DIVISOR) / DEGREES_PER_RADIAN;
  const angularWavenumber = Math.acos(cosineAtReferenceLift) / flankAngleRadians;
  const halfExtentCamRadians = Math.PI / angularWavenumber;
  return { halfExtentCrankDegrees: halfExtentCamRadians * DEGREES_PER_RADIAN * CRANK_DEGREES_PER_CAM_DEGREE, angularWavenumber, gamma };
}

/** 0–1: the lift as a fraction of the peak lift, at an offset in crank degrees from the lobe centre. */
export function camLiftFractionAt(lobe: HarmonicCamLobe, offsetCrankDegrees: number): number {
  const camRadians = offsetCrankDegrees / CRANK_DEGREES_PER_CAM_DEGREE / DEGREES_PER_RADIAN;
  if (Math.abs(camRadians) >= Math.PI / lobe.angularWavenumber) return 0;
  return Math.pow(0.5 + 0.5 * Math.cos(lobe.angularWavenumber * camRadians), lobe.gamma);
}
