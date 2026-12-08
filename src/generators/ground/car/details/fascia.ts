// Front end of ground.car: the fascia layout (plate, grille and light-bar zones stacked on the nose).
import type { CarLayout } from '../../../../model/families/ground/car';
import { BUMPER_BOTTOM_OFFSET, bumperHeightFor, halfWidthAt, lowerTopAt, noseZAtHalfWidth, skinTopAt } from '../sections';
import { PLATE_HEIGHT, frontPlateCenterY } from './rear';

export interface FasciaLayout {
  /** Half width of the flat center of the nose (the grille and plate sit there). */
  readonly halfWidth: number;
  readonly lampCenterY: number;
  readonly lampMaxWidth: number;
  readonly lampMaxHeight: number;
  /** Left headlamp center (mirrored for the right): it spans a chord of the bowed plan outline. */
  readonly lampCenterX: number;
  readonly lampCenterZ: number;
  /** Plan-view outward normal of the left headlamp chord (x, z), unit length. */
  readonly lampNormal: readonly [number, number];
  readonly grilleHalfWidth: number;
  /** Vertical band the grille must stay in: above the bumper (and plate), below the nose roll. */
  readonly grilleBottomY: number;
  readonly grilleTopY: number;
  /** Zone of the front light bar (`light-bar` socket) between the headlamps, or null when there is none or no room. */
  readonly lightBar: LightBarZone | null;
}

/** The strip across the fascia the light bar may occupy (a socket offer): centered on the car, top flush with the lamps'. */
export interface LightBarZone {
  readonly centerY: number;
  readonly centerZ: number;
  /** Between the outer edges of the headlamp sockets; the module trims it to the gap between the lamps it builds. */
  readonly maxWidth: number;
  readonly maxHeight: number;
}

/** Height of the bar's zone: a 18 mm lens, its 4 mm bezel on each side and 2 mm of clearance. */
const LIGHT_BAR_ZONE_HEIGHT = 0.028;
/** A grille band shorter than this (a 5 cm grille plus its lip) cannot cede its top to the bar: no bar then. */
const GRILLE_MIN_HEIGHT = 0.06;
/** Clear skin between the bar's zone and the grille box (the grille lip is allowed on top of it). */
const LIGHT_BAR_GRILLE_GAP = 0.008;

/** Gap between fascia elements stacked vertically (plate, intake, grille), meters. */
export const FASCIA_GAP = 0.012;

export function computeFascia(layout: CarLayout): FasciaLayout {
  const halfWidth = halfWidthAt(layout, layout.zNose, layout.archFlare);
  const bumperTop = layout.yFloor + BUMPER_BOTTOM_OFFSET + bumperHeightFor(layout, 1);
  // Headlamp chord on the bowed plan: from just inside the flat center out to ~82 % of the corner width.
  const outerX = halfWidth + layout.noseCornerWidth * 0.82;
  const innerX = Math.max(0.17, Math.min(halfWidth * 0.62, outerX - 0.12), outerX - 0.55);
  const zOuter = noseZAtHalfWidth(layout, outerX);
  const zInner = noseZAtHalfWidth(layout, innerX);
  const chordX = outerX - innerX;
  const chordZ = zOuter - zInner;
  const chord = Math.hypot(chordX, chordZ);
  const normal: readonly [number, number] = [-chordZ / chord, chordX / chord];
  // Flush lamp: the lens plane runs through the chord, 4 mm under the surface at its ends. The body bulging past
  // the chord is cut away by the opening (generate.ts), so its edge frames the lens like a real cutout.
  const lampCenterX = (innerX + outerX) / 2 - normal[0] * 0.004;
  const lampCenterZ = (zInner + zOuter) / 2 - normal[1] * 0.004;
  // The nose rolls down toward its tip: the lamp's inner (frontmost) end meets the lowest top edge, so the whole
  // housing must stay under it or it shows above the body there.
  // …and its outer end sits under the rounded shoulder, which is lower than the centerline top.
  const fasciaTop = Math.min(lowerTopAt(layout, zInner), skinTopAt(layout, zOuter, outerX), skinTopAt(layout, (zInner + zOuter) / 2, (innerX + outerX) / 2)) - 0.012;
  const lampMaxHeight = Math.max(0.075, Math.min(0.22, fasciaTop - bumperTop - 0.018));
  const lampCenterY = fasciaTop - lampMaxHeight * 0.52 - 0.008;
  const grilleBottomY = Math.max(bumperTop, frontPlateCenterY(layout) + PLATE_HEIGHT / 2) + FASCIA_GAP;
  let grilleTopY = lowerTopAt(layout, layout.zNose) - 0.01;
  // The bar runs along the top of the fascia, level with the lamps' top edge; the grille and whatever shares that band
  // give way below it.
  let lightBar: LightBarZone | null = null;
  if (layout.lightBarFront) {
    const barTop = lampCenterY + lampMaxHeight / 2;
    const grilleTopBelowBar = barTop - LIGHT_BAR_ZONE_HEIGHT - LIGHT_BAR_GRILLE_GAP;
    if (Math.min(grilleTopY, grilleTopBelowBar) - grilleBottomY >= GRILLE_MIN_HEIGHT) {
      grilleTopY = Math.min(grilleTopY, grilleTopBelowBar);
      lightBar = { centerY: barTop - LIGHT_BAR_ZONE_HEIGHT / 2, centerZ: layout.zNose, maxWidth: 2 * (lampCenterX + (chord * 0.96) / 2), maxHeight: LIGHT_BAR_ZONE_HEIGHT };
    }
  }
  return {
    halfWidth,
    lampCenterY,
    lampMaxWidth: chord * 0.96,
    lampMaxHeight,
    lampCenterX,
    lampCenterZ,
    lampNormal: normal,
    grilleHalfWidth: Math.max(0.11, Math.min(halfWidth, innerX - 0.035)),
    grilleBottomY,
    grilleTopY,
    lightBar,
  };
}
