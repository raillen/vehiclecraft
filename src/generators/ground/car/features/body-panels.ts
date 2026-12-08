// The body's own parts: shells, movable panels, aperture seals and hollow window openings (built once by the context).
import type { CarFeatureBuilder } from './types';

export const buildBodyPanelsFeature: CarFeatureBuilder = ({ body }) => body.parts;
