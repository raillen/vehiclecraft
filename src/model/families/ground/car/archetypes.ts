// Archetype tables for coherent randomization of ground.car (docs/decisoes/adr-10-aleatoriedade-coerente.md).
// Body style fixes the proportions (references in docs/vehicles/families/ground.car.md §2 and
// docs/research/vehicle-references.md); era fixes the styling vocabulary. Values drawn earlier
// (body style, era, length, rim) shape the ranges and weights of everything drawn later.
import type { ParameterRecord } from '../../../assets/contract';
import type { NumericRandomRange } from '../../../assets/parameter-schema';

export type CarBodyStyle = 'hatch' | 'sedan' | 'wagon' | 'suv' | 'pickup';
export type CarEra = 'sixties' | 'eighties' | 'nineties' | 'two-thousands' | 'modern';

const styleOf = (p: ParameterRecord): CarBodyStyle => (typeof p['car.bodyStyle'] === 'string' ? p['car.bodyStyle'] : 'hatch') as CarBodyStyle;
/** The 60s share the 80s trim vocabulary (chrome belt strips, thin bumpers, slatted grille, amber gauges). */
export const isClassicEra = (era: CarEra): boolean => era === 'sixties' || era === 'eighties';

const eraOf = (p: ParameterRecord): CarEra => (typeof p['car.era'] === 'string' ? p['car.era'] : 'nineties') as CarEra;
const num = (p: ParameterRecord, key: string, fallback: number): number => (typeof p[key] === 'number' ? (p[key] as number) : fallback);
// The 60s sit one step before the 80s so the existing eras keep their wheel sizes.
const ERA_INDEX: Readonly<Record<CarEra, number>> = { sixties: -1, eighties: 0, nineties: 1, 'two-thousands': 2, modern: 3 };

interface Range3 {
  readonly min: number;
  readonly mode: number;
  readonly max: number;
}
const r = (min: number, mode: number, max: number): Range3 => ({ min, mode, max });

/**
 * Proportion envelopes per body style (meters / ratios). Wheelbase/length and overhang bands follow the 28 real
 * anchors of docs/research/dossie-pesquisa.md Apêndice C.5 (Golf 61,5 %, GR Yaris 64,1 %, Tahoe 57,4 %, F-150 62,8 %).
 * `dashToAxle` is the windshield base behind the front axle: cowl at ~26–31 % (hatch) / 30–36 % (sedan) of the length.
 */
export const BODY_STYLE_ARCHETYPES: Readonly<
  Record<CarBodyStyle, { length: Range3; wheelbaseRatio: Range3; height: Range3; width: Range3; clearance: Range3; frontOverhang: Range3; dashToAxle: Range3 }>
> = {
  hatch: { length: r(3.6, 3.95, 4.3), wheelbaseRatio: r(0.61, 0.63, 0.65), height: r(1.4, 1.46, 1.55), width: r(1.58, 1.7, 1.8), clearance: r(0.12, 0.145, 0.18), frontOverhang: r(0.47, 0.54, 0.6), dashToAxle: r(0.24, 0.32, 0.42) },
  sedan: { length: r(4.2, 4.55, 4.9), wheelbaseRatio: r(0.58, 0.595, 0.61), height: r(1.38, 1.44, 1.5), width: r(1.65, 1.77, 1.85), clearance: r(0.12, 0.14, 0.16), frontOverhang: r(0.42, 0.46, 0.5), dashToAxle: r(0.3, 0.4, 0.5) },
  wagon: { length: r(4.2, 4.5, 4.8), wheelbaseRatio: r(0.57, 0.59, 0.62), height: r(1.42, 1.48, 1.56), width: r(1.65, 1.77, 1.85), clearance: r(0.12, 0.145, 0.17), frontOverhang: r(0.42, 0.47, 0.52), dashToAxle: r(0.3, 0.38, 0.48) },
  suv: { length: r(4.1, 4.45, 4.8), wheelbaseRatio: r(0.57, 0.59, 0.61), height: r(1.58, 1.68, 1.8), width: r(1.75, 1.83, 1.9), clearance: r(0.18, 0.2, 0.24), frontOverhang: r(0.47, 0.51, 0.55), dashToAxle: r(0.26, 0.34, 0.44) },
  pickup: { length: r(4.4, 4.8, 5.2), wheelbaseRatio: r(0.57, 0.6, 0.63), height: r(1.55, 1.72, 1.82), width: r(1.7, 1.83, 1.9), clearance: r(0.19, 0.21, 0.25), frontOverhang: r(0.42, 0.45, 0.5), dashToAxle: r(0.3, 0.4, 0.5) },
};

/** Styling envelopes per era. */
const ERA_RANGES: Readonly<Record<CarEra, { rake: Range3; belt: Range3; tumblehome: Range3; rim: Range3 }>> = {
  sixties: { rake: r(40, 46, 52), belt: r(0.52, 0.56, 0.6), tumblehome: r(0.08, 0.12, 0.16), rim: r(10, 14, 15) },
  eighties: { rake: r(46, 51, 55), belt: r(0.54, 0.58, 0.62), tumblehome: r(0.03, 0.06, 0.1), rim: r(12, 13, 14) },
  nineties: { rake: r(55, 58, 62), belt: r(0.57, 0.61, 0.64), tumblehome: r(0.07, 0.11, 0.15), rim: r(13, 14, 16) },
  'two-thousands': { rake: r(55, 59, 63), belt: r(0.6, 0.63, 0.66), tumblehome: r(0.09, 0.13, 0.17), rim: r(14, 16, 17) },
  modern: { rake: r(60, 63, 68), belt: r(0.62, 0.66, 0.7), tumblehome: r(0.1, 0.15, 0.22), rim: r(16, 17, 19) },
};

const toRange = (range: Range3): NumericRandomRange => ({ min: range.min, max: range.max, mode: range.mode });

export const archetypeRange = {
  length: (p: ParameterRecord): NumericRandomRange => toRange(BODY_STYLE_ARCHETYPES[styleOf(p)].length),
  height: (p: ParameterRecord): NumericRandomRange => toRange(BODY_STYLE_ARCHETYPES[styleOf(p)].height),
  width: (p: ParameterRecord): NumericRandomRange => {
    const base = BODY_STYLE_ARCHETYPES[styleOf(p)].width;
    const lengthShare = (num(p, 'car.lengthMeters', 4) - 3.6) / 1.6;
    return { min: base.min, max: base.max, mode: base.min + (base.max - base.min) * Math.min(1, Math.max(0, lengthShare + 0.2)) };
  },
  wheelbase: (p: ParameterRecord): NumericRandomRange => {
    const ratio = BODY_STYLE_ARCHETYPES[styleOf(p)].wheelbaseRatio;
    const length = num(p, 'car.lengthMeters', 4);
    return { min: length * ratio.min, max: length * ratio.max, mode: length * ratio.mode };
  },
  clearance: (p: ParameterRecord): NumericRandomRange => toRange(BODY_STYLE_ARCHETYPES[styleOf(p)].clearance),
  frontOverhang: (p: ParameterRecord): NumericRandomRange => toRange(BODY_STYLE_ARCHETYPES[styleOf(p)].frontOverhang),
  dashToAxle: (p: ParameterRecord): NumericRandomRange => toRange(BODY_STYLE_ARCHETYPES[styleOf(p)].dashToAxle),
  rake: (p: ParameterRecord): NumericRandomRange => {
    const rake = ERA_RANGES[eraOf(p)].rake;
    const upright = styleOf(p) === 'pickup' || styleOf(p) === 'suv' ? 4 : 0;
    return { min: rake.min - upright, max: rake.max - upright, mode: rake.mode - upright };
  },
  belt: (p: ParameterRecord): NumericRandomRange => toRange(ERA_RANGES[eraOf(p)].belt),
  tumblehome: (p: ParameterRecord): NumericRandomRange => toRange(ERA_RANGES[eraOf(p)].tumblehome),
  /** Rim grows with era, with SUVs/pickups and with long cars. */
  rim: (p: ParameterRecord): NumericRandomRange => {
    const rim = ERA_RANGES[eraOf(p)].rim;
    const bump = (styleOf(p) === 'suv' || styleOf(p) === 'pickup' ? 1 : 0) + (num(p, 'car.lengthMeters', 4) > 4.45 ? 1 : 0);
    return { min: rim.min + bump, max: rim.max + bump, mode: rim.mode + bump };
  },
  /** Section width ≈ 12.5 mm per rim inch (155/70 R13 … 235/40 R19), +15 mm for SUVs and pickups. */
  tireWidth: (p: ParameterRecord): NumericRandomRange => {
    const mode = 12.5 * num(p, 'wheels.rimDiameterInches', 14) + (styleOf(p) === 'suv' || styleOf(p) === 'pickup' ? 15 : 0);
    return { min: mode - 15, max: mode + 15, mode };
  },
  /** Aspect chosen so the overall diameter hits the class target (ISO tire code relation). */
  aspect: (p: ParameterRecord): NumericRandomRange => {
    const tall = styleOf(p) === 'suv' || styleOf(p) === 'pickup' ? 0.1 : styleOf(p) === 'hatch' ? 0 : 0.02;
    const diameter = 0.57 + 0.02 * ERA_INDEX[eraOf(p)] + tall;
    const rimMm = num(p, 'wheels.rimDiameterInches', 14) * 25.4;
    const mode = ((diameter * 1000 - rimMm) / (2 * num(p, 'wheels.tireWidthMm', 175))) * 100;
    return { min: mode - 5, max: mode + 5, mode };
  },
};

type WeightTable = Readonly<Record<string, number>>;

const byEra = (table: Readonly<Record<CarEra, WeightTable>>) => (p: ParameterRecord): WeightTable => table[eraOf(p)];
const byStyle = (table: Readonly<Record<CarBodyStyle, WeightTable>>) => (p: ParameterRecord): WeightTable => table[styleOf(p)];

const TAILLAMP_BY_ERA: Readonly<Record<CarEra, WeightTable>> = {
  sixties: { round: 3, 'vertical-strip': 1.5, 'horizontal-bar': 1, 'dual-round': 1, 'triple-round': 0.6, 'tricolor-block': 0.3, wraparound: 0.3, pillar: 0.5, 'tri-bar': 0.2, 'l-cell': 0, 'slim-strip': 0, 'full-bar': 0 },
  eighties: { 'vertical-strip': 2, 'horizontal-bar': 2, wraparound: 1, round: 1, 'tricolor-block': 3, pillar: 0.8, 'tri-bar': 0.3, 'dual-round': 0.5, 'triple-round': 0.4, 'l-cell': 0, 'slim-strip': 0, 'full-bar': 0 },
  nineties: { 'vertical-strip': 2.5, wraparound: 1.5, 'horizontal-bar': 1, round: 0.3, 'tricolor-block': 1, pillar: 1, 'tri-bar': 0.2, 'dual-round': 0.8, 'triple-round': 0.5, 'l-cell': 0.2, 'slim-strip': 0.2, 'full-bar': 0 },
  'two-thousands': { wraparound: 2.5, 'vertical-strip': 1.5, 'horizontal-bar': 1, round: 0.5, 'tricolor-block': 0.2, pillar: 1, 'tri-bar': 0.2, 'dual-round': 0.4, 'triple-round': 0.3, 'l-cell': 1.2, 'slim-strip': 1, 'full-bar': 0.3 },
  modern: { 'horizontal-bar': 3, wraparound: 2, 'vertical-strip': 1, round: 0.1, 'tricolor-block': 0, pillar: 1.2, 'tri-bar': 0.1, 'dual-round': 0.1, 'triple-round': 0.05, 'l-cell': 2, 'slim-strip': 2.5, 'full-bar': 2.5 },
};

/** Multipliers over the era table; a missing shape keeps its weight, 0 removes it (what the body cannot carry). */
const TAILLAMP_BY_BODY: Readonly<Record<CarBodyStyle, WeightTable>> = {
  hatch: { 'tricolor-block': 1.2, 'l-cell': 1.5, pillar: 0.6 },
  sedan: { 'horizontal-bar': 1.3, wraparound: 1.2, pillar: 0.2, 'tri-bar': 1.5, 'dual-round': 1.3, 'triple-round': 1.3, 'full-bar': 1.3, 'l-cell': 0.8 },
  wagon: { pillar: 3, 'vertical-strip': 1.2, 'full-bar': 0.8, 'dual-round': 0.3, 'triple-round': 0.3, 'tri-bar': 0.3 },
  suv: { pillar: 2.5, 'full-bar': 1.2, round: 0.2, 'dual-round': 0.2, 'triple-round': 0.2, 'tri-bar': 0.3 },
  pickup: { 'tricolor-block': 0, 'l-cell': 0, 'dual-round': 0, 'triple-round': 0, 'tri-bar': 0, 'full-bar': 0, pillar: 4, 'vertical-strip': 1.5, 'horizontal-bar': 0.5, wraparound: 0.3, round: 0.1 },
};

export const archetypeWeights = {
  era: (): WeightTable => ({ eighties: 1, nineties: 1.3, 'two-thousands': 1.2, modern: 1.5 }),
  doorCount: byStyle({
    hatch: { '3': 1, '5': 2.5 },
    sedan: { '2': 0.6, '4': 3 },
    wagon: { '3': 0.2, '5': 3 },
    suv: { '3': 0.4, '5': 3 },
    pickup: { '2': 1.5, '4': 1.5 },
  }),
  rearShape: byStyle({
    hatch: { upright: 2, sloped: 2, kammback: 1 },
    sedan: { upright: 2, sloped: 1 },
    wagon: { upright: 3, sloped: 1 },
    suv: { upright: 2, sloped: 1.5, kammback: 1 },
    pickup: { upright: 1 },
  }),
  nose: byEra({
  sixties: { rounded: 3, boxy: 1, wedge: 0.2, 'aero-formula': 0, 'vintage-brass': 0 },
    eighties: { boxy: 4, wedge: 2, rounded: 0.5, 'aero-formula': 0, 'vintage-brass': 0 },
    nineties: { rounded: 3, wedge: 2, boxy: 1, 'aero-formula': 0, 'vintage-brass': 0 },
    'two-thousands': { rounded: 3, wedge: 1.5, boxy: 0.3, 'aero-formula': 0, 'vintage-brass': 0 },
    modern: { wedge: 2, rounded: 3, boxy: 0.6, 'aero-formula': 0, 'vintage-brass': 0 },
  }),
  grille: byEra({
  sixties: { bar: 3, slot: 2, mesh: 0.3, 'twin-kidney': 0.3, closed: 0.3, 'vintage-vertical': 0.3 },
    eighties: { slot: 3, bar: 1.5, mesh: 0.5, 'twin-kidney': 0.4, closed: 0.05, 'vintage-vertical': 0 },
    nineties: { slot: 2.5, mesh: 1, bar: 0.6, 'twin-kidney': 0.5, closed: 0.2, 'vintage-vertical': 0 },
    'two-thousands': { mesh: 2, slot: 1.5, bar: 1, 'twin-kidney': 0.7, closed: 0.3, 'vintage-vertical': 0 },
    modern: { mesh: 2.5, closed: 1, bar: 1, 'twin-kidney': 0.8, slot: 0.5, 'vintage-vertical': 0 },
  }),
  bumper: byEra({
  sixties: { chrome: 4, 'vintage-bar': 0.5, 'black-plastic': 0.1, 'body-color': 0.05, 'tuner-splitter': 0 },
    eighties: { 'black-plastic': 2, chrome: 2, 'body-color': 0.2, 'tuner-splitter': 0.1, 'vintage-bar': 0 },
    nineties: { 'body-color': 2, 'black-plastic': 1.5, 'tuner-splitter': 0.4, chrome: 0.1, 'vintage-bar': 0 },
    'two-thousands': { 'body-color': 3, 'tuner-splitter': 0.7, 'black-plastic': 0.6, chrome: 0.05, 'vintage-bar': 0 },
    modern: { 'body-color': 3, 'tuner-splitter': 0.9, 'black-plastic': 0.8, chrome: 0.02, 'vintage-bar': 0 },
  }),
  headlamp: byEra({
  sixties: { round: 4, 'twin-round': 1.5, rectangular: 0.3, popup: 0, swept: 0, 'slim-led': 0 },
    eighties: { rectangular: 3, round: 2, 'twin-round': 1.5, popup: 0.8, swept: 0.2, 'slim-led': 0 },
    nineties: { rectangular: 2, swept: 2, popup: 0.7, round: 0.5, 'twin-round': 0.3, 'slim-led': 0 },
    'two-thousands': { swept: 3, rectangular: 1, 'twin-round': 0.6, 'slim-led': 0.4, round: 0.2, popup: 0 },
    modern: { 'slim-led': 3, swept: 2, rectangular: 0.3, round: 0.2, 'twin-round': 0.1, popup: 0 },
  }),
  /**
   * Taillamp style by era, scaled by the body: the 80s tricolor block, the 90s pillar and round pairs of coupes, the 2000s L cells
   * and the modern thin strips and full-width bars (docs/research/lanternas.md). A pickup bed only holds a tall narrow unit.
   */
  taillamp: (p: ParameterRecord): WeightTable => {
    const era = TAILLAMP_BY_ERA[eraOf(p)];
    const body = TAILLAMP_BY_BODY[styleOf(p)];
    return Object.fromEntries(Object.entries(era).map(([shape, weight]) => [shape, weight * (body[shape] ?? 1)]));
  },
  drl: byEra({
  sixties: { none: 1, strip: 0, ring: 0 },
    eighties: { none: 1, strip: 0, ring: 0 },
    nineties: { none: 1, strip: 0.05, ring: 0 },
    'two-thousands': { none: 2, strip: 1, ring: 1 },
    modern: { strip: 3, ring: 2, none: 0.3 },
  }),
  rimStyle: byEra({
  sixties: { 'steel-hubcap': 3, 'steel-plain': 2, 'wire-classic': 1, 'deep-dish': 0.6, mesh: 0.2, 'five-spoke': 0.2, 'multi-spoke': 0.1, 'split-spoke': 0, 'aero-turbofan': 0 },
    eighties: { 'steel-hubcap': 3, 'steel-plain': 2, mesh: 1.2, 'deep-dish': 0.8, 'aero-turbofan': 0.6, 'multi-spoke': 1, 'five-spoke': 0.5, 'split-spoke': 0.2, 'wire-classic': 0.2 },
    nineties: { 'steel-hubcap': 2, 'five-spoke': 2, 'multi-spoke': 1, 'deep-dish': 0.8, 'split-spoke': 0.6, 'steel-plain': 1, mesh: 0.5, 'aero-turbofan': 0.3, 'wire-classic': 0.05 },
    'two-thousands': { 'five-spoke': 3, 'multi-spoke': 2, 'split-spoke': 1.5, 'deep-dish': 1, mesh: 1, 'steel-hubcap': 1, 'steel-plain': 0.3, 'aero-turbofan': 0.2, 'wire-classic': 0 },
    modern: { 'multi-spoke': 2.5, 'split-spoke': 2.5, 'five-spoke': 2, 'aero-turbofan': 1, mesh: 1, 'deep-dish': 0.6, 'steel-hubcap': 0.3, 'steel-plain': 0.2, 'wire-classic': 0 },
  }),
  finish: byEra({
  sixties: { gloss: 5, metallic: 1, pearl: 0, satin: 0, matte: 0.1, chrome: 0, chameleon: 0 },
    eighties: { gloss: 4, metallic: 2, pearl: 0.2, satin: 0, matte: 0.1, chrome: 0, chameleon: 0 },
    nineties: { gloss: 3, metallic: 3, pearl: 0.6, satin: 0.1, matte: 0.1, chrome: 0, chameleon: 0.05 },
    'two-thousands': { metallic: 3, gloss: 2, pearl: 1, satin: 0.3, matte: 0.3, chrome: 0.05, chameleon: 0.1 },
    modern: { metallic: 3, gloss: 2, pearl: 1.5, satin: 0.8, matte: 0.6, chrome: 0.1, chameleon: 0.15 },
  }),
  sunroof: byEra({
  sixties: { none: 5, sliding: 0.5, panoramic: 0 },
    eighties: { none: 4, sliding: 1, panoramic: 0 },
    nineties: { none: 4, sliding: 1, panoramic: 0.05 },
    'two-thousands': { none: 3, sliding: 1, panoramic: 0.5 },
    modern: { none: 2, sliding: 1, panoramic: 1.5 },
  }),
  mirrorStyle: byEra({
  sixties: { classic: 4, aero: 0 },
    eighties: { classic: 3, aero: 0.2 },
    nineties: { classic: 1, aero: 1 },
    'two-thousands': { aero: 3, classic: 0.3 },
    modern: { aero: 3, classic: 0.1 },
  }),
  handleStyle: byEra({
  sixties: { pull: 4, flush: 0 },
    eighties: { pull: 3, flush: 0.2 },
    nineties: { pull: 3, flush: 0.5 },
    'two-thousands': { pull: 3, flush: 0.5 },
    modern: { pull: 1.5, flush: 2 },
  }),
  characterLine: byEra({
  sixties: { smooth: 3, crease: 0.8, sculpted: 0.1, channel: 0 },
    eighties: { smooth: 2, crease: 1.5, sculpted: 0.4, channel: 0.2 },
    nineties: { smooth: 3, crease: 0.8, sculpted: 0.4, channel: 0.2 },
    'two-thousands': { smooth: 1.5, crease: 1.5, sculpted: 1, channel: 0.4 },
    modern: { crease: 2.5, sculpted: 2, channel: 0.7, smooth: 0.8 },
  }),
  cladding: byStyle({
    hatch: { none: 4, rocker: 0.6, full: 0.3 },
    sedan: { none: 5, rocker: 0.4, full: 0 },
    wagon: { none: 3, rocker: 0.6, full: 0.5 },
    suv: { none: 0.5, rocker: 1, full: 3 },
    pickup: { none: 1, rocker: 1, full: 2 },
  }),
};
