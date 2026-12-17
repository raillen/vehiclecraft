// 3D hollow-framed grilles with angled louvers and layered emblem.
import { mergeMeshes, translateMesh } from '../../../../core/geometry/mesh-math';
import type { MeshData, VectorTuple } from '../../../../model/assets/contract';
import type { CarLayout } from '../../../../model/families/ground/car';
import {
  buildBoxMesh,
  buildExtrudedOutlineMesh,
  createSurfaceFrame,
  ellipseOutline,
  roundedRectOutline,
  type OutlinePoint,
  type SurfaceFrame,
} from '../../../shared/panel';
import { counterClockwise, requireSolidKernel, solidToFrameMesh, withSolidScope } from '../../../shared/solid';
import { buildHollowFrameSweep } from './shared';
import type { FasciaLayout } from './fascia';
import { isClassicEra } from '../../../../model/families/ground/car/archetypes';

export interface GrilleMeshes {
  readonly frame: MeshData;
  readonly insert: MeshData;
  readonly bar: MeshData | null;
  readonly emblem: MeshData;
  /** True when the insert has real through-holes (honeycomb): it then needs the dark radiator `backing` behind it. */
  readonly insertHasHoles: boolean;
  readonly backing: MeshData | null;
}

interface HoneycombCell {
  /** Circumradius of each hexagonal hole. */
  readonly holeRadius: number;
  /** Plastic left between two neighbouring holes. */
  readonly wall: number;
}

/** ~3 cm holes with 4 mm walls; only LOD 0 cuts them (LOD 1 and 2 keep the textured plate, see ground.car §orçamento). */
const HONEYCOMB_CELL: HoneycombCell = { holeRadius: 0.0145, wall: 0.004 };
/** Clipper tolerance: drops the hairline slivers a hexagon leaves when the rim cuts it almost at a corner. */
const HONEYCOMB_SIMPLIFY_TOLERANCE = 0.0003;

/** Uncut plastic kept around the honeycomb so no hole breaks through the insert's edge. */
const HONEYCOMB_RIM = 0.006;
/** How far behind the grille the dark radiator face sits, so the holes show depth instead of the empty engine bay. */
const RADIATOR_SETBACK = 0.055;

/** Flat-top hexagon contours tiling the outline's bounding box (columns 1.5 R apart, odd columns shifted half a row). */
function hexagonGrid(outline: readonly OutlinePoint[], cell: HoneycombCell): [number, number][][] {
  const pitchRadius = cell.holeRadius + cell.wall / Math.sqrt(3);
  const columnStep = pitchRadius * 1.5;
  const rowStep = pitchRadius * Math.sqrt(3);
  const us = outline.map(([u]) => u);
  const vs = outline.map(([, v]) => v);
  const [minU, maxU, minV, maxV] = [Math.min(...us), Math.max(...us), Math.min(...vs), Math.max(...vs)];
  const hexagons: [number, number][][] = [];
  const columns = Math.ceil((maxU - minU) / columnStep) + 2;
  const rows = Math.ceil((maxV - minV) / rowStep) + 2;
  for (let column = 0; column < columns; column += 1) {
    const centerU = minU - pitchRadius + column * columnStep;
    const shift = column % 2 === 0 ? 0 : rowStep / 2;
    for (let row = 0; row < rows; row += 1) {
      const centerV = minV - pitchRadius + shift + row * rowStep;
      hexagons.push(
        Array.from({ length: 6 }, (_, corner): [number, number] => {
          const angle = (Math.PI / 3) * corner;
          return [centerU + cell.holeRadius * Math.cos(angle), centerV + cell.holeRadius * Math.sin(angle)];
        }),
      );
    }
  }
  return hexagons;
}

/** Honeycomb insert (ADR-35): the plate minus a hexagon grid clipped HONEYCOMB_RIM inside its outline, extruded along the frame normal. */
function buildHoneycombInsert(outline: readonly OutlinePoint[], frame: SurfaceFrame, depth: number, backOffset: number): MeshData {
  const kernel = requireSolidKernel();
  return withSolidScope((own) => {
    const plate = own(new kernel.CrossSection([counterClockwise(outline)]));
    const inside = own(plate.offset(-HONEYCOMB_RIM, 'Miter'));
    const holes = own(new kernel.CrossSection(hexagonGrid(outline, HONEYCOMB_CELL)));
    const clippedHoles = own(holes.intersect(inside));
    const section = own(own(plate.subtract(clippedHoles)).simplify(HONEYCOMB_SIMPLIFY_TOLERANCE));
    const solid = own(own(kernel.Manifold.extrude(section, depth)).translate(0, 0, backOffset));
    return solidToFrameMesh(solid, frame);
  });
}

/** Era-tuned grille silhouette: classic rectangular (80s), rounded oval/trapezoid (90s), hexagonal shield (00s/modern). */
function grilleOutline(layout: CarLayout, width: number, height: number, inset = 0): OutlinePoint[] {
  const hw = Math.max(0.03, width / 2 - inset);
  const hh = Math.max(0.02, height / 2 - inset);
  if (isClassicEra(layout.era)) {
    return roundedRectOutline(hw * 2, hh * 2, Math.min(0.01, hh * 0.18), 1);
  }
  if (layout.era === 'nineties') {
    return roundedRectOutline(hw * 2, hh * 1.92, Math.min(0.024, hh * 0.42), 2);
  }
  const topW = hw;
  const botW = hw * (layout.era === 'modern' ? 0.82 : 0.88);
  const midY = hh * (layout.era === 'modern' ? 0.22 : 0.12);
  return [
    [-botW, -hh],
    [botW, -hh],
    [topW, midY],
    [topW * 0.93, hh],
    [-topW * 0.93, hh],
    [-topW, midY],
  ];
}

/** How far the grille sits back into its body opening (only the surround's lip stays proud, ~6–8 mm). */
const GRILLE_RECESS = 0.016;

/**
 * How far the grille's surround overshoots its box: era lips are up to 8 mm; twin kidneys have no inset and are 4 % taller,
 * so their 18 mm surround stands out. The room under a light bar is measured from the box top minus this.
 */
function grilleLipAllowance(style: string): number {
  return style === 'twin-kidney' ? 0.028 : 0.01;
}

/** Grille size and height, shared by the grille builder and the body opening it sits in. */
function grilleBox(layout: CarLayout, fascia: FasciaLayout, style: string): { readonly width: number; readonly height: number; readonly cy: number } {
  const widthScale = layout.era === 'modern' ? 2.12 : isClassicEra(layout.era) ? 2.02 : 2.04;
  // Never wider than the space reserved between the headlamps (the surround adds ~2 cm around it).
  const width = Math.min(fascia.grilleHalfWidth * (style === 'vintage-vertical' ? 1.35 : widthScale), fascia.grilleHalfWidth * 2);
  // The grille lives in the lamp band: it never reaches down into the bumper or over the plate, nor up into the light bar.
  const top = fascia.grilleTopY - (fascia.lightBar ? grilleLipAllowance(style) : 0);
  const band = Math.max(0.05, top - fascia.grilleBottomY);
  const height = Math.min(
    band,
    Math.max(0.08, fascia.lampMaxHeight * (style === 'vintage-vertical' ? 1.28 : layout.era === 'modern' ? 1.02 : 0.92)),
  );
  const wanted = fascia.lampCenterY - (style === 'vintage-vertical' ? 0.016 : layout.era === 'modern' ? 0.008 : 0);
  return { width, height, cy: Math.min(top - height / 2, Math.max(fascia.grilleBottomY + height / 2, wanted)) };
}

/** Inner outline of the tall vintage grille: 10 cm at least, 4 cm when a light bar leaves less room. */
function vintageInnerOutline(fascia: FasciaLayout, width: number, height: number): OutlinePoint[] {
  const inner = Math.max(fascia.lightBar ? 0.04 : 0.1, height - 0.02);
  return roundedRectOutline(Math.max(0.12, width - 0.02), inner, Math.min(0.022, inner * 0.4), 2);
}

/**
 * Body openings for the grille (front plane at the nose, u = x, v = y): the family cuts them so the grille sits in
 * the fascia instead of standing on it. The surround hides the cut edge.
 */
export function grilleOpenings(layout: CarLayout, fascia: FasciaLayout, style: string): { readonly frame: SurfaceFrame; readonly outlines: OutlinePoint[][] } {
  const { width, height, cy } = grilleBox(layout, fascia, style);
  const frame = createSurfaceFrame([0, cy, layout.zNose], [0, 0, 1], [0, 1, 0]);
  if (style === 'twin-kidney') {
    const kidneyW = Math.max(0.12, width * 0.43);
    const kidneyH = height * 1.04;
    const kidneyGap = Math.max(0.028, width * 0.045);
    const kidney = roundedRectOutline(kidneyW, kidneyH, Math.min(0.026, kidneyH * 0.32), 2);
    return { frame, outlines: [1, -1].map((side) => kidney.map(([u, v]): OutlinePoint => [u + side * (kidneyW * 0.5 + kidneyGap), v])) };
  }
  const inner =
    style === 'vintage-vertical'
      ? vintageInnerOutline(fascia, width, height)
      : grilleOutline(layout, width, height, 0.012);
  return { frame, outlines: [inner] };
}

export function buildGrille(layout: CarLayout, fascia: FasciaLayout, style: string, lod: 0 | 1 | 2 = 0): GrilleMeshes {
  const { width, height, cy } = grilleBox(layout, fascia, style);
  const center: VectorTuple = [0, cy, layout.zNose];
  const frame = createSurfaceFrame(center, [0, 0, 1], [0, 1, 0]);
  const surroundProfile: readonly (readonly [number, number])[] =
    layout.era === 'modern'
      ? [[-0.006, 0], [0.016, 0.003], [0.018, 0.016], [0.01, 0.024], [-0.004, 0.022], [-0.008, 0.008]]
      : [[-0.005, 0], [0.013, 0.002], [0.014, 0.014], [0.008, 0.02], [-0.005, 0.018]];

  let frameMesh: MeshData;
  let insert: MeshData;
  let backing: MeshData | null = null;
  const barPieces: MeshData[] = [];

  if (style === 'twin-kidney') {
    // Twin sculpted sporty kidney grilles flanking a central nose divider
    const kidneyW = Math.max(0.12, width * 0.43);
    const kidneyH = height * 1.04;
    const kidneyGap = Math.max(0.028, width * 0.045);
    const kidneyFrames: MeshData[] = [];
    const kidneyInserts: MeshData[] = [];
    for (const side of [1, -1] as const) {
      const kx = side * (kidneyW * 0.5 + kidneyGap);
      const kCenter: VectorTuple = [kx, cy, layout.zNose];
      const kOutline = roundedRectOutline(kidneyW, kidneyH, Math.min(0.026, kidneyH * 0.32), lod === 2 ? 1 : 2);
      const kFrame = createSurfaceFrame(kCenter, [0, 0, 1], [0, 1, 0]);
      kidneyFrames.push(
        lod < 2
          ? buildHollowFrameSweep(kOutline, kCenter, [0, 0, 1], surroundProfile)
          : buildExtrudedOutlineMesh({ outline: kOutline, frame: kFrame, depth: 0.014 }),
      );
      kidneyInserts.push(buildExtrudedOutlineMesh({ outline: kOutline, frame: kFrame, depth: 0.005, backOffset: 0.002 }));
      const vSlats = lod === 2 ? 3 : 5;
      for (let i = 0; i < vSlats; i += 1) {
        const frac = ((i + 1) / (vSlats + 1) - 0.5) * 0.78;
        barPieces.push(buildBoxMesh([kx + frac * kidneyW, cy, layout.zNose + 0.012], [0.007, kidneyH * 0.84, 0.014]));
      }
    }
    frameMesh = mergeMeshes(kidneyFrames);
    insert = mergeMeshes(kidneyInserts);
  } else {
    const inner =
      style === 'vintage-vertical'
        ? vintageInnerOutline(fascia, width, height)
        : grilleOutline(layout, width, height, 0.012);
    frameMesh =
      lod < 2
        ? buildHollowFrameSweep(inner, center, [0, 0, 1], surroundProfile)
        : buildExtrudedOutlineMesh({ outline: grilleOutline(layout, width, height, 0), frame, depth: 0.014 });
    insert =
      style === 'mesh' && lod === 0
        ? buildHoneycombInsert(inner, frame, 0.01, -0.002)
        : buildExtrudedOutlineMesh({
            outline: inner,
            frame,
            depth: style === 'closed' ? 0.016 : 0.005,
            backOffset: style === 'closed' ? 0.004 : 0.002,
          });
    if (style === 'mesh' && lod === 0) {
      backing = buildExtrudedOutlineMesh({ outline: inner, frame, depth: 0.004, backOffset: -RADIATOR_SETBACK });
    }
  }

  // Layered automotive emblem medallion (outer beveled ring + crisp center bar)
  // Under a light bar the twin-kidney emblem cannot ride above the inserts: it shrinks to fit the bridge between them.
  const barBridge = fascia.lightBar !== null && style === 'twin-kidney';
  const badgeR = Math.min(0.036, height * 0.34, barBridge ? 0.024 : Infinity);
  const emblemY = style === 'twin-kidney' && !barBridge ? cy + height * 0.58 : cy + height * 0.04;
  const emblemCenter: VectorTuple = [0, emblemY, layout.zNose + 0.021];
  const emblemBarFrame = createSurfaceFrame([0, emblemY, layout.zNose + 0.022], [0, 0, 1], [0, 1, 0]);
  const emblemCore = buildExtrudedOutlineMesh({ outline: roundedRectOutline(badgeR * 1.55, badgeR * 0.36, 0.003, 1), frame: emblemBarFrame, depth: 0.006 });
  const emblem =
    lod === 0
      ? mergeMeshes([
          buildHollowFrameSweep(
            ellipseOutline(badgeR * 1.9, badgeR * 1.7, 12),
            emblemCenter,
            [0, 0, 1],
            [[-0.003, 0], [0.005, 0.001], [0.005, 0.007], [0, 0.009], [-0.004, 0.007]],
          ),
          emblemCore,
        ])
      : mergeMeshes([
          buildExtrudedOutlineMesh({ outline: ellipseOutline(badgeR * 1.9, badgeR * 1.7, 8), frame: createSurfaceFrame(emblemCenter, [0, 0, 1], [0, 1, 0]), depth: 0.006 }),
          emblemCore,
        ]);

  if (style === 'slot') {
    const slatCount = isClassicEra(layout.era) ? 5 : 4;
    const slatSection: OutlinePoint[] = [[-0.009, -0.0035], [0.011, -0.0015], [0.01, 0.0035], [-0.009, 0.0025]];
    for (let i = 0; i < slatCount; i += 1) {
      const t = ((i + 1) / (slatCount + 1) - 0.5) * 0.78;
      const slatW = width * (0.9 - Math.abs(t) * 0.14);
      const sf = createSurfaceFrame([-slatW / 2, cy + t * height, layout.zNose + 0.014], [1, 0, 0], [0, 1, 0]);
      barPieces.push(buildExtrudedOutlineMesh({ outline: slatSection, frame: sf, depth: slatW, includeBack: true }));
    }
    for (const frac of [-0.28, 0.28]) {
      barPieces.push(buildBoxMesh([width * frac, cy, layout.zNose + 0.01], [0.008, height * 0.86, 0.012]));
    }
  } else if (style === 'vintage-vertical') {
    const vCount = lod === 2 ? 5 : 9;
    for (let i = 0; i < vCount; i += 1) {
      const frac = ((i + 1) / (vCount + 1) - 0.5) * 0.84;
      barPieces.push(buildBoxMesh([width * frac, cy, layout.zNose + 0.013], [0.007, height * 0.88, 0.014]));
    }
  } else if (style === 'bar') {
    // The bright bar stays on the flat grille panel: it must not run over the headlamps (lamp inner edge = grille + 3,5 cm).
    const wingW = Math.min(width + fascia.lampMaxWidth * 0.45, 2 * (fascia.grilleHalfWidth + 0.02));
    const wingProfile: OutlinePoint[] = [[-0.006, -0.009], [0.012, -0.006], [0.014, 0.005], [-0.006, 0.009]];
    const wf = createSurfaceFrame([-wingW / 2, cy + height * 0.04, layout.zNose + 0.016], [1, 0, 0], [0, 1, 0]);
    barPieces.push(buildExtrudedOutlineMesh({ outline: wingProfile, frame: wf, depth: wingW, includeBack: true }));
    const lowerWingW = width * 0.86;
    const lwf = createSurfaceFrame([-lowerWingW / 2, cy - height * 0.24, layout.zNose + 0.014], [1, 0, 0], [0, 1, 0]);
    barPieces.push(buildExtrudedOutlineMesh({ outline: [[-0.004, -0.004], [0.009, -0.002], [0.009, 0.003], [-0.004, 0.004]], frame: lwf, depth: lowerWingW, includeBack: true }));
  } else if (style === 'mesh') {
    const wingSpan = width * 0.44;
    for (const side of [1, -1] as const) {
      const wf = createSurfaceFrame([side * (badgeR + wingSpan * 0.48), cy + height * 0.04, layout.zNose + 0.014], [0, 0, 1], [0, 1, 0]);
      const wingOutline: OutlinePoint[] =
        side > 0
          ? [[-wingSpan * 0.48, -0.006], [wingSpan * 0.48, -0.003], [wingSpan * 0.48, 0.004], [-wingSpan * 0.48, 0.007]]
          : [[-wingSpan * 0.48, -0.003], [wingSpan * 0.48, -0.006], [wingSpan * 0.48, 0.007], [-wingSpan * 0.48, 0.004]];
      barPieces.push(buildExtrudedOutlineMesh({ outline: wingOutline, frame: wf, depth: 0.009 }));
    }
  } else if (style === 'closed') {
    const barF = createSurfaceFrame([0, cy + height * 0.36, layout.zNose + 0.018], [0, 0, 1], [0, 1, 0]);
    barPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(width * 0.92, 0.01, 0.004, 1), frame: barF, depth: 0.006 }));
  }

  // Sink the whole grille into its body opening (grilleOpenings).
  const sink = (mesh: MeshData): MeshData => translateMesh(mesh, 0, 0, -GRILLE_RECESS);
  return {
    frame: sink(frameMesh),
    insert: sink(insert),
    bar: barPieces.length > 0 ? sink(mergeMeshes(barPieces)) : null,
    emblem: sink(emblem),
    insertHasHoles: backing !== null,
    backing: backing === null ? null : sink(backing),
  };
}
