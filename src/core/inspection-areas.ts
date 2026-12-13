// Diegetic inspection areas derived purely from the asset contract (no family knowledge, no DOM/Three):
// openable pivots, wheel spins and tagged details. The UI only renders what this derives (ADR-01 layers).
import type { AssetPart, AssetResult, BoundingBox3D, PivotRole, VectorTuple } from '../model/assets/contract';
import { boundsForParts } from './part-bounds';

export interface InspectionAreaFocus {
  readonly center: VectorTuple;
  readonly radius: number;
}

export interface InspectionArea {
  readonly id: string;
  readonly label: string;
  /** Point just outside the area's bounds, on its dominant outward face. */
  readonly anchor: VectorTuple;
  /** Unit axis pointing out of that face. */
  readonly normal: VectorTuple;
  readonly partIds: readonly string[];
  readonly focus: InspectionAreaFocus;
  /** Pivot that opens the area, or null when it does not open. */
  readonly openPivotId: string | null;
  /** Pose value that fully opens it (the pivot's upper limit), or null. */
  readonly openValue: number | null;
}

const OPENABLE_PIVOT_ROLES: ReadonlySet<PivotRole> = new Set(['door-hinge', 'hood-hinge', 'trunk-hinge', 'hatch-hinge', 'tailgate-hinge', 'sunroof-slide']);

/** How far the anchor floats outside the area's bounds, in meters. */
const ANCHOR_OFFSET_METERS = 0.02;
/** A tagged part whose center is farther than this from the middle splits into a left/right area. */
const SIDE_SPLIT_THRESHOLD_METERS = 0.2;
/** Guards the dominance ratio when a vehicle dimension is (near) zero. */
const MINIMUM_HALF_EXTENT_METERS = 1e-6;

interface TagAreaLabel {
  readonly tag: string;
  readonly label: string;
  readonly leftLabel: string;
  readonly rightLabel: string;
}

/** Tag → label table. Only tags that generated parts carry can ever produce an area. */
const TAG_AREA_LABELS: readonly TagAreaLabel[] = [
  { tag: 'headlamp', label: 'Farol', leftLabel: 'Farol esquerdo', rightLabel: 'Farol direito' },
  { tag: 'taillamp', label: 'Lanterna', leftLabel: 'Lanterna esquerda', rightLabel: 'Lanterna direita' },
  { tag: 'mirror', label: 'Retrovisor', leftLabel: 'Retrovisor esquerdo', rightLabel: 'Retrovisor direito' },
  { tag: 'grille', label: 'Grade', leftLabel: 'Grade esquerda', rightLabel: 'Grade direita' },
  { tag: 'exhaust', label: 'Escapamento', leftLabel: 'Escapamento esquerdo', rightLabel: 'Escapamento direito' },
  { tag: 'fuel-port', label: 'Tampa do combustível', leftLabel: 'Tampa do combustível esquerda', rightLabel: 'Tampa do combustível direita' },
  { tag: 'charge-port', label: 'Tomada de recarga', leftLabel: 'Tomada de recarga esquerda', rightLabel: 'Tomada de recarga direita' },
];

/**
 * Anchor on the outward face of the area: the dominant axis of the area center's displacement from the
 * vehicle center, each component normalized by the vehicle's half-extent on that axis.
 * shortcut: anchor computed at rest pose; give an opened area its own point if it ever needs one.
 */
function anchorAndNormalForArea(
  areaBounds: { readonly minimum: VectorTuple; readonly maximum: VectorTuple; readonly center: VectorTuple },
  vehicleBounds: BoundingBox3D,
): { readonly anchor: VectorTuple; readonly normal: VectorTuple } {
  const vehicleCenter: VectorTuple = [
    (vehicleBounds.min[0] + vehicleBounds.max[0]) / 2,
    (vehicleBounds.min[1] + vehicleBounds.max[1]) / 2,
    (vehicleBounds.min[2] + vehicleBounds.max[2]) / 2,
  ];
  const halfExtents: VectorTuple = [
    Math.max((vehicleBounds.max[0] - vehicleBounds.min[0]) / 2, MINIMUM_HALF_EXTENT_METERS),
    Math.max((vehicleBounds.max[1] - vehicleBounds.min[1]) / 2, MINIMUM_HALF_EXTENT_METERS),
    Math.max((vehicleBounds.max[2] - vehicleBounds.min[2]) / 2, MINIMUM_HALF_EXTENT_METERS),
  ];
  const displacement: VectorTuple = [
    areaBounds.center[0] - vehicleCenter[0],
    areaBounds.center[1] - vehicleCenter[1],
    areaBounds.center[2] - vehicleCenter[2],
  ];

  let dominantAxis = 0;
  let dominantRatio = -Infinity;
  for (let axisIndex = 0; axisIndex < 3; axisIndex += 1) {
    const ratio = Math.abs(displacement[axisIndex] ?? 0) / (halfExtents[axisIndex] ?? MINIMUM_HALF_EXTENT_METERS);
    if (ratio > dominantRatio) {
      dominantRatio = ratio;
      dominantAxis = axisIndex;
    }
  }
  const sign = (displacement[dominantAxis] ?? 0) < 0 ? -1 : 1;
  const anchor: [number, number, number] = [areaBounds.center[0], areaBounds.center[1], areaBounds.center[2]];
  anchor[dominantAxis] = (sign > 0 ? (areaBounds.maximum[dominantAxis] ?? 0) : (areaBounds.minimum[dominantAxis] ?? 0)) + sign * ANCHOR_OFFSET_METERS;
  const normal: [number, number, number] = [0, 0, 0];
  normal[dominantAxis] = sign;
  return { anchor, normal };
}

function buildArea(
  asset: AssetResult,
  identity: { readonly id: string; readonly label: string },
  parts: readonly AssetPart[],
  openPivotId: string | null,
  openValue: number | null,
): InspectionArea | null {
  if (parts.length === 0) return null;
  const areaBounds = boundsForParts(parts, () => true);
  if (!areaBounds) return null;
  const { anchor, normal } = anchorAndNormalForArea(areaBounds, asset.metadata.bounds);
  return {
    id: identity.id,
    label: identity.label,
    anchor,
    normal,
    partIds: parts.map((part) => part.partId),
    focus: { center: areaBounds.center, radius: areaBounds.radius },
    openPivotId,
    openValue,
  };
}

function centerXOfPart(part: AssetPart): number {
  return (part.bounds.min[0] + part.bounds.max[0]) / 2;
}

/** Tagged-detail areas: a side only splits off when the tag has parts on both sides; otherwise one generic area. */
function deriveTagAreas(asset: AssetResult, coveredPartIds: ReadonlySet<string>): readonly InspectionArea[] {
  const areas: InspectionArea[] = [];
  for (const tagLabel of TAG_AREA_LABELS) {
    const candidates = asset.parts.filter((part) => part.tags.includes(tagLabel.tag) && !coveredPartIds.has(part.partId));
    if (candidates.length === 0) continue;
    const leftParts = candidates.filter((part) => centerXOfPart(part) > SIDE_SPLIT_THRESHOLD_METERS);
    const rightParts = candidates.filter((part) => centerXOfPart(part) < -SIDE_SPLIT_THRESHOLD_METERS);
    const centerParts = candidates.filter((part) => Math.abs(centerXOfPart(part)) <= SIDE_SPLIT_THRESHOLD_METERS);
    const groups: readonly { readonly idSuffix: string; readonly label: string; readonly parts: readonly AssetPart[] }[] =
      leftParts.length > 0 && rightParts.length > 0
        ? [
            { idSuffix: ':left', label: tagLabel.leftLabel, parts: leftParts },
            { idSuffix: ':right', label: tagLabel.rightLabel, parts: rightParts },
            ...(centerParts.length > 0 ? [{ idSuffix: '', label: tagLabel.label, parts: centerParts } as const] : []),
          ]
        : [{ idSuffix: '', label: tagLabel.label, parts: candidates }];
    for (const group of groups) {
      const area = buildArea(asset, { id: `tag:${tagLabel.tag}${group.idSuffix}`, label: group.label }, group.parts, null, null);
      if (area) areas.push(area);
    }
  }
  return areas;
}

/**
 * Derives every inspection area of an asset from its contract alone: one per openable pivot (id = pivot id),
 * one per wheel spin, then tagged details. Parts already covered by a pivot area never repeat as a tag area
 * (e.g. a mirror riding its door pivot). Deterministic: same asset, same areas, same order.
 */
export function deriveInspectionAreas(asset: AssetResult): readonly InspectionArea[] {
  const partById = new Map(asset.parts.map((part) => [part.partId, part]));
  const areas: InspectionArea[] = [];
  const coveredPartIds = new Set<string>();

  for (const pivot of asset.metadata.pivots) {
    const opens = OPENABLE_PIVOT_ROLES.has(pivot.role);
    const isWheelSpin = pivot.role === 'wheel-spin';
    if (!opens && !isWheelSpin) continue;
    const parts = pivot.partIds.flatMap((partId) => {
      const part = partById.get(partId);
      return part ? [part] : [];
    });
    for (const partId of pivot.partIds) coveredPartIds.add(partId);
    const area = buildArea(asset, { id: pivot.id, label: pivot.label }, parts, opens ? pivot.id : null, opens ? pivot.limits[1] : null);
    if (area) areas.push(area);
  }

  areas.push(...deriveTagAreas(asset, coveredPartIds));
  return areas;
}
