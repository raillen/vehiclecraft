// Family-owned details of ground.car: sculpted multi-profile wrap-around bumpers with recessed intakes/diffusers,
// 3D hollow-framed grilles with angled louvers & layered emblem, era-aware side moldings (frisos), plates,
// aerodynamic mirrors with turn repeaters, contoured door handles, cladding, liners, wipers, antenna and roof extras.
// Public surface only: each feature lives in its own file of this folder.
export { BUMPER_BOTTOM_OFFSET, bumperHeightFor } from '../sections';
export { buildDiffuserStrakes, buildSideSkirts, buildSpoiler } from './aero';
export type { SpoilerBuild } from './aero';
export { buildBumpers } from './bumpers';
export type { BumperMeshes } from './bumpers';
export { computeFascia } from './fascia';
export type { FasciaLayout, LightBarZone } from './fascia';
export { buildGrille, grilleOpenings } from './grille';
export type { GrilleMeshes } from './grille';
export { NEUTRAL_HANDLE_POSE, buildDoorHandle, handleUpLimit } from './handles';
export type { HandlePose } from './handles';
export { buildCladding, buildDoorMolding, buildExteriorAccents, buildRoofCap, buildRoofRails, buildWheelLiners } from './hardware';
export { buildHoodDetails } from './hood';
export { NEUTRAL_MIRROR_POSE, buildMirror } from './mirrors';
export type { MirrorPose } from './mirrors';
export { PLATE_HEIGHT, PLATE_WIDTH, buildPlates, buildRearDeckCover, frontPlateCenterY, rearPlateCenterY, rearPlateY } from './rear';
export type { PlateMeshes } from './rear';
export { BUMPER_PROUD } from './shared';
export { buildPontoonFenders, pontoonLampPose } from './fenders';
export { buildSpecialBodyDetails, popupPocketMount } from './special';
