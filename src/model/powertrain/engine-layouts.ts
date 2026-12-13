// Engine arrangements of the `powertrain.engineLayout` parameter (docs/vehicles/modules/powertrain.md, "v7"; ADR-22).
// Pure data: it feeds the engine sound today (firing order, which bank each firing exhausts into) and is shaped to feed the
// future 3D engine (cylinder count, disposition, V angle, crankshaft type). Knows no family and no sound code.
// Firing orders and crankshaft types of the road layouts are cross-checked against the engine scripts of
// engine-sim (MIT, `assets/engines/atg-video-2`): 2JZ I6, GM LS V8, Ferrari F136 V8, Lexus LFA V10, even-fire V6.
/** One ignition of the 4-stroke cycle. `cylinder` is the 1-based cylinder (rotor, on the rotary); `bank` is the 0-based exhaust bank. */
export interface FiringEvent {
  readonly cylinder: number;
  readonly bank: number;
  /** Crank angle of the ignition inside the 720° cycle, ascending from 0. */
  readonly angleDegrees: number;
}

export type EngineArrangement = 'inline' | 'boxer' | 'v' | 'rotary';

/**
 * How the crank throws are laid out; the sound and the future 3D crankshaft both read it.
 * `flat-plane`: throws at 0°/180° only. `cross-plane`: 90° apart. `three-plane`: 120° apart. `split-pin`: pins split to even the
 * firing of a 60° V6. `five-plane`: 72° apart (V10). `eccentric`: the rotary's eccentric shaft.
 */
export type CrankshaftType = 'flat-plane' | 'cross-plane' | 'three-plane' | 'split-pin' | 'five-plane' | 'eccentric';

export const ENGINE_LAYOUT_IDS = ['i3', 'i4', 'i6', 'boxer-4', 'boxer-6', 'v6', 'v8-cross-plane', 'v8-flat-plane', 'v10', 'v12', 'rotary-2'] as const;
export type EngineLayoutId = (typeof ENGINE_LAYOUT_IDS)[number];
export const DEFAULT_ENGINE_LAYOUT: EngineLayoutId = 'i4';

export const FOUR_STROKE_CYCLE_DEGREES = 720;
const SECONDS_PER_MINUTE = 60;

export interface EngineLayout {
  readonly id: EngineLayoutId;
  readonly label: string;
  readonly description: string;
  /** Cylinders; the rotors on the rotary. */
  readonly cylinderCount: number;
  readonly arrangement: EngineArrangement;
  /** Banks of cylinders: 1 for an inline or a rotary, 2 for a boxer or a V. */
  readonly bankCount: number;
  /** Angle between the banks: 180 on a boxer, null where there is a single bank. */
  readonly bankAngleDegrees: number | null;
  readonly crankshaftType: CrankshaftType;
  /** Every ignition of the 720° cycle, ascending. The rotary ignites each rotor twice per cycle, a piston engine once. */
  readonly firingEvents: readonly FiringEvent[];
}

/** Builds the events of an even-fire engine from the firing order and the bank of each cylinder. */
const evenFire = (firingOrder: readonly number[], bankOfCylinder: (cylinder: number) => number): readonly FiringEvent[] =>
  firingOrder.map((cylinder, index) => ({
    cylinder,
    bank: bankOfCylinder(cylinder),
    angleDegrees: (index * FOUR_STROKE_CYCLE_DEGREES) / firingOrder.length,
  }));

/** Banks given as the list of cylinders of the second bank; every other cylinder is on the first. */
const secondBankOf = (cylinders: readonly number[]) => (cylinder: number): number => (cylinders.includes(cylinder) ? 1 : 0);
const singleBank = (): number => 0;

// shortcut: the V6 is the 60° even-fire layout of road cars, not the 90° of a current Formula 1 car (nor an odd-fire 90°); swap when a preset needs the split.
export const ENGINE_LAYOUTS: Readonly<Record<EngineLayoutId, EngineLayout>> = {
  i3: {
    id: 'i3', label: 'Três em linha', description: 'Três cilindros em fila: o motor curto dos compactos turbo modernos, com pulso de 240°.',
    cylinderCount: 3, arrangement: 'inline', bankCount: 1, bankAngleDegrees: null, crankshaftType: 'three-plane',
    firingEvents: evenFire([1, 2, 3], singleBank),
  },
  i4: {
    id: 'i4', label: 'Quatro em linha', description: 'Quatro cilindros em fila: o motor da maioria dos carros de passeio.',
    cylinderCount: 4, arrangement: 'inline', bankCount: 1, bankAngleDegrees: null, crankshaftType: 'flat-plane',
    firingEvents: evenFire([1, 3, 4, 2], singleBank),
  },
  i6: {
    id: 'i6', label: 'Seis em linha', description: 'Seis cilindros em fila: macio e equilibrado, de som encorpado (2JZ, RB26, BMW).',
    cylinderCount: 6, arrangement: 'inline', bankCount: 1, bankAngleDegrees: null, crankshaftType: 'three-plane',
    firingEvents: evenFire([1, 5, 3, 6, 2, 4], singleBank),
  },
  'boxer-4': {
    id: 'boxer-4', label: 'Boxer de quatro', description: 'Quatro cilindros opostos, dois de cada lado: o ronco do Fusca e do Subaru.',
    cylinderCount: 4, arrangement: 'boxer', bankCount: 2, bankAngleDegrees: 180, crankshaftType: 'flat-plane',
    firingEvents: evenFire([1, 4, 3, 2], secondBankOf([3, 4])),
  },
  'boxer-6': {
    id: 'boxer-6', label: 'Boxer de seis', description: 'Seis cilindros opostos, três de cada lado: o som rouco e contínuo do Porsche 911.',
    cylinderCount: 6, arrangement: 'boxer', bankCount: 2, bankAngleDegrees: 180, crankshaftType: 'three-plane',
    firingEvents: evenFire([1, 6, 2, 4, 3, 5], secondBankOf([4, 5, 6])),
  },
  v6: {
    id: 'v6', label: 'V6', description: 'Seis cilindros em V de 60°, três por lado, com ignição uniforme a cada 120°.',
    cylinderCount: 6, arrangement: 'v', bankCount: 2, bankAngleDegrees: 60, crankshaftType: 'split-pin',
    firingEvents: evenFire([1, 2, 3, 4, 5, 6], secondBankOf([2, 4, 6])),
  },
  'v8-cross-plane': {
    id: 'v8-cross-plane', label: 'V8 americano', description: 'Oito cilindros em V de 90° com virabrequim em cruz: o ronco grave e irregular dos V8 americanos.',
    cylinderCount: 8, arrangement: 'v', bankCount: 2, bankAngleDegrees: 90, crankshaftType: 'cross-plane',
    firingEvents: evenFire([1, 8, 7, 2, 6, 5, 4, 3], secondBankOf([2, 4, 6, 8])),
  },
  'v8-flat-plane': {
    id: 'v8-flat-plane', label: 'V8 de plano plano', description: 'Oito cilindros em V de 90° com virabrequim plano: o grito agudo e regular dos V8 de corrida.',
    cylinderCount: 8, arrangement: 'v', bankCount: 2, bankAngleDegrees: 90, crankshaftType: 'flat-plane',
    firingEvents: evenFire([1, 5, 3, 7, 4, 8, 2, 6], secondBankOf([5, 6, 7, 8])),
  },
  v10: {
    id: 'v10', label: 'V10', description: 'Dez cilindros em V de 72°, cinco por lado: som agudo e contínuo de superesportivo.',
    cylinderCount: 10, arrangement: 'v', bankCount: 2, bankAngleDegrees: 72, crankshaftType: 'five-plane',
    firingEvents: evenFire([1, 2, 3, 4, 7, 8, 9, 10, 5, 6], secondBankOf([2, 4, 6, 8, 10])),
  },
  v12: {
    id: 'v12', label: 'V12', description: 'Doze cilindros em V de 60°, seis por lado: o som mais suave e agudo, quase uma turbina.',
    cylinderCount: 12, arrangement: 'v', bankCount: 2, bankAngleDegrees: 60, crankshaftType: 'three-plane',
    firingEvents: evenFire([1, 7, 5, 11, 3, 9, 6, 12, 2, 8, 4, 10], secondBankOf([7, 8, 9, 10, 11, 12])),
  },
  'rotary-2': {
    id: 'rotary-2', label: 'Rotativo de dois rotores', description: 'Dois rotores Wankel: quatro pulsos por ciclo e um zumbido agudo, o do Mazda RX-7.',
    cylinderCount: 2, arrangement: 'rotary', bankCount: 1, bankAngleDegrees: null, crankshaftType: 'eccentric',
    firingEvents: evenFire([1, 2, 1, 2], singleBank),
  },
};

export function isEngineLayoutId(value: unknown): value is EngineLayoutId {
  return typeof value === 'string' && (ENGINE_LAYOUT_IDS as readonly string[]).includes(value);
}

/** Crank-angle gap from each ignition to the next, wrapping the last one into the first; sums to the 720° cycle. */
export function firingIntervalsDegrees(layout: EngineLayout): readonly number[] {
  const angles = layout.firingEvents.map((event) => event.angleDegrees);
  const wrapAround = (angles[0] ?? 0) + FOUR_STROKE_CYCLE_DEGREES;
  return angles.map((angle, index) => (angles[index + 1] ?? wrapAround) - angle);
}

/** Ignitions per second at the given crank speed: `rpm / 60 × cylinders / 2` on a 4-stroke piston engine. */
export function ignitionFrequencyHertz(layout: EngineLayout, revolutionsPerMinute: number): number {
  return (layout.firingEvents.length * revolutionsPerMinute) / (2 * SECONDS_PER_MINUTE);
}
