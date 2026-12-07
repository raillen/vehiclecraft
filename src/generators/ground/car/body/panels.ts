// Door gaps, hinge origin and glass aperture loops of the movable panels of ground.car.
import type { VectorTuple } from '../../../../model/assets/contract';
import { SHUT_LINE_GAP_METERS as GAP, type CarLayout, type DoorSpan } from '../../../../model/families/ground/car';
import type { ProfilePoint } from '../../../shared/loft';

/**
 * Clear gap a door leaves at each of its edges: a full shut line against the body, half of it against the neighboring
 * door (both doors give way), so the B-pillar seam is as wide as every other one instead of twice as wide.
 */
export function doorEdgeGaps(layout: CarLayout, door: DoorSpan): { readonly rear: number; readonly front: number } {
  return { rear: door.row === 'front' && layout.sideDoorCount === 4 ? GAP / 2 : GAP, front: door.row === 'rear' ? GAP / 2 : GAP };
}

export function doorHingeOrigin(layout: CarLayout, door: DoorSpan): VectorTuple {
  return [door.side * (layout.halfWidth - 0.01), (layout.yFloor + layout.yBelt) / 2, door.zFront - doorEdgeGaps(layout, door).front];
}

/**
 * Corner loop of a crowned glass: the right half of the crown at the low edge (`low`, at z `zLow`) and at the high edge
 * (`high`, at `zHigh`), each running from the outer corner to the centerline. The glazing module reads the loop as
 * `[B0, T0…T(k-1), B(k-1)…B1]` (paired strips); `side` 1 starts on +x (the windshield), -1 on −x (the rear glass).
 */
export function apertureLoop(low: readonly ProfilePoint[], high: readonly ProfilePoint[], zLow: number, zHigh: number, side: 1 | -1): VectorTuple[] {
  const signed = (x: number, sign: 1 | -1): number => (x === 0 ? 0 : sign * x);
  const around = (half: readonly ProfilePoint[], z: number): VectorTuple[] => [
    ...half.map(([x, y]): VectorTuple => [signed(x, side), y, z]),
    ...half.slice(0, -1).reverse().map(([x, y]): VectorTuple => [signed(x, side === 1 ? -1 : 1), y, z]),
  ];
  const [bottom, top] = [around(low, zLow), around(high, zHigh)];
  return [bottom[0] as VectorTuple, ...top, ...bottom.slice(1).reverse()];
}
