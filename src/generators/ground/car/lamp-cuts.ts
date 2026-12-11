// Flush lamps and the grille open the body shells along their outlines as the parts are added (prism cut, ADR-08 keeps
// the loft itself boolean-free). The module's deep housing closes each opening from behind.
import { readString } from '../../../model/assets/parameter-schema';
import type { CarLayout } from '../../../model/families/ground/car';
import { lampOpenings } from '../../modules/lights';
import type { AddPartInput, AssemblyBuilder } from '../../shared/assembly';
import type { BuildContext } from '../../shared/build-context';
import { cutMeshWithPrism, type PrismCut } from '../../shared/mesh-cut';
import type { ShellMesh } from '../../shared/surface-probe';
import { computeFascia, grilleOpenings } from './details';
import type { CarSockets } from './sockets';

/** Fixed body shells a flush lamp can sit in (movable panels never carry lamps). */
// Every opening also clears what lies inside it: the hood (pop-up pockets open its front corners, like the cutouts
// of a real FD hood), its inner shell and seals, and the engine bay behind a lamp housing.
const LAMP_CUT_PARTS: ReadonlySet<string> = new Set(['body.lower', 'body.front-face', 'body.rear-face', 'body.bumpers', 'hood.skin', 'hood.inner', 'hood.edge', 'interior.aperture-seals', 'interior.bays']);
/**
 * What the rear bar's opening cuts: the lid it crosses (skins and their inner shell), the cargo shells behind it. The corner
 * lamps' openings never reach the lid, and the bar's never reaches the fixed body.
 */
const LID_CUT_PARTS = (partId: string): boolean => partId.startsWith('hatch.') || partId.startsWith('hatch-lower.') || partId.startsWith('trunk.') || partId === 'interior.bays' || partId === 'interior.aperture-seals';

/** A body opening and the parts it may cut (the default set is `LAMP_CUT_PARTS`). */
interface LampCut extends PrismCut {
  readonly parts?: (partId: string) => boolean;
}

/** Skins the surface probe reads (the bumper stands proud of them and would make a lens jump onto it). */
const SHELL_PARTS: ReadonlySet<string> = new Set(['body.lower', 'body.front-face', 'body.rear-face', 'hood.skin']);

export interface PartSink {
  /** The only way a part reaches the assembly: cut along the lamp and grille openings, shells remembered. */
  readonly add: (part: AddPartInput) => void;
  /** Uncut body shells, kept so modules can probe the body's curvature (surface-probe.ts). */
  readonly bodyShells: readonly ShellMesh[];
}

export function createPartSink(context: BuildContext, layout: CarLayout, sockets: CarSockets, assembly: AssemblyBuilder): PartSink {
  // Every flush accessory (lamps, grille) declares its opening; the body shells are cut along all of them.
  const grilleOpening = grilleOpenings(layout, computeFascia(layout), readString(context.parameters, 'car.grilleStyle'));
  const lampCuts: LampCut[] = [
    ...sockets.lamps.flatMap((socket) =>
      lampOpenings(context, socket, sockets.lamps).flatMap(({ frame, outlines, wMin, wMax }) =>
        outlines.map((outline): LampCut => ({ frame, outline, wMin, wMax, ...(socket.role === 'tail-bar' ? { parts: LID_CUT_PARTS } : {}) })),
      ),
    ),
    ...grilleOpening.outlines.map((outline): LampCut => ({ frame: grilleOpening.frame, outline, wMin: -0.06, wMax: 0.06 })),
  ];
  const cutForLamps = (part: AddPartInput): AddPartInput => {
    const cuts = lampCuts.filter((cut) => (cut.parts ? cut.parts(part.partId) : LAMP_CUT_PARTS.has(part.partId)));
    if (cuts.length === 0) return part;
    const [px, py, pz] = part.position ?? [0, 0, 0];
    const mesh = cuts.reduce(
      (current, cut) => cutMeshWithPrism(current, { ...cut, frame: { ...cut.frame, origin: [cut.frame.origin[0] - px, cut.frame.origin[1] - py, cut.frame.origin[2] - pz] } }),
      part.mesh,
    );
    return { ...part, mesh };
  };
  const bodyShells: ShellMesh[] = [];
  const add = (part: AddPartInput): void => {
    if (SHELL_PARTS.has(part.partId)) bodyShells.push({ mesh: part.mesh, position: part.position ?? [0, 0, 0] });
    assembly.addPart(cutForLamps(part));
  };
  return { add, bodyShells };
}
