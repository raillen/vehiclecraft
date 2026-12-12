// Computes world-space bounding regions and ideal viewing angles for smooth camera focusing
// whenever the user edits a vehicle part, parameter, or animation pivot.
import type { AssetPart, AssetResult, VectorTuple } from '../model/assets/contract';
import type { CameraFocusTarget } from '../rendering/viewport/viewport';

interface RegionBox {
  readonly center: VectorTuple;
  readonly radius: number;
}

function partIdsForPivot(asset: AssetResult, pivotId: string): ReadonlySet<string> {
  const pivot = asset.metadata.pivots.find((candidate) => candidate.id === pivotId);
  return new Set(pivot?.partIds ?? []);
}

function boundsForParts(asset: AssetResult, predicate: (part: AssetPart) => boolean, minRadius = 0.28): RegionBox | null {
  let minX = Infinity;
  let minY = Infinity;
  let minZ = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  let maxZ = -Infinity;
  let found = false;

  for (const part of asset.parts) {
    if (!predicate(part)) continue;
    const { min, max } = part.bounds;
    if (min[0] < minX) minX = min[0];
    if (min[1] < minY) minY = min[1];
    if (min[2] < minZ) minZ = min[2];
    if (max[0] > maxX) maxX = max[0];
    if (max[1] > maxY) maxY = max[1];
    if (max[2] > maxZ) maxZ = max[2];
    found = true;
  }

  if (!found) return null;
  const dx = maxX - minX;
  const dy = maxY - minY;
  const dz = maxZ - minZ;
  return {
    center: [(minX + maxX) / 2, (minY + maxY) / 2, (minZ + maxZ) / 2],
    radius: Math.max(minRadius, Math.hypot(dx, dy, dz) / 2),
  };
}

function fullVehicleRegion(asset: AssetResult): RegionBox {
  const { min, max } = asset.metadata.bounds;
  return {
    center: [(min[0] + max[0]) / 2, (min[1] + max[1]) / 2, (min[2] + max[2]) / 2],
    radius: Math.max(0.5, Math.hypot(max[0] - min[0], max[1] - min[1], max[2] - min[2]) / 2),
  };
}

function fallbackFront(asset: AssetResult): RegionBox {
  const { min, max } = asset.metadata.bounds;
  return {
    center: [0, min[1] + (max[1] - min[1]) * 0.4, max[2] - 0.16],
    radius: 0.72,
  };
}

function fallbackRear(asset: AssetResult): RegionBox {
  const { min, max } = asset.metadata.bounds;
  return {
    center: [0, min[1] + (max[1] - min[1]) * 0.44, min[2] + 0.16],
    radius: 0.74,
  };
}

function fallbackSide(asset: AssetResult): RegionBox {
  const { min, max } = asset.metadata.bounds;
  return {
    center: [max[0] * 0.75, min[1] + (max[1] - min[1]) * 0.48, 0.04],
    radius: 0.92,
  };
}

function makeTarget(box: RegionBox, direction: VectorTuple, distanceMultiplier = 1.15): CameraFocusTarget {
  return { center: box.center, radius: box.radius, direction, distanceMultiplier };
}

/**
 * Returns the ideal world-space camera focus target for a parameter being edited,
 * so clicking or tweaking a part smoothly glides the camera toward that vehicle region.
 */
export function focusTargetForParameter(asset: AssetResult, key: string): CameraFocusTarget | null {
  if (
    key.startsWith('base.') ||
    key === 'car.bodyStyle' ||
    key === 'car.era' ||
    key === 'car.lengthMeters' ||
    key === 'car.widthMeters' ||
    key === 'car.heightMeters' ||
    key === 'car.wheelbaseMeters' ||
    key === 'car.groundClearanceMeters' ||
    key === 'car.paintFinish' ||
    key === 'car.trimColor' ||
    key === 'car.twoToneRoof'
  ) {
    const dir: VectorTuple = key === 'car.twoToneRoof' ? [0.58, 0.44, 0.68] : [0.64, 0.28, 0.72];
    return makeTarget(fullVehicleRegion(asset), dir, 1.04);
  }

  if (key === 'car.grilleStyle') {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('grille') || part.tags.includes('grille'), 0.42) ??
      fallbackFront(asset);
    return makeTarget(box, [0.34, 0.12, 0.93], 1.18);
  }
  if (key === 'car.bumperStyle') {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('bumper.front') || part.partId.includes('grille') || part.partId.includes('headlamp'), 0.62) ??
      fallbackFront(asset);
    return makeTarget(box, [0.46, 0.14, 0.87], 1.12);
  }
  if (key === 'car.hoodLengthMeters' || key === 'car.noseSlope' || key === 'car.hoodStyle' || key === 'car.noseShape') {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('hood') || part.partId.includes('grille') || part.partId.includes('headlamp'), 0.68) ??
      fallbackFront(asset);
    return makeTarget(box, [0.56, 0.34, 0.75], 1.12);
  }
  if (
    key === 'lights.headlampShape' ||
    key === 'lights.drl' ||
    key === 'lights.fogLamps' ||
    key === 'lights.lightBarFront' ||
    key === 'lights.bezelStyle' ||
    key === 'lights.headlampColor'
  ) {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('headlamp') || part.partId.includes('drl') || part.partId.includes('light-bar') || part.partId.includes('fog') || part.partId.includes('grille'), 0.46) ??
      fallbackFront(asset);
    return makeTarget(box, [0.44, 0.16, 0.88], 1.16);
  }

  if (
    key === 'lights.taillampShape' ||
    key === 'car.rearShape' ||
    key === 'car.spoiler' ||
    key === 'car.deckLengthMeters'
  ) {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('taillamp') || part.partId.includes('spoiler') || part.partId.includes('trunk') || part.partId.includes('hatch') || part.partId.includes('plate-rear'), 0.62) ??
      fallbackRear(asset);
    return makeTarget(box, [-0.52, 0.24, -0.82], 1.14);
  }
  if (key.startsWith('powertrain.exhaust')) {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('exhaust') || part.partId.includes('plate-rear'), 0.48) ??
      fallbackRear(asset);
    return makeTarget(box, [-0.42, 0.1, -0.9], 1.18);
  }
  if (key === 'powertrain.chargePort' || key === 'powertrain.type') {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('charge') || part.partId.includes('fuel') || part.partId.includes('exhaust'), 0.64) ??
      fallbackRear(asset);
    return makeTarget(box, [0.62, 0.22, -0.75], 1.18);
  }

  if (key.startsWith('wheels.') || key === 'car.archFlareMeters' || key === 'car.cladding' || key === 'car.sideSkirtStyle') {
    const wheelParts = partIdsForPivot(asset, 'wheel.front.left.spin');
    const box =
      boundsForParts(asset, (part) => part.partId.includes('wheel.front.left') || part.partId.includes('side-skirts') || wheelParts.has(part.partId), 0.38) ??
      fallbackSide(asset);
    const dir: VectorTuple = key === 'car.cladding' || key === 'car.sideSkirtStyle' ? [0.88, 0.16, 0.44] : [0.84, 0.14, 0.52];
    return makeTarget(box, dir, key === 'car.cladding' || key === 'car.sideSkirtStyle' ? 1.48 : 1.24);
  }

  if (key.startsWith('car.mirror')) {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('door.front.left.mirror') || part.partId.includes('mirror'), 0.28) ??
      fallbackSide(asset);
    return makeTarget(box, [0.66, 0.22, 0.72], 1.35);
  }

  if (key.startsWith('car.handle') || key === 'car.characterLine' || key === 'car.moldingStyle' || key === 'car.doorCount') {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('door.front.left'), 0.62) ??
      fallbackSide(asset);
    return makeTarget(box, [0.92, 0.18, 0.35], 1.18);
  }

  if (key === 'car.roofType' || key === 'car.sunroof' || key === 'car.roofRails' || key === 'car.cabinHeightRatio' || key === 'car.windshieldRake') {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('sunroof') || part.partId.includes('roof') || part.partId.includes('windshield') || part.partId.includes('special'), 0.72) ??
      fullVehicleRegion(asset);
    return makeTarget(box, [0.58, 0.64, 0.5], 1.16);
  }

  if (key.startsWith('glazing.')) {
    const box =
      boundsForParts(asset, (part) => part.ownerModule === 'glazing' || part.tags.includes('glass'), 0.8) ??
      fullVehicleRegion(asset);
    return makeTarget(box, [0.7, 0.3, 0.65], 1.12);
  }

  if (key.startsWith('seating.')) {
    const box =
      boundsForParts(asset, (part) => part.ownerModule === 'seating' || part.partId.includes('interior.dashboard') || part.partId.includes('interior.steering'), 0.66) ??
      fallbackSide(asset);
    return makeTarget(box, [0.78, 0.42, 0.46], 1.14);
  }

  return null;
}

/**
 * Returns the ideal world-space camera focus target when the user toggles a door, hood, trunk, or sunroof pivot.
 */
export function focusTargetForPivot(asset: AssetResult, pivotId: string): CameraFocusTarget | null {
  if (pivotId === 'hood') {
    const hoodParts = partIdsForPivot(asset, 'hood');
    const box =
      boundsForParts(asset, (part) => hoodParts.has(part.partId) || part.partId.includes('hood') || part.partId.includes('engine'), 0.66) ??
      fallbackFront(asset);
    return makeTarget(box, [0.46, 0.52, 0.72], 1.16);
  }
  if (pivotId === 'door.front.left' || pivotId === 'door.rear.left') {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('interior.dashboard') || part.partId.includes('interior.steering') || part.ownerModule === 'seating', 0.68) ??
      fallbackSide(asset);
    return makeTarget(box, [0.84, 0.34, -0.42], 1.12);
  }
  if (pivotId === 'door.front.right' || pivotId === 'door.rear.right') {
    const box =
      boundsForParts(asset, (part) => part.partId.includes('interior.dashboard') || part.ownerModule === 'seating', 0.68) ??
      fallbackSide(asset);
    return makeTarget(box, [-0.84, 0.34, -0.42], 1.12);
  }
  if (pivotId === 'trunk' || pivotId === 'hatch' || pivotId === 'hatch-lower' || pivotId === 'tailgate') {
    const rearParts = partIdsForPivot(asset, pivotId);
    const box =
      boundsForParts(asset, (part) => rearParts.has(part.partId) || part.partId.includes('taillamp') || part.partId.includes('plate-rear'), 0.64) ??
      fallbackRear(asset);
    return makeTarget(box, [-0.46, 0.34, -0.82], 1.18);
  }
  if (pivotId === 'sunroof') {
    const roofParts = partIdsForPivot(asset, 'sunroof');
    const box =
      boundsForParts(asset, (part) => roofParts.has(part.partId) || part.partId.includes('roof'), 0.62) ??
      fullVehicleRegion(asset);
    return makeTarget(box, [0.44, 0.82, 0.36], 1.16);
  }
  return null;
}
