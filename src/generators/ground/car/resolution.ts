import { resolveSegments, type BuildContext } from '../../shared/build-context';
import type { BodyResolution } from './body';
import { HOOD_CROWN_SEGMENTS, ROOF_CROWN_SEGMENTS } from './sections';

/** Station and segment counts of the body loft at the context's LOD and style. */
export function resolveBodyResolution(context: BuildContext): BodyResolution {
  return {
    lengthStations: resolveSegments(context, 40, 10),
    archStations: resolveSegments(context, 14, 4),
    cornerStations: resolveSegments(context, 8, 2),
    arcSegments: resolveSegments(context, 4, 1),
    hoodCrownSegments: resolveSegments(context, HOOD_CROWN_SEGMENTS, 3),
    roofCrownSegments: resolveSegments(context, ROOF_CROWN_SEGMENTS, 2),
    cabinStations: resolveSegments(context, 8, 2),
    panelStations: resolveSegments(context, 10, 3),
  };
}
