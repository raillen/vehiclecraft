// The ordered feature builders of the car. The order is the order parts reach the assembly (and so the order of the
// golden part list): the body first, then the exterior hardware, the doors, the add-ons and the interior.
import { buildBodyHardwareFeature } from './body-hardware';
import { buildBodyPanelsFeature } from './body-panels';
import { buildBumpersFeature } from './bumpers';
import { buildDoorHardwareFeature } from './door-hardware';
import { buildFendersFeature } from './fenders';
import { buildGrilleFeature } from './grille';
import { buildHoodSkirtsFeature } from './hood-skirts';
import { buildInteriorFeature } from './interior';
import { buildPlatesFeature } from './plates';
import { buildSpecialRoofFeature } from './special-roof';
import type { CarFeatureBuilder } from './types';

export const CAR_FEATURE_BUILDERS: readonly CarFeatureBuilder[] = [
  buildBodyPanelsFeature,
  buildBumpersFeature,
  buildGrilleFeature,
  buildBodyHardwareFeature,
  buildDoorHardwareFeature,
  buildHoodSkirtsFeature,
  buildFendersFeature,
  buildSpecialRoofFeature,
  buildPlatesFeature,
  buildInteriorFeature,
];
