// Orchestrates the whole body of ground.car (ADR-08, ADR-11): lower loft, greenhouse, movable panels, apertures and seam welding.
import type { MeshData, NamedPivot, VectorTuple } from '../../../../model/assets/contract';
import type { ApertureSocket } from '../../../../model/modules/glazing';
import type { AddPartInput } from '../../../shared/assembly';
import { buildInnerShell, buildPanelRims, combineBounds, computeMeshBounds, mergeMeshes, relativeToOrigin } from '../../../../core/geometry/mesh-math';
import { SHUT_LINE_GAP_METERS as GAP, TARGA_ARCH_HALF_WIDTH, targaArchZ, type CarLayout } from '../../../../model/families/ground/car';
import { BELT_RISE_BOXY, ERA_BELT_RISE, FASTBACK_SEDAN_GLASS_SHARE } from '../../../../model/families/ground/car/tables';
import { buildStationLoftGroups, compactUnusedVertices, type LoftStation, type ProfilePoint } from '../../../shared/loft';
import { buildBoxMesh, buildExtrudedOutlineMesh, counterClockwise, createSurfaceFrame, normalize, type OutlinePoint } from '../../../shared/panel';
import { clipPolygonHalfPlane, normalizePolygon, type Point2 } from '../../../shared/polygon';
import { weldSeamNormals } from '../../../shared/seam-normals';
import {
  bedWallAt,
  beltShelfHalfWidthAt,
  bumperTopY,
  cabinSection,
  cabinTopAt,
  deckDropAt,
  greenhouseSideX,
  halfWidthAt,
  lowerIndices,
  lowerTopAt,
  minSkinHalfWidth,
  rearPortalHalfWidth,
  rearZAt,
  ROOF_CROWN,
  roofCornerHeights,
  roofCrownDropAt,
  roofFilletRadii,
  skinHalfWidthAt,
  skinTopAt,
} from '../sections';
import {
  OWNER,
  INNER_SHELL,
  TRIM_NORMAL_OFFSET,
  SEAM_WELD_DISTANCE_METERS,
  SEAM_WELD_MAX_ANGLE_RADIANS,
  MIN_STATION_GAP_METERS,
  ROOF_NORMAL_TOLERANCE_RADIANS,
  CROWN_PROBE_METERS,
  REAR_HEADER_BAND,
  REAR_FILLET_CLEARANCE,
} from './constants';
import type { BodyResolution, BodyMaterials, BodyBuild, PanelSkin } from './types';
import { lowerStations, sectionAt, within, linspace, uniqueZs, gradeStations, mergeStations, panelStations } from './lower-loft';
import {
  type Bound,
  zAtMost,
  zAtLeast,
  aboveBeltline,
  belowBeltline,
  sideTopAt,
  buildSideSpanOuter,
  cantRailInsetBounds,
  clipPolygonByBounds,
  windowPolygon2D,
  sidePolygonTo3D,
  greenhouseSideNormal,
  buildSideFrameMesh,
} from './greenhouse';
import { doorEdgeGaps, doorHingeOrigin, apertureLoop } from './panels';
import { isClassicEra } from '../../../../model/families/ground/car/archetypes';

export function buildCarBody(
  layout: CarLayout,
  tumblehome: number,
  resolution: BodyResolution,
  materials: BodyMaterials,
  sunroof: string,
  roofSurfaceY: number,
  roofType = 'hardtop',
): BodyBuild {
  const isOpenRoof = roofType === 'convertible-open' || roofType === 'open-cockpit';
  const isOpenCockpit = roofType === 'open-cockpit';
  const isTarga = roofType === 'targa';
  const ix = lowerIndices(resolution.arcSegments, resolution.hoodCrownSegments);
  const parts: AddPartInput[] = [];
  const pivots: { pivot: NamedPivot; groups: string[] }[] = [];
  const groupOrigins = new Map<string, VectorTuple>();
  const lowerFor = (z: number): ProfilePoint[] => sectionAt(layout, z, 'regular', resolution.arcSegments, resolution.hoodCrownSegments);
  // Curved skins whose normals are welded across the shut lines at the end (weldSeamNormals).
  const weldable = new Set<string>();

  // ---- Lower body with genuine cabin, hood, trunk & door openings (no solid tabletop cutting through interior!) ----
  const entries = lowerStations(layout, resolution);
  // Panels reuse every body station inside their span: a sparser panel loft would cut chords across the plan
  // corners and open wedge-shaped gaps against the fixed body (hood/fender, trunk/quarter).
  const panelZs = (from: number, to: number, count: number): number[] =>
    resolution.panelStations < 8
      ? linspace(from, to, count)
      : mergeStations([from, to], entries.map((entry) => entry.z).filter((z) => z > from && z < to), linspace(from, to, count));
  const stations: LoftStation[] = entries.map((entry) => ({ z: entry.z, points: sectionAt(layout, entry.z, entry.kind, resolution.arcSegments, resolution.hoodCrownSegments) }));
  const hasTrunk = layout.rearOpening === 'trunk';
  const hasHatchLower = layout.rearOpening === 'hatch';
  const trunkStart = layout.zTail + layout.tailRoll;
  const lowerGroups = buildStationLoftGroups({
    stations,
    uScaleMeters: 2,
    classify: (s, i, side) => {
      const zMid = ((stations[s]?.z ?? 0) + (stations[s + 1]?.z ?? 0)) / 2;
      for (const door of layout.doors) {
        if (door.side === side && within(zMid, door.zRear, door.zFront) && i >= ix.doorBottom && i < ix.greenhouseBase) return null;
      }
      // Omit the top horizontal sheet across the entire passenger cabin (keeps pickup bed floor intact!).
      if (within(zMid, layout.zCabinRearBase, layout.zCowl) && i >= ix.greenhouseBase) return null;
      if (within(zMid, layout.zCowl, layout.zHoodEnd) && i >= ix.greenhouseBase) return null;
      // Open the central rear portal deck between the fixed outer rear quarter fender tops for both hatch liftgates and L-shaped sedan trunks.
      if ((hasTrunk || hasHatchLower) && zMid < layout.zCabinRearBase - 1e-6 && i >= ix.greenhouseBase + 1) return null;
      return 'body';
    },
  });
  const lowerBody = lowerGroups.get('body');
  if (lowerBody) {
    parts.push({ partId: 'body.lower', label: 'Carroceria', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.lower, mesh: lowerBody });
    weldable.add('body.lower');
  }

  // ---- Greenhouse stations, smooth C1 roof header fillets, framed windshield & rear window openings ----
  const n = resolution.cabinStations;
  const { front: rF, rear: rR } = roofFilletRadii(layout);
  const vertical = layout.yBelt + layout.rearVerticalFraction * (layout.yRoof - layout.yBelt);
  const roofRearY = cabinTopAt(layout, layout.zRoofRear - rR);
  const rearHigh = roofRearY - 0.025;
  const rampGlassLow = Math.max(vertical, layout.yBelt) + 0.055;
  // A domed fastback glazes only the top of the ramp; the dome under the window is painted (the Beetle's small pane).
  // On a dome the share is taken along the car: its top is nearly level, so a share of the height would be a sliver.
  const domeGlassZLow = rearZAt(layout, rearHigh) - FASTBACK_SEDAN_GLASS_SHARE * (rearZAt(layout, rearHigh) - rearZAt(layout, rampGlassLow));
  const rearLow = layout.rearRampDome
    ? cabinTopAt(layout, domeGlassZLow)
    : layout.fastbackLidDrop > 0 ? rearHigh - FASTBACK_SEDAN_GLASS_SHARE * (rearHigh - rampGlassLow) : rampGlassLow;
  const rearWinZLow = layout.rearRampDome ? domeGlassZLow : rearZAt(layout, rearLow);
  // The painted header is measured along the glass: on a near-vertical cab back, 4 cm of z would take most of its height.
  const rearGlassRun = layout.zRoofRear - layout.zCabinRearBase;
  const runPerMeter = rearGlassRun / Math.hypot(rearGlassRun, roofCornerHeights(layout).rear - vertical);
  const rearWinZHigh = Math.min(rearZAt(layout, rearHigh), layout.zRoofRear - Math.max(REAR_HEADER_BAND * runPerMeter, rR + REAR_FILLET_CLEARANCE * runPerMeter));
  const hasRearWindow = layout.rearRampDome ? rearWinZHigh - rearWinZLow > 0.12 : rearHigh - rearLow > 0.12;

  const wsSpan = Math.max(0.05, layout.zCowl - layout.zRoofFront);
  const wsZHigh = Math.min(layout.zCowl - 0.08, layout.zRoofFront + Math.max(0.045, rF + 0.005));
  const wsZLow = layout.zCowl - Math.min(0.024, wsSpan * 0.05);
  const roofMidZ = (layout.zRoofFront + layout.zRoofRear) / 2;

  // Cabin stations by priority (see mergeStations): what defines an opening or a shut line stays whole, the shape samples
  // (fillets, apex, uniform) only fill where they keep their distance. A 9 mm sliver at the roof apex bent its normals.
  const inCabin = (z: number): boolean => z > layout.zCabinRearBase + 0.002 && z < layout.zCowl - 0.002;
  const openingZs: number[] = [layout.zCabinRearBase, layout.zRoofRear, layout.zRoofFront, layout.zCowl];
  for (const z of [wsZHigh, wsZLow]) {
    if (z > layout.zRoofFront + 0.002 && z < layout.zCowl - 0.002) openingZs.push(z);
  }
  if (hasRearWindow) {
    for (const z of [rearWinZLow, rearWinZHigh]) {
      if (z > layout.zCabinRearBase + 0.002 && z < layout.zRoofRear - 0.002) openingZs.push(z);
    }
  }
  for (const door of layout.doors) {
    const gaps = doorEdgeGaps(layout, door);
    for (const z of [door.zRear, door.zRear + gaps.rear, Math.min(door.zFront, layout.zCowl), Math.min(door.zFront, layout.zCowl) - gaps.front]) {
      if (z > layout.zCabinRearBase + 1e-4 && z < layout.zCowl - 1e-4) openingZs.push(z);
    }
  }
  // The targa panel is cut along exact stations: front edge under the header, rear edge where the arch begins.
  if (isTarga) {
    for (const z of [targaArchZ(layout) + TARGA_ARCH_HALF_WIDTH, layout.zRoofFront - 0.04]) {
      if (inCabin(z)) openingZs.push(z);
    }
  }
  // Sample the front & rear roof header fillets smoothly so roofLoft and side frames share the exact arched curve.
  const filletZs =
    resolution.cabinStations >= 4
      ? [
          layout.zRoofFront - rF, layout.zRoofFront - rF * 0.5, layout.zRoofFront + rF * 0.5, layout.zRoofFront + rF,
          layout.zRoofRear - rR, layout.zRoofRear - rR * 0.5, layout.zRoofRear + rR * 0.5, layout.zRoofRear + rR,
        ]
      : [layout.zRoofFront - rF, layout.zRoofFront + rF, layout.zRoofRear - rR, layout.zRoofRear + rR];
  const uniformZs: number[] = [];
  for (const [from, to] of [[layout.zCabinRearBase, layout.zRoofRear], [layout.zRoofRear, layout.zRoofFront], [layout.zRoofFront, layout.zCowl]] as const) {
    for (let k = 1; k <= n; k += 1) uniformZs.push(from + ((to - from) * k) / n);
  }
  const cabinMerged = mergeStations(uniqueZs(openingZs), [...filletZs.filter(inCabin), layout.zRoofApex, roofMidZ], uniformZs);
  // The roof crown between the two header fillets keeps its normals on the surface: grade the slices there (full detail only).
  // Curvature read 10 mm either side, never reaching into a header fillet (whose own, much tighter, curvature would leak in).
  const crownFrom = layout.zRoofRear + rR;
  const crownTo = layout.zRoofFront - rF;
  const roofCurvatureAt = (z: number): number => {
    const at = Math.min(Math.max(z, crownFrom + CROWN_PROBE_METERS), crownTo - CROWN_PROBE_METERS);
    return Math.abs(cabinTopAt(layout, at - CROWN_PROBE_METERS) - 2 * cabinTopAt(layout, at) + cabinTopAt(layout, at + CROWN_PROBE_METERS)) / CROWN_PROBE_METERS ** 2;
  };
  const cabinUnique = resolution.cabinStations >= 8
    ? gradeStations(cabinMerged, roofCurvatureAt, crownFrom, crownTo, ROOF_NORMAL_TOLERANCE_RADIANS)
    : cabinMerged;
  // The window openings (and the appliques inset from the same rail) are clipped against the cant rail sampled at every candidate station, merged or not:
  // the glazing module picks its frame style by the corner count of an opening, so the stations the loft keeps (or grades)
  // must not change that count (the door frames came and went on six presets). The shape differs by microns.
  const railSampleZs = Array.from(new Set([...openingZs, ...filletZs.filter(inCabin), layout.zRoofApex, roofMidZ, ...uniformZs].map((z) => Math.round(z * 1e5) / 1e5))).sort((a, b) => a - b);
  const hasHatch = layout.rearOpening === 'hatch';
  const hatchInnerHalfWidth = rearPortalHalfWidth(layout);
  const cabinFor = (z: number, yTopOverride?: number): ProfilePoint[] => {
    const top = yTopOverride ?? cabinTopAt(layout, z);
    const blendSpan = Math.max(0.06, (layout.zRoofFront - layout.zRoofRear) * 0.45);
    const rearBlend = z <= layout.zRoofRear ? 1 : z >= layout.zRoofRear + blendSpan ? 0 : 1 - (z - layout.zRoofRear) / blendSpan;
    const section = hasHatch
      ? cabinSection(layout, tumblehome, top, resolution.arcSegments, hatchInnerHalfWidth - GAP, rearBlend, resolution.roofCrownSegments)
      : cabinSection(layout, tumblehome, top, resolution.arcSegments, undefined, 0, resolution.roofCrownSegments);
    // Same hold as the side frames (greenhouseWallX): behind the C pillar the base tucks in with the body's belt shelf.
    const shelf = beltShelfHalfWidthAt(layout, z);
    return section.map(([x, y]): ProfilePoint => [Math.min(x, shelf), y]);
  };
  const cabinStations: LoftStation[] = [];
  if (layout.rearVerticalFraction > 0) cabinStations.push({ z: layout.zCabinRearBase, points: cabinFor(layout.zCabinRearBase, layout.yBelt) });
  for (const z of cabinUnique) {
    const top = z <= layout.zCabinRearBase + 1e-6 ? (layout.rearVerticalFraction > 0 ? vertical : layout.yBelt) : cabinTopAt(layout, z);
    cabinStations.push({ z, points: cabinFor(z, top) });
  }
  const flatTop = resolution.arcSegments + 1;
  const onWindshield = (z: number): boolean => z > wsZHigh + 1e-5 && z < wsZLow - 1e-5;
  const onRearGlass = (z: number): boolean => hasRearWindow && z > rearWinZLow + 1e-5 && z < rearWinZHigh - 1e-5;
  const rearGlassInset = layout.fastbackLidDrop > 0 ? 1 : 0;
  // The dome cabin's corner is 48 cm wide: the windshield reaches halfway down its arc, or it would be a 48 cm slot.
  const windshieldFrom = flatTop - (layout.rearRampDome ? Math.round(resolution.arcSegments / 2) : 0);

  // ---- Side window design: era-driven beltline, arched DLO following cant-rail, muscular C-pillar ----
  const isBoxyClassic = (layout.noseShape === 'boxy' && layout.rearShape === 'upright') || isClassicEra(layout.era);
  const beltRise = Math.max(0, layout.beltRiseDelta + (
    isBoxyClassic || layout.bodyStyle === 'pickup'
      ? BELT_RISE_BOXY
      : ERA_BELT_RISE[layout.era]));
  const beltFrontY = layout.yBelt + 0.026;
  const windowBottomBound = aboveBeltline(layout, beltFrontY, beltRise);
  // Crisp weatherstrip / chrome beltline ribbon hugging the rising window sill (body paint shows cleanly below!).
  const beltTrimBounds: readonly Bound[] = [
    aboveBeltline(layout, beltFrontY - 0.02, beltRise),
    belowBeltline(layout, beltFrontY - 0.001, beltRise),
  ];
  const useChromeBelt = isClassicEra(layout.era) || layout.era === 'modern' || layout.era === 'two-thousands';
  const useBlackoutPillars = layout.era === 'modern' || layout.era === 'two-thousands';
  // Pillar thickness (DrivAerNet E) scales the A pillar, the B pillar gap between door windows and the C pillar.
  const windowGap = 0.03 * layout.pillarScale;
  const aPillarInset = (isClassicEra(layout.era) ? 0.06 : 0.054) * layout.pillarScale;
  const roofFrameInset = 0.034;

  // Hatchbacks have a bold, wide solid painted C-pillar (like Peugeot 308 / Fiat Argo / VW Golf) so the rear
  // quarter window reads as a sleek compact tapered opera window rather than a long rectangular bus pane.
  const targetCPillarInset = Math.max(0.05, layout.pillarScale *
    (layout.bodyStyle === 'hatch'
      ? layout.sideDoorCount === 4
        ? 0.22
        : 0.17
      : layout.bodyStyle === 'wagon' || layout.bodyStyle === 'suv'
        ? 0.13
        : layout.bodyStyle === 'sedan'
          ? 0.12
          : 0.085));

  const doorRailBounds = cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: roofFrameInset, cPillar: 0.085 * layout.pillarScale });

  const apertures: ApertureSocket[] = [];
  const fixedSideMeshes: MeshData[] = [];
  const fixedPillarTrimMeshes: MeshData[] = [];
  const fixedBrightTrimMeshes: MeshData[] = [];
  let hasQuarterWindow = false;

  for (const side of [1, -1] as const) {
    const sideName = side === 1 ? 'left' : 'right';
    const normal = greenhouseSideNormal(side, layout, tumblehome);

    if (!isOpenRoof) {
      // Rear quarter fixed greenhouse side (behind the last door) — exact watertight match to cant-rail & C-pillar!
      const rearOuter = buildSideSpanOuter(layout, layout.zCabinRearBase, layout.zDoorsRear, cabinUnique);
      let quarter2D: Point2[] | null = null;
      for (const cInset of [targetCPillarInset, Math.min(targetCPillarInset, 0.16), 0.075]) {
        const qBounds: Bound[] = [
          zAtMost(layout.zDoorsRear - windowGap),
          zAtLeast(layout.zCabinRearBase + Math.max(0.08, cInset * 0.72)),
          windowBottomBound,
          ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: roofFrameInset, cPillar: cInset }),
        ];
        quarter2D = windowPolygon2D(buildSideSpanOuter(layout, layout.zCabinRearBase, layout.zDoorsRear, railSampleZs), qBounds, 0.12);
        if (quarter2D) break;
      }
      if (quarter2D) {
        hasQuarterWindow = true;
        apertures.push({ id: `window.quarter.${sideName}`, role: 'side', corners: sidePolygonTo3D(side, layout, tumblehome, quarter2D), normal, darkBacking: false });
      }
      const rearFrame = buildSideFrameMesh(side, layout, tumblehome, rearOuter, quarter2D);
      if (rearFrame) fixedSideMeshes.push(rearFrame);

      // Beltline weatherstrip ribbon under the quarter window + C-divider blackout on modern/00s
      if (quarter2D) {
        const qMaxZ = Math.max(...quarter2D.map(([z]) => z));
        const qMinZ = Math.min(...quarter2D.map(([z]) => z));
        const rearStrip = clipPolygonByBounds(rearOuter, [zAtLeast(qMinZ - 0.02), ...beltTrimBounds]);
        const rearStripMesh = buildSideFrameMesh(side, layout, tumblehome, rearStrip, null, TRIM_NORMAL_OFFSET);
        if (rearStripMesh) {
          if (isClassicEra(layout.era)) fixedBrightTrimMeshes.push(rearStripMesh);
          else fixedPillarTrimMeshes.push(rearStripMesh);
        }
        if (useChromeBelt && !isClassicEra(layout.era)) {
          const chromeSpear = clipPolygonByBounds(rearOuter, [
            zAtLeast(qMinZ - 0.02),
            aboveBeltline(layout, beltFrontY - 0.022, beltRise),
            belowBeltline(layout, beltFrontY - 0.011, beltRise),
          ]);
          const spearMesh = buildSideFrameMesh(side, layout, tumblehome, chromeSpear, null, TRIM_NORMAL_OFFSET + 0.0012);
          if (spearMesh) fixedBrightTrimMeshes.push(spearMesh);
        }
        if (useBlackoutPillars && layout.zDoorsRear - qMaxZ > 0.008) {
          const cDivPoly = clipPolygonByBounds(rearOuter, [
            zAtLeast(qMaxZ - 0.002),
            zAtMost(layout.zDoorsRear),
            aboveBeltline(layout, beltFrontY - 0.008, beltRise),
            ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: 0.018, cPillar: 0.08 * layout.pillarScale }),
          ]);
          const cDivMesh = buildSideFrameMesh(side, layout, tumblehome, cDivPoly, null, TRIM_NORMAL_OFFSET);
          if (cDivMesh) fixedPillarTrimMeshes.push(cDivMesh);
        }
      }
    }

    // Front A-pillar sail ahead of the front door: watertight painted A-pillar + sleek gloss-black mirror gusset
    const firstDoorFront = layout.doors.find((door) => door.side === side && door.row === 'front')?.zFront ?? layout.zCowl;
    if (!isOpenCockpit && firstDoorFront < layout.zCowl - 0.01) {
      const sailOuter = buildSideSpanOuter(layout, firstDoorFront, layout.zCowl, cabinUnique);
      const sailFrame = buildSideFrameMesh(side, layout, tumblehome, sailOuter, null);
      if (sailFrame) fixedSideMeshes.push(sailFrame);
      const sailGusset = clipPolygonByBounds(sailOuter, [
        zAtLeast(firstDoorFront + 0.004),
        aboveBeltline(layout, beltFrontY - 0.02, beltRise),
        ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: roofFrameInset, cPillar: 0.08 * layout.pillarScale }),
      ]);
      const sailGussetMesh = buildSideFrameMesh(side, layout, tumblehome, sailGusset, null, TRIM_NORMAL_OFFSET);
      if (sailGussetMesh) fixedPillarTrimMeshes.push(sailGussetMesh);
    }
  }

  // ---- Fixed greenhouse roof & continuous cant-rails (adapts for convertible, targa, and open-cockpit) ----
  // The removable panel ends where the arch begins: right behind the front seat backs (docs: ground.car.md §4.6).
  const targaOpenRearZ = targaArchZ(layout) + TARGA_ARCH_HALF_WIDTH;
  const targaOpenFrontZ = layout.zRoofFront - 0.04;
  const greenhouseGroups = buildStationLoftGroups({
    stations: cabinStations,
    uScaleMeters: 2,
    classify: (s, i) => {
      const zMid = ((cabinStations[s]?.z ?? 0) + (cabinStations[s + 1]?.z ?? 0)) / 2;
      if (i === 0) return null;
      if (isOpenCockpit) return null;
      if (roofType === 'convertible-open' && zMid < layout.zRoofFront - 0.02) return null;
      if (isTarga && zMid > targaOpenRearZ && zMid < targaOpenFrontZ) return null;
      if (i >= windshieldFrom && onWindshield(zMid)) return null;
      if (hasHatch && i >= flatTop && zMid < layout.zRoofRear - 1e-6) return null;
      if (!hasHatch && i >= flatTop + rearGlassInset && onRearGlass(zMid)) return null;
      return 'body';
    },
  });
  const roofLoft = greenhouseGroups.get('body');
  const greenhouseParts = [...(roofLoft ? [roofLoft] : []), ...fixedSideMeshes];
  if (greenhouseParts.length > 0) {
    const greenhouse = mergeMeshes(greenhouseParts);
    parts.push({ partId: 'body.greenhouse', label: 'Cabine', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint-upper', material: materials.upper, mesh: greenhouse });
    weldable.add('body.greenhouse');
    parts.push({ partId: 'interior.headliner', label: 'Forro interno', ownerModule: OWNER, tags: ['interior'], materialSlot: 'interior', material: materials.inner, mesh: buildInnerShell(greenhouse, INNER_SHELL) });
  }
  if (fixedPillarTrimMeshes.length > 0) {
    parts.push({
      partId: 'body.greenhouse-trim', label: 'Friso de janela', ownerModule: OWNER, tags: ['body', 'trim'],
      materialSlot: 'pillar-trim', material: materials.pillarTrim, mesh: mergeMeshes(fixedPillarTrimMeshes),
    });
  }
  if (fixedBrightTrimMeshes.length > 0) {
    parts.push({
      partId: 'body.greenhouse-bright-trim', label: 'Friso cromado de janela', ownerModule: OWNER, tags: ['body', 'trim'],
      materialSlot: 'bright-trim', material: materials.brightTrim, mesh: mergeMeshes(fixedBrightTrimMeshes),
    });
  }

  const addPanel = (
    group: string,
    label: string,
    skins: readonly PanelSkin[],
    origin: VectorTuple,
    tags: readonly string[],
    extraTrim?: MeshData | null,
    extraBrightTrim?: MeshData | null,
  ): void => {
    groupOrigins.set(group, origin);
    skins.forEach((skin, index) => {
      const partId = `${group}.skin${index === 0 ? '' : `-${index}`}`;
      parts.push({
        partId, label, ownerModule: OWNER, tags: ['body', ...tags], materialSlot: skin.slot, material: skin.material,
        mesh: relativeToOrigin(skin.mesh, origin), position: origin, attachGroup: group,
      });
      if (!skin.flat) weldable.add(partId);
    });
    if (extraTrim) {
      parts.push({
        partId: `${group}.pillar-trim`, label: `${label} (acabamento de coluna)`, ownerModule: OWNER, tags: ['body', 'trim', ...tags],
        materialSlot: 'pillar-trim', material: materials.pillarTrim,
        mesh: relativeToOrigin(extraTrim, origin), position: origin, attachGroup: group,
      });
    }
    if (extraBrightTrim) {
      parts.push({
        partId: `${group}.bright-trim`, label: `${label} (friso cromado)`, ownerModule: OWNER, tags: ['body', 'trim', ...tags],
        materialSlot: 'bright-trim', material: materials.brightTrim,
        mesh: relativeToOrigin(extraBrightTrim, origin), position: origin, attachGroup: group,
      });
    }
    // The offset drops the faces it flips (tight corners), which leaves their vertices unused.
    const inner = compactUnusedVertices(mergeMeshes(skins.map((skin) => buildInnerShell(skin.mesh, INNER_SHELL))));
    // A hood or deck lid's inner frame is stamped steel painted with the body; doors and hatches carry a trim panel.
    const paintedInner = skins[0] && (tags.includes('hood') || tags.includes('trunk')) ? skins[0] : null;
    parts.push({
      partId: `${group}.inner`, label: `${label} (lado interno)`, ownerModule: OWNER, tags: [paintedInner ? 'body' : 'interior', ...tags],
      materialSlot: paintedInner ? paintedInner.slot : 'interior', material: paintedInner ? paintedInner.material : materials.inner,
      mesh: relativeToOrigin(inner, origin), position: origin, attachGroup: group,
    });
    // Folded edge between skin and inner shell: without it the open lid shows a see-through slot (FrontSide materials).
    buildPanelRims(skins.map((skin) => skin.mesh), INNER_SHELL).forEach((rim, index) => {
      const skin = skins[index];
      if (!skin || rim.indices.length === 0) return;
      parts.push({
        partId: `${group}.edge${index === 0 ? '' : `-${index}`}`, label: `${label} (borda dobrada)`, ownerModule: OWNER, tags: ['body', ...tags],
        materialSlot: skin.slot, material: skin.material, mesh: relativeToOrigin(rim, origin), position: origin, attachGroup: group,
      });
    });
  };

  // ---- Doors (watertight cant-rail fit, arched DLO windows, frameless on convertibles/targa/open-cockpit) ----
  for (const door of layout.doors) {
    const sides = door.side === 1 ? 'positive' : 'negative';
    const gaps = doorEdgeGaps(layout, door);
    const lowerZs = linspace(door.zRear + gaps.rear, door.zFront - gaps.front, resolution.panelStations);
    const lowerSkin = buildStationLoftGroups({
      stations: panelStations(lowerZs, lowerFor, ix.doorBottom, ix.greenhouseBase, true, false), uScaleMeters: 2, sides,
    }).get('main');

    const frameStart = door.zRear + gaps.rear;
    const frameEnd = Math.min(door.zFront, layout.zCowl) - gaps.front;
    const doorOuter = buildSideSpanOuter(layout, frameStart, frameEnd, cabinUnique);
    const doorWin2D = isOpenRoof
      ? null
      : windowPolygon2D(
          buildSideSpanOuter(layout, frameStart, frameEnd, railSampleZs),
          [zAtLeast(door.zRear + windowGap), zAtMost(door.zFront - windowGap), windowBottomBound, ...doorRailBounds],
          0.12,
        );
    const origin = doorHingeOrigin(layout, door);
    if (doorWin2D) {
      apertures.push({
        id: `window.${door.id}`, role: 'side',
        corners: sidePolygonTo3D(door.side, layout, tumblehome, doorWin2D),
        normal: greenhouseSideNormal(door.side, layout, tumblehome),
        attachGroup: door.id, attachOrigin: origin, darkBacking: false,
      });
    }
    const frameSkin = isOpenRoof || (isTarga && door.row === 'front') ? null : buildSideFrameMesh(door.side, layout, tumblehome, doorOuter, doorWin2D);

    // Beltline weatherstrip ribbon, bright era window spear, & B-pillar / C-divider blackout appliques
    const trimPieces: MeshData[] = [];
    const brightPieces: MeshData[] = [];
    const beltStrip = clipPolygonByBounds(doorOuter, beltTrimBounds);
    const beltMesh = buildSideFrameMesh(door.side, layout, tumblehome, beltStrip, null, TRIM_NORMAL_OFFSET);
    if (beltMesh) {
      if (isClassicEra(layout.era)) brightPieces.push(beltMesh);
      else trimPieces.push(beltMesh);
    }
    if (useChromeBelt && !isClassicEra(layout.era)) {
      const spearPoly = clipPolygonByBounds(doorOuter, [
        aboveBeltline(layout, beltFrontY - 0.022, beltRise),
        belowBeltline(layout, beltFrontY - 0.011, beltRise),
      ]);
      const spearMesh = buildSideFrameMesh(door.side, layout, tumblehome, spearPoly, null, TRIM_NORMAL_OFFSET + 0.0012);
      if (spearMesh) brightPieces.push(spearMesh);
    }

    if (useBlackoutPillars && !isOpenRoof && !(isTarga && door.row === 'front')) {
      const bPillarZ0 = door.row === 'front' ? frameStart : door.zFront - windowGap + 0.002;
      const bPillarZ1 = door.row === 'front' ? door.zRear + windowGap - 0.002 : frameEnd;
      if (bPillarZ1 > bPillarZ0 + 0.006) {
        const bPoly = clipPolygonByBounds(doorOuter, [
          zAtLeast(bPillarZ0),
          zAtMost(bPillarZ1),
          aboveBeltline(layout, beltFrontY - 0.008, beltRise),
          ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: 0.018, cPillar: 0.08 * layout.pillarScale }),
        ]);
        const bMesh = buildSideFrameMesh(door.side, layout, tumblehome, bPoly, null, TRIM_NORMAL_OFFSET);
        if (bMesh) trimPieces.push(bMesh);
      }
      if (door.row === 'rear' && hasQuarterWindow) {
        const rearDivPoly = clipPolygonByBounds(doorOuter, [
          zAtLeast(frameStart),
          zAtMost(door.zRear + windowGap - 0.002),
          aboveBeltline(layout, beltFrontY - 0.008, beltRise),
          ...cantRailInsetBounds(layout, railSampleZs, { aPillar: aPillarInset, roof: 0.018, cPillar: 0.08 * layout.pillarScale }),
        ]);
        const rearDivMesh = buildSideFrameMesh(door.side, layout, tumblehome, rearDivPoly, null, TRIM_NORMAL_OFFSET);
        if (rearDivMesh) trimPieces.push(rearDivMesh);
      }
    }

    const skins: PanelSkin[] = [
      ...(lowerSkin ? [{ mesh: lowerSkin, material: materials.lower, slot: 'paint' }] : []),
      ...(frameSkin ? [{ mesh: frameSkin, material: materials.upper, slot: 'paint-upper' }] : []),
    ];
    const doorTrim = trimPieces.length > 0 ? mergeMeshes(trimPieces) : null;
    const doorBright = brightPieces.length > 0 ? mergeMeshes(brightPieces) : null;
    addPanel(door.id, door.row === 'front' ? 'Porta dianteira' : 'Porta traseira', skins, origin, ['door'], doorTrim, doorBright);
    pivots.push({
      pivot: {
        id: door.id, label: `${door.row === 'front' ? 'Porta dianteira' : 'Porta traseira'} ${door.side === 1 ? 'esquerda' : 'direita'}`, parentPivotId: null,
        kind: 'rotation', role: 'door-hinge', ownerModule: OWNER, origin, axis: [0, -door.side, 0], limits: [0, 68], partIds: [],
      },
      groups: [door.id],
    });
    // Low door sill kick-plate at the bottom of the doorway (leaves cabin unobstructed when doors open).
    const jambX = door.side * (layout.halfWidth - 0.068);
    const w = Math.abs(door.zFront - door.zRear);
    const sillH = 0.09;
    const jambFrame = createSurfaceFrame([jambX, layout.yFloor + sillH * 0.5 + 0.03, (door.zFront + door.zRear) / 2], [door.side, 0, 0], [0, 1, 0]);
    parts.push({
      partId: `interior.jamb.${door.id}`, label: 'Soleira da porta', ownerModule: OWNER, tags: ['interior'], materialSlot: 'jamb', material: materials.jamb,
      mesh: buildExtrudedOutlineMesh({ outline: [[-w / 2, -sillH / 2], [w / 2, -sillH / 2], [w / 2, sillH / 2], [-w / 2, sillH / 2]], frame: jambFrame, depth: 0 }),
    });
  }

  // ---- Recessed dark aperture weatherstrip seals behind door, hood & trunk seams (LOD0 & LOD1) ----
  const apertureSeals: MeshData[] = [];
  if (resolution.panelStations > 3) {
    const sillTopY = layout.yFloor + 0.132;
    const lowerDoorH = Math.max(0.18, layout.yBelt - sillTopY);
    const sealDepth = 0.024;
    for (const side of [1, -1] as const) {
      const frontDoor = layout.doors.find((d) => d.side === side && d.row === 'front');
      if (frontDoor) {
        // Seals sit 1,2 cm behind the narrowest skin of their span (the barrel side tucks in at sill and shoulder).
        const sealX = (z: number): number => minSkinHalfWidth(layout, z, sillTopY, sillTopY + lowerDoorH) - 0.012 - sealDepth / 2;
        const xSkin = sealX(frontDoor.zFront);
        const xMid = sealX(layout.zBPillar);
        const xRear = sealX(layout.zDoorsRear);
        apertureSeals.push(buildBoxMesh([side * xSkin, sillTopY + lowerDoorH * 0.5, frontDoor.zFront], [sealDepth, lowerDoorH, 0.022]));
        apertureSeals.push(buildBoxMesh([side * xMid, sillTopY + lowerDoorH * 0.5, layout.zBPillar], [sealDepth, lowerDoorH, 0.026]));
        const bTopY = sideTopAt(layout, layout.zBPillar) - 0.02;
        if (!isOpenRoof && !isTarga && bTopY > layout.yBelt + 0.08) {
          const bMidY = (layout.yBelt + bTopY) * 0.5;
          const bGlassX = greenhouseSideX(layout, tumblehome, bMidY) - 0.032;
          apertureSeals.push(buildBoxMesh([side * bGlassX, bMidY, layout.zBPillar], [0.022, bTopY - layout.yBelt, 0.024]));
        }
        if (layout.sideDoorCount === 4) {
          apertureSeals.push(buildBoxMesh([side * xRear, sillTopY + lowerDoorH * 0.5, layout.zDoorsRear], [sealDepth, lowerDoorH, 0.022]));
        }
        const doorSpanLen = frontDoor.zFront - layout.zDoorsRear + 0.01;
        const doorMidZ = (frontDoor.zFront + layout.zDoorsRear) * 0.5;
        const sillSealX = Math.min(...[frontDoor.zFront, doorMidZ, layout.zDoorsRear].map((z) => skinHalfWidthAt(layout, z, sillTopY - 0.015))) - 0.024;
        apertureSeals.push(buildBoxMesh([side * sillSealX, sillTopY - 0.004, doorMidZ], [0.024, 0.022, doorSpanLen]));
      }
    }
    // Sloped hood perimeter drip rails strictly tucked UNDER the curved hood-fender shut line (never poking above the hood!).
    const hoodZ0 = layout.zCowl + 0.015;
    const hoodZ1 = layout.zHoodEnd - 0.035;
    if (hoodZ1 > hoodZ0 + 0.1) {
      // Centre the rail on the real shut line (the hood cut-out ends at the greenhouse-base point), so the gap shows the dark jamb.
      const hoodEdgeX = Math.max(0.22, (lowerFor(hoodZ1)[ix.greenhouseBase] as ProfilePoint)[0]);
      // The rail is straight; the body top at its x dips at the front corner (shoulder + plan rounding). Read the
      // real top along the rail and lower the whole rail by its worst overshoot so it never pokes through.
      const railX = hoodEdgeX + 0.014;
      let yRear = skinTopAt(layout, hoodZ0, railX) - 0.034;
      let yFront = skinTopAt(layout, hoodZ1, railX) - 0.038;
      let overshoot = 0;
      for (let k = 0; k <= 8; k += 1) {
        const z = hoodZ0 + ((hoodZ1 - hoodZ0) * k) / 8;
        const lineY = yRear + ((yFront - yRear) * k) / 8;
        overshoot = Math.max(overshoot, lineY - (skinTopAt(layout, z, railX) - 0.02));
      }
      yRear -= overshoot;
      yFront -= overshoot;
      const railOutline: OutlinePoint[] = [
        [-hoodZ1, yFront - 0.014],
        [-hoodZ0, yRear - 0.014],
        [-hoodZ0, yRear],
        [-hoodZ1, yFront],
      ];
      for (const side of [1, -1] as const) {
        const rx = side * hoodEdgeX - 0.014;
        apertureSeals.push(
          buildExtrudedOutlineMesh({
            outline: railOutline,
            frame: createSurfaceFrame([rx, 0, 0], [1, 0, 0], [0, 1, 0]),
            depth: 0.028,
            includeBack: true,
          }),
        );
      }
      apertureSeals.push(buildBoxMesh([0, yFront - 0.008, hoodZ1], [hoodEdgeX * 2, 0.016, 0.026]));
      apertureSeals.push(buildBoxMesh([0, yRear - 0.006, hoodZ0], [hoodEdgeX * 2, 0.016, 0.026]));
    }

    if (hasTrunk) {
      const trunkLen = Math.max(0.18, layout.zCabinRearBase - trunkStart);
      const trunkEdgeX = Math.max(0.22, halfWidthAt(layout, trunkStart, 0) - layout.greenhouseInset - 0.032);
      const flatDeck = layout.trunkLidSlope === 0 && layout.trunkLidCurvature === 0 && layout.fastbackLidDrop === 0;
      for (const side of [1, -1] as const) {
        if (flatDeck) {
          apertureSeals.push(buildBoxMesh([side * trunkEdgeX, layout.yBelt - 0.026, trunkStart + trunkLen / 2], [0.028, 0.016, trunkLen]));
          continue;
        }
        // A tilted or crowned lid (ADR-14): the rail follows the deck, 26 mm under it, instead of staying at the belt.
        const top: OutlinePoint[] = [];
        for (let k = 0; k <= 8; k += 1) {
          const z = trunkStart + (trunkLen * k) / 8;
          top.push([-z, layout.yBelt - deckDropAt(layout, z) - 0.018]);
        }
        const outline = counterClockwise([...top, ...top.map(([u, v]): OutlinePoint => [u, v - 0.016]).reverse()]);
        apertureSeals.push(buildExtrudedOutlineMesh({ outline, frame: createSurfaceFrame([side * trunkEdgeX - 0.014, 0, 0], [1, 0, 0], [0, 1, 0]), depth: 0.028, includeBack: true }));
      }
      apertureSeals.push(buildBoxMesh([0, layout.yBelt - 0.022, layout.zCabinRearBase - 0.015], [trunkEdgeX * 2, 0.016, 0.026]));
    }
    if (hasHatch && !isOpenRoof) {
      // Continuous rear portal EPDM rubber weatherstrip flange along the roof header & C-pillar jambs (no roof, no header: it would hang in the air)
      // It ends at the shut line: further back the hatch slope drops below it and the ends would pierce the paint.
      const headerRearZ = layout.zRoofRear - GAP;
      const headerDepth = 0.022;
      const hdrY = cabinTopAt(layout, headerRearZ) - ROOF_CROWN - 0.022;
      const hdrHalf = Math.max(0.24, greenhouseSideX(layout, tumblehome, hdrY) - layout.roofCornerWidth - 0.012);
      apertureSeals.push(buildBoxMesh([0, hdrY, headerRearZ + headerDepth / 2], [hdrHalf * 2, 0.016, headerDepth]));
    }
  }
  if (apertureSeals.length > 0) {
    parts.push({
      partId: 'interior.aperture-seals', label: 'Vedações e batentes de painéis', ownerModule: OWNER, tags: ['interior'],
      materialSlot: 'jamb', material: materials.jamb, mesh: mergeMeshes(apertureSeals),
    });
  }

  // ---- Hood ----
  const hoodZs = panelZs(layout.zCowl + GAP, layout.zHoodEnd - GAP, resolution.panelStations);
  const hoodSkin = buildStationLoftGroups({ stations: panelStations(hoodZs, lowerFor, ix.greenhouseBase, ix.last, true, false), uScaleMeters: 2 }).get('main');
  if (hoodSkin) {
    const origin: VectorTuple = [0, lowerTopAt(layout, layout.zCowl), layout.zCowl + GAP];
    addPanel('hood', 'Capô', [{ mesh: hoodSkin, material: materials.lower, slot: 'paint' }], origin, ['hood']);
    pivots.push({
      pivot: { id: 'hood', label: 'Capô', parentPivotId: null, kind: 'rotation', role: 'hood-hinge', ownerModule: OWNER, origin, axis: [-1, 0, 0], limits: [0, 58], partIds: [] },
      groups: ['hood'],
    });
  }

  // ---- Front and rear faces (full-height low-sill rear portal for both hatch liftgates and L-shaped sedan trunks) ----
  const toOuterLoop = (points: readonly ProfilePoint[]): Point2[] => {
    const clean = [points[0] as ProfilePoint, ...points.slice(3)];
    return normalizePolygon([...clean, ...clean.slice(1, -1).reverse().map(([x, y]): Point2 => [-x, y])]);
  };
  const flatCap = (polygon: readonly Point2[], z: number, facing: 1 | -1): MeshData => {
    const frame = createSurfaceFrame([0, 0, z], [0, 0, facing], [0, 1, 0]);
    const outline = normalizePolygon(polygon.map(([x, y]): Point2 => [x * facing, y])) as OutlinePoint[];
    return buildExtrudedOutlineMesh({ outline, frame, depth: 0 });
  };
  const noseSection = sectionAt(layout, layout.zNose, 'regular', resolution.arcSegments, resolution.hoodCrownSegments);
  parts.push({ partId: 'body.front-face', label: 'Frente', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.lower, mesh: flatCap(toOuterLoop(noseSection), layout.zNose, 1) });

  const tailSection = sectionAt(layout, layout.zTail, layout.bed ? 'bed-start' : 'regular', resolution.arcSegments, resolution.hoodCrownSegments);
  const tailLoop = layout.bed
    ? normalizePolygon([...tailSection, ...tailSection.slice(1, -1).reverse().map(([x, y]): Point2 => [-x, y])])
    : toOuterLoop(tailSection);
  const tailHalf = halfWidthAt(layout, layout.zTail, layout.archFlare);
  const bumperTop = bumperTopY(layout, -1);
  const splitY = layout.bed ? layout.bed.yFloor : bumperTop + 0.018;
  const lowerFace = normalizePolygon(clipPolygonHalfPlane(tailLoop, 0, -1, splitY));
  const rearFaces: MeshData[] = [flatCap(lowerFace, layout.zTail, -1)];
  const upperFace = clipPolygonHalfPlane(tailLoop, 0, 1, -splitY);
  if (layout.bed) {
    for (const sign of [1, -1]) {
      const railEnd = normalizePolygon(clipPolygonHalfPlane(upperFace, sign, 0, -(tailHalf - bedWallAt(layout, layout.zTail) + 0.001)));
      if (railEnd.length >= 3) rearFaces.push(flatCap(railEnd, layout.zTail, -1));
    }
  } else if (hasHatch || hasTrunk) {
    for (const sign of [1, -1]) {
      const sidePiece = normalizePolygon(clipPolygonHalfPlane(upperFace, sign, 0, -hatchInnerHalfWidth));
      if (sidePiece.length >= 3) rearFaces.push(flatCap(sidePiece, layout.zTail, -1));
    }
  } else if (upperFace.length >= 3) {
    rearFaces.push(flatCap(normalizePolygon(upperFace), layout.zTail, -1));
  }
  parts.push({ partId: 'body.rear-face', label: 'Traseira', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.lower, mesh: mergeMeshes(rearFaces) });

  // Center rear vertical fascia panel shared by L-shaped sedan trunk lids and monolithic hatchback liftgates
  const middleRearPoly = normalizePolygon(
    clipPolygonHalfPlane(clipPolygonHalfPlane(upperFace, 1, 0, hatchInnerHalfWidth - GAP), -1, 0, hatchInnerHalfWidth - GAP),
  );
  const buildRearLowerClosurePanel = (): MeshData | null =>
    middleRearPoly.length >= 3 ? flatCap(middleRearPoly.map(([x, y]): Point2 => [x, Math.max(y, splitY + GAP)]), layout.zTail, -1) : null;

  // ---- Sedan L-shaped trunk lid (continuous horizontal deck + curved tail roll + vertical rear fascia between fixed quarter fenders) ----
  if (hasTrunk) {
    const trunkZs = panelZs(layout.zTail, layout.zCabinRearBase - GAP, Math.max(4, Math.round(resolution.panelStations * 0.8)));
    const trunkDeck = buildStationLoftGroups({ stations: panelStations(trunkZs, lowerFor, ix.greenhouseBase + 1, ix.last, true, false), uScaleMeters: 2 }).get('main');
    const trunkRearPanel = buildRearLowerClosurePanel();
    const trunkSkins: PanelSkin[] = [
      ...(trunkDeck ? [{ mesh: trunkDeck, material: materials.lower, slot: 'paint' }] : []),
      ...(trunkRearPanel ? [{ mesh: trunkRearPanel, material: materials.lower, slot: 'paint', flat: true }] : []),
    ];
    if (trunkSkins.length > 0) {
      const origin: VectorTuple = [0, layout.yBelt, layout.zCabinRearBase - GAP];
      addPanel('trunk', 'Tampa do porta-malas', trunkSkins, origin, ['trunk']);
      pivots.push({
        pivot: { id: 'trunk', label: 'Porta-malas', parentPivotId: null, kind: 'rotation', role: 'trunk-hinge', ownerModule: OWNER, origin, axis: [1, 0, 0], limits: [0, 74], partIds: [] },
        groups: ['trunk'],
      });
    }
  }

  // ---- Monolithic Hatchback / Wagon / SUV Liftgate (continuous roof-to-bumper closure: 4-sided framed upper glass surround + curved beltline tail-roll + lower fascia) ----
  if (hasHatch) {
    const hatchTopZ = Math.max(layout.zCabinRearBase + 0.002, layout.zRoofRear - GAP);
    const hatchStations: LoftStation[] = cabinStations.filter((station) => station.z < hatchTopZ - MIN_STATION_GAP_METERS);
    hatchStations.push({ z: hatchTopZ, points: cabinFor(hatchTopZ) });
    const hatchSkin =
      !isOpenRoof && hatchStations.length >= 2
        ? buildStationLoftGroups({
            stations: hatchStations,
            uScaleMeters: 2,
            classify: (s, i) => {
              const zMid = ((hatchStations[s]?.z ?? 0) + (hatchStations[s + 1]?.z ?? 0)) / 2;
              if (i < flatTop) return null;
              // Keep i === flatTop (solid painted left & right liftgate side pillars!) and cut out only i > flatTop for the rear glass!
              if (onRearGlass(zMid) && i > flatTop) return null;
              return 'main';
            },
          }).get('main')
        : undefined;
    // Seamless curved beltline transition joining the bottom of hatchSkin (zCabinRearBase) straight into the vertical lower panel (zTail) at exact width ±(hatchInnerHalfWidth - GAP).
    const hatchDeck =
      layout.zCabinRearBase - layout.zTail > 0.003
        ? buildStationLoftGroups({
            stations: panelStations(panelZs(layout.zTail, layout.zCabinRearBase, resolution.panelStations > 6 ? 4 : 2), lowerFor, ix.greenhouseBase + 1, ix.last, true, false),
            uScaleMeters: 2,
          }).get('main')
        : undefined;
    const panel = buildRearLowerClosurePanel();
    const upperSkins: PanelSkin[] = hatchSkin ? [{ mesh: hatchSkin, material: materials.upper, slot: 'paint-upper' }] : [];
    const lowerSkins: PanelSkin[] = [
      ...(hatchDeck ? [{ mesh: hatchDeck, material: materials.lower, slot: 'paint' }] : []),
      ...(panel ? [{ mesh: panel, material: materials.lower, slot: 'paint', flat: true }] : []),
    ];
    const roofHinge: VectorTuple = isOpenRoof
      ? [0, layout.yBelt, layout.zCabinRearBase - GAP]
      : [0, cabinTopAt(layout, layout.zRoofRear), layout.zRoofRear];
    const hatchPivot = (id: string, label: string, origin: VectorTuple, axis: VectorTuple, maxDeg: number): { pivot: NamedPivot; groups: string[] } => ({
      pivot: { id, label, parentPivotId: null, kind: 'rotation', role: 'hatch-hinge', ownerModule: OWNER, origin, axis, limits: [0, maxDeg], partIds: [] },
      groups: [id],
    });
    if (layout.hatchStyle === 'split' && upperSkins.length > 0 && lowerSkins.length > 0) {
      // Split tailgate (Range Rover, Suburban): the glass half lifts on the roof, the lower half drops on a hinge at the bumper.
      const lowerHinge: VectorTuple = [0, splitY + GAP, layout.zTail];
      addPanel('hatch', 'Tampa traseira', upperSkins, roofHinge, ['hatch']);
      addPanel('hatch-lower', 'Tampa traseira inferior', lowerSkins, lowerHinge, ['hatch']);
      pivots.push(hatchPivot('hatch', 'Tampa traseira', roofHinge, [1, 0, 0], 82), hatchPivot('hatch-lower', 'Tampa traseira inferior', lowerHinge, [-1, 0, 0], 90));
    } else if (layout.hatchStyle === 'side-swing') {
      // Side-hinged door (vans, Jeep-style SUVs): hinge line along the right rear corner, following the rear's rake up to the roof.
      const skins = [...upperSkins, ...lowerSkins];
      const hingeX = Math.min(-hatchInnerHalfWidth, combineBounds(skins.map((skin) => computeMeshBounds(skin.mesh))).min[0]);
      const bottom: VectorTuple = [hingeX, splitY, layout.zTail];
      const top: VectorTuple = isOpenRoof ? [hingeX, layout.yBelt, layout.zTail] : [hingeX, cabinTopAt(layout, layout.zRoofRear), layout.zRoofRear];
      addPanel('hatch', 'Tampa traseira', skins, bottom, ['hatch']);
      pivots.push(hatchPivot('hatch', 'Tampa traseira', bottom, normalize([top[0] - bottom[0], top[1] - bottom[1], top[2] - bottom[2]]), 95));
    } else {
      addPanel('hatch', 'Tampa traseira', [...upperSkins, ...lowerSkins], roofHinge, ['hatch']);
      pivots.push(hatchPivot('hatch', 'Tampa traseira', roofHinge, [1, 0, 0], 82));
    }
  }

  // ---- Pickup tailgate ----
  if (layout.bed) {
    const inner = tailHalf - bedWallAt(layout, layout.zTail);
    const frame = createSurfaceFrame([0, 0, layout.zTail], [0, 0, -1], [0, 1, 0]);
    const outline: OutlinePoint[] = [[-inner + GAP, layout.bed.yFloor + GAP], [inner - GAP, layout.bed.yFloor + GAP], [inner - GAP, layout.bed.yRail - GAP], [-inner + GAP, layout.bed.yRail - GAP]];
    const gate = buildExtrudedOutlineMesh({ outline, frame, depth: 0.05, backOffset: -0.05, includeBack: true });
    const origin: VectorTuple = [0, layout.bed.yFloor, layout.zTail + 0.025];
    groupOrigins.set('tailgate', origin);
    parts.push({ partId: 'tailgate.skin', label: 'Tampa da caçamba', ownerModule: OWNER, tags: ['body', 'tailgate'], materialSlot: 'paint', material: materials.lower, mesh: relativeToOrigin(gate, origin), position: origin, attachGroup: 'tailgate' });
    pivots.push({
      pivot: { id: 'tailgate', label: 'Tampa da caçamba', parentPivotId: null, kind: 'rotation', role: 'tailgate-hinge', ownerModule: OWNER, origin, axis: [-1, 0, 0], limits: [0, 90], partIds: [] },
      groups: ['tailgate'],
    });
  }

  // ---- Exact crowned 3D windshield & rear window apertures matching the curved roof arch with zero gap ----
  const wsZHighEffective = isOpenCockpit ? wsZLow - (wsZLow - wsZHigh) * 0.36 : wsZHigh;
  const wsLowSec = cabinFor(wsZLow);
  const wsHighSec = cabinFor(wsZHighEffective);
  const wL0 = wsLowSec[flatTop] ?? [0.4, layout.yBelt];
  const wH0 = wsHighSec[flatTop] ?? [0.35, roofRearY];
  const wsNormal = normalize([0, wsZLow - wsZHighEffective, wH0[1] - wL0[1]]);
  // The glass follows the roof crown point for point: its upper edge takes the crown samples of the section at the header,
  // its lower edge those at the cowl, sample k paired with sample k (the curved glass is a strip between the two).
  apertures.push({
    id: 'window.windshield', role: 'windshield', darkBacking: false,
    corners: layout.rearRampDome
      ? apertureLoop(spreadLike(wsLowSec.slice(windshieldFrom), wsHighSec.slice(windshieldFrom)), wsHighSec.slice(windshieldFrom), wsZLow, wsZHighEffective, 1)
      : apertureLoop(wsLowSec.slice(windshieldFrom), wsHighSec.slice(windshieldFrom), wsZLow, wsZHighEffective, 1),
    normal: wsNormal,
  });

  if (hasRearWindow && !isOpenRoof) {
    const rLowSec = cabinFor(rearWinZLow);
    const rHighSec = cabinFor(rearWinZHigh);
    const rL0 = rLowSec[flatTop] ?? [greenhouseSideX(layout, tumblehome, rearLow) - layout.roofCornerWidth, rearLow];
    const rH0 = rHighSec[flatTop] ?? [greenhouseSideX(layout, tumblehome, rearHigh) - layout.roofCornerWidth, rearHigh];
    const rearNormal = normalize([0, rearWinZHigh - rearWinZLow, -(rH0[1] - rL0[1])]);
    // The hatch glass starts inside the painted liftgate pillar (one sample in), as does the domed fastback's small pane;
    // the sedan's reaches the cant-rail arc.
    const rearFrom = flatTop + (hasHatch ? 1 : rearGlassInset);
    apertures.push({
      id: 'window.rear', role: 'rear', darkBacking: false,
      corners: apertureLoop(rLowSec.slice(rearFrom), rHighSec.slice(rearFrom), rearWinZLow, rearWinZHigh, -1),
      normal: rearNormal,
      ...(hasHatch ? { attachGroup: 'hatch', attachOrigin: groupOrigins.get('hatch') ?? [0, 0, 0] } : {}),
    });
  }

  // ---- Sunroof ----
  if (sunroof !== 'none' && roofType === 'hardtop') {
    const { front: rF, rear: rR } = roofFilletRadii(layout);
    const roofLength = layout.zRoofFront - layout.zRoofRear;
    const frontMargin = Math.max(0.16, rF + 0.045);
    const rearMargin = Math.max(0.16, rR + 0.045);
    const front = layout.zRoofFront - frontMargin;
    const maxPanoLen = Math.max(0.24, roofLength - frontMargin - rearMargin);
    const length = sunroof === 'sliding' ? Math.min(0.68, roofLength * 0.42, maxPanoLen) : maxPanoLen;
    const half = greenhouseSideX(layout, tumblehome, layout.yRoof) - layout.roofCornerWidth - (sunroof === 'sliding' ? 0.12 : 0.07);
    const midZ = front - length / 2;
    const apexInside = Math.min(front, Math.max(front - length, layout.zRoofApex));
    const yPeak = Math.max(cabinTopAt(layout, midZ), cabinTopAt(layout, front), cabinTopAt(layout, front - length), cabinTopAt(layout, apexInside));
    const yEnds = Math.min(cabinTopAt(layout, front), cabinTopAt(layout, front - length));
    const y = Math.max(roofSurfaceY + 0.004, yPeak + 0.007);
    // The frame reaches down to the crown at its outer edge (the roof falls away from the centerline there), plus a hair.
    const seatBottom = yEnds - roofCrownDropAt(layout, tumblehome, yEnds, half + 0.006) - 0.004;
    const seatTop = y - 0.004;
    const seatHeight = Math.max(0.01, seatTop - seatBottom);
    const origin: VectorTuple = [0, y, front];
    const seatMesh = buildBoxMesh([0, seatBottom + seatHeight / 2, midZ], [half * 2 + 0.012, seatHeight, length + 0.012]);
    parts.push({
      partId: 'body.sunroof-frame',
      label: 'Moldura do teto solar',
      ownerModule: OWNER,
      tags: ['body', 'trim', 'sunroof'],
      materialSlot: 'trim',
      material: materials.pillarTrim,
      mesh: seatMesh,
    });
    apertures.push({
      id: 'window.sunroof', role: 'canopy', darkBacking: sunroof === 'sliding', normal: [0, 1, 0],
      corners: [[half, y, front - length], [-half, y, front - length], [-half, y, front], [half, y, front]],
      ...(sunroof === 'sliding' ? { attachGroup: 'sunroof', attachOrigin: origin } : {}),
    });
    if (sunroof === 'sliding') {
      groupOrigins.set('sunroof', origin);
      pivots.push({
        pivot: { id: 'sunroof', label: 'Teto solar', parentPivotId: null, kind: 'translation', role: 'sunroof-slide', ownerModule: OWNER, origin, axis: [0, 0, -1], limits: [0, Math.max(0.1, length * 0.75)], partIds: [] },
        groups: ['sunroof'],
      });
    }
  }

  const weldedParts = weldSeamNormals(parts, {
    includes: (partId) => weldable.has(partId),
    maxDistanceMeters: SEAM_WELD_DISTANCE_METERS,
    maxAngleRadians: SEAM_WELD_MAX_ANGLE_RADIANS,
  });
  return { parts: weldedParts, pivots, apertures, groupOrigins, hatchInnerHalfWidth };
}

/**
 * Moves the cowl samples of a half section (outermost first, centre last) along their own line so each sits at the
 * fraction of the width its header partner does: the cowl's corner arc is millimetres wide, and its crowded samples
 * fold the glass frame around the windshield's lower corners.
 */
function spreadLike(low: readonly ProfilePoint[], high: readonly ProfilePoint[]): ProfilePoint[] {
  const lowWidth = low[0]?.[0] ?? 0;
  const highWidth = Math.max(1e-6, high[0]?.[0] ?? 0);
  return high.map(([highX]): ProfilePoint => {
    const x = (highX / highWidth) * lowWidth;
    const k = Math.max(0, low.findIndex(([lowX]) => lowX <= x) - 1);
    const [x0, y0] = low[k] ?? [x, 0];
    const [x1, y1] = low[k + 1] ?? [x0, y0];
    return [x, x0 === x1 ? y0 : y0 + ((x - x0) / (x1 - x0)) * (y1 - y0)];
  });
}
