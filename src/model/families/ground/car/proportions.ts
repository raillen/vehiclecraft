// Real-car segments of `ground.car` and the proportion bands each one is compared with (dossier Apêndice C.3).
// Kept apart from index.ts so the mass tables (physics.ts) can classify a recipe without importing the family index.
import type { ParameterRecord } from '../../../assets/contract';
import { readString } from '../../../assets/parameter-schema';

/** Wheelbase/length and height/tire-diameter bands per segment (dossier Apêndice C.3, 28 real anchors). */
export const PROPORTION_BANDS = {
  'hatch-city': { wheelbaseRatio: [0.64, 0.67], heightPerTire: [2.5, 2.6] },
  'hatch': { wheelbaseRatio: [0.61, 0.65], heightPerTire: [2.2, 2.6] },
  'coupe-sport': { wheelbaseRatio: [0.54, 0.6], heightPerTire: [1.9, 2.1] },
  'sedan': { wheelbaseRatio: [0.58, 0.61], heightPerTire: [2.1, 2.3] },
  'wagon': { wheelbaseRatio: [0.57, 0.59], heightPerTire: [2.3, 2.4] },
  'suv': { wheelbaseRatio: [0.57, 0.61], heightPerTire: [2.3, 2.4] },
  'pickup': { wheelbaseRatio: [0.57, 0.64], heightPerTire: [2.3, 2.6] },
} as const;
export type ProportionSegment = keyof typeof PROPORTION_BANDS;
const COUPE_MAX_HEIGHT = 1.4;
/** Abaixo deste comprimento um hatch é citadino (e, para a massa, também uma sedã: Mini clássico, 3,05 m). */
export const CITY_CAR_MAX_LENGTH_METERS = 4.0;
/** Altura/largura: RX-7 0,70, Skyline 0,76, cupê clássico 0,80; Ka 0,84, Peugeot 205 0,87, Mini 0,96. */
const COUPE_MAX_HEIGHT_TO_WIDTH = 0.82;

/**
 * Which real-car segment a recipe should be compared with, or null to skip the check (stylized cars such as the
 * open-cockpit F1 or the 1900 pioneer have no modern band).
 */
export function classifyProportionSegment(parameters: ParameterRecord): ProportionSegment | null {
  if (readString(parameters, 'car.roofType') === 'open-cockpit') return null;
  const style = readString(parameters, 'car.bodyStyle');
  if (style === 'suv' || style === 'wagon' || style === 'pickup') return style;
  const length = Number(parameters['car.lengthMeters']);
  const height = Number(parameters['car.heightMeters']);
  const width = Number(parameters['car.widthMeters']);
  // Coupé = baixo e largo. Hatches baixos e estreitos (Peugeot 205, Ka, Mini) são citadinos, não esportivos (ADR-20).
  if (height < COUPE_MAX_HEIGHT && height / width < COUPE_MAX_HEIGHT_TO_WIDTH) return 'coupe-sport';
  if (style === 'sedan') return 'sedan';
  return length < CITY_CAR_MAX_LENGTH_METERS ? 'hatch-city' : 'hatch';
}
