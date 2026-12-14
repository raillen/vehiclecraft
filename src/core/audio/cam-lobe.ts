// Re-export: the lobe now lives with the engine model (model/powertrain/cam-lobe.ts) so the thermodynamic
// core can share it without a layering cycle; the audio API is unchanged.
export { camLiftFractionAt, createHarmonicCamLobe, type HarmonicCamLobe, type HarmonicCamLobeSpecification } from '../../model/powertrain/cam-lobe';
