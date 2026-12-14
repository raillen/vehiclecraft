// Parameter schema. Extends PropCraft's ParameterDefinition (same fields and semantics) with:
// - `owner`: the layer that declares the key (`base`, a capability module id, or a family id);
// - the `part` kind: a choice of vehicle part rendered as a card grid, never as a dropdown.
// See docs/decisoes/adr-01-parametros-em-camadas.md.
import type { ParameterRecord, ParameterValue, PhysicsProvenanceLabel } from './contract';

export type { PhysicsProvenanceLabel };

export type ParameterKind = 'float' | 'int' | 'enum' | 'bool' | 'color' | 'part';

export type ParameterGroupId =
  | 'universal'
  | 'dimensions'
  | 'body'
  | 'wheels'
  | 'lights'
  | 'glazing'
  | 'powertrain'
  | 'chassis'
  | 'details'
  | 'materials'
  | 'wear'
  | 'export';

export type ParameterImpact = 'geometry' | 'material' | 'both' | 'metadata';

export type RandomPolicy = 'fixed' | 'uniform' | 'triangular' | 'weighted';

export interface ParameterChoice {
  readonly value: string;
  readonly label: string;
  readonly weight?: number;
  /** Choice is only valid when this holds (e.g. 4 doors only for sedans); cards show it disabled otherwise. */
  readonly availableWhen?: ParameterCondition;
  /** Shown on a disabled card and in the validation message. */
  readonly unavailableHint?: string;
}

/** Archetype-driven randomization (ADR-10): ranges and weights may depend on values drawn earlier. */
export interface NumericRandomRange {
  readonly min: number;
  readonly max: number;
  readonly mode: number;
}

/** Built-in SVG fallback icons for part cards (src/ui/part-icons.ts). */
export type PartIconId =
  | 'body-rounded'
  | 'body-wedge'
  | 'body-boxy'
  | 'body-formula'
  | 'body-vintage'
  | 'rear-upright'
  | 'rear-sloped'
  | 'rear-kamm'
  | 'rear-fastback'
  | 'body-domed'
  | 'era-60s'
  | 'fender-integrated'
  | 'fender-pontoon'
  | 'hatch-liftgate'
  | 'hatch-side'
  | 'hatch-split'
  | 'doors-3'
  | 'doors-5'
  | 'rim-steel'
  | 'rim-hubcap'
  | 'rim-five'
  | 'rim-multi'
  | 'rim-mesh'
  | 'rim-split'
  | 'rim-deep'
  | 'rim-turbofan'
  | 'rim-wire'
  | 'rim-eight'
  | 'tread-street'
  | 'tread-terrain'
  | 'tread-semislick'
  | 'tread-slick'
  | 'lamp-round'
  | 'lamp-rect'
  | 'lamp-swept'
  | 'lamp-slim'
  | 'lamp-twin'
  | 'lamp-popup'
  | 'tail-vertical'
  | 'tail-bar'
  | 'tail-round'
  | 'tail-wrap'
  | 'tail-block'
  | 'tail-pillar'
  | 'tail-l'
  | 'tail-dual'
  | 'tail-triple'
  | 'tail-tribar'
  | 'tail-slim'
  | 'tail-fullbar'
  | 'grille-slot'
  | 'grille-mesh'
  | 'grille-closed'
  | 'grille-bar'
  | 'grille-kidney'
  | 'grille-vintage'
  | 'bumper-body'
  | 'bumper-black'
  | 'bumper-chrome'
  | 'bumper-tuner'
  | 'bumper-vintage'
  | 'spoiler-none'
  | 'spoiler-lip'
  | 'spoiler-wing'
  | 'spoiler-ducktail'
  | 'spoiler-gt'
  | 'spoiler-formula'
  | 'frame-rubber'
  | 'frame-chrome'
  | 'frame-body'
  | 'frame-flush'
  | 'power-combustion'
  | 'power-hybrid'
  | 'power-electric'
  | 'exhaust-single'
  | 'exhaust-dual'
  | 'exhaust-center'
  | 'exhaust-quad'
  | 'exhaust-jdm'
  | 'palette'
  | 'style-hatch'
  | 'style-sedan'
  | 'style-wagon'
  | 'style-suv'
  | 'style-pickup'
  | 'roof-hardtop'
  | 'roof-convertible'
  | 'roof-soft'
  | 'roof-targa'
  | 'roof-cockpit'
  | 'doors-2'
  | 'doors-4'
  | 'era-80s'
  | 'era-90s'
  | 'era-00s'
  | 'era-modern'
  | 'finish-gloss'
  | 'finish-metallic'
  | 'finish-pearl'
  | 'finish-satin'
  | 'finish-matte'
  | 'finish-chrome'
  | 'finish-chameleon'
  | 'wrap-none'
  | 'wrap-stripes'
  | 'wrap-side'
  | 'wrap-two-tone'
  | 'wrap-fade'
  | 'wrap-carbon'
  | 'wrap-camo'
  | 'sunroof-none'
  | 'sunroof-sliding'
  | 'sunroof-panoramic'
  | 'hood-stock'
  | 'hood-dome'
  | 'hood-scoop'
  | 'hood-vented'
  | 'hood-carbon'
  | 'skirt-none'
  | 'skirt-sport'
  | 'skirt-tuner'
  | 'skirt-aero'
  | 'cladding-none'
  | 'cladding-rocker'
  | 'cladding-full'
  | 'molding-era'
  | 'molding-none'
  | 'molding-chrome'
  | 'molding-black'
  | 'molding-sport'
  | 'mirror-classic'
  | 'mirror-aero'
  | 'handle-pull'
  | 'handle-flush'
  | 'drl-none'
  | 'drl-strip'
  | 'drl-ring'
  | 'drl-eyebrow'
  | 'drl-fourpoint'
  | 'drl-bar'
  | 'line-smooth'
  | 'line-crease'
  | 'line-sculpted'
  | 'line-channel'
  | 'seat-bucket'
  | 'seat-bench'
  | 'seat-sport'
  | 'upholstery-fabric'
  | 'upholstery-leather'
  | 'upholstery-vinyl'
  | 'structure-unibody'
  | 'structure-frame'
  | 'structure-space-frame'
  | 'structure-carbon'
  | 'structure-skateboard'
  | 'engine-front'
  | 'engine-front-mid'
  | 'engine-mid'
  | 'engine-rear'
  | 'drive-front'
  | 'drive-rear'
  | 'drive-all'
  | 'suspension-macpherson'
  | 'suspension-double-wishbone'
  | 'suspension-multi-link'
  | 'suspension-solid-axle'
  | 'suspension-torsion-beam'
  | 'travel-sport'
  | 'travel-hatch-sedan'
  | 'travel-suv'
  | 'travel-pickup'
  | 'output-economy'
  | 'output-standard'
  | 'output-performance'
  | 'output-high-performance'
  | 'output-work'
  | 'gearing-short'
  | 'gearing-medium'
  | 'engine-layout-i3'
  | 'engine-layout-i4'
  | 'engine-layout-i6'
  | 'engine-layout-boxer-4'
  | 'engine-layout-boxer-6'
  | 'engine-layout-v6'
  | 'engine-layout-v8-cross-plane'
  | 'engine-layout-v8-flat-plane'
  | 'engine-layout-v10'
  | 'engine-layout-v12'
  | 'engine-layout-rotary-2'
  | 'gearing-long';

export interface PartChoice extends ParameterChoice {
  readonly description: string;
  readonly icon: PartIconId;
}

export type ParameterCondition = (parameters: ParameterRecord) => boolean;

export interface ParameterDefinitionBase<TValue extends ParameterValue> {
  /** Namespaced key: `<namespace>.<name>`; the namespace belongs to `owner`. */
  readonly key: string;
  readonly type: ParameterKind;
  readonly owner: string;
  readonly label: string;
  readonly description: string;
  readonly unit?: string;
  readonly defaultValue: TValue;
  readonly group: ParameterGroupId;
  readonly visibleWhen?: ParameterCondition;
  readonly affects: ParameterImpact;
  readonly randomPolicy: RandomPolicy;
  /** Sub-seed component used by randomization: always `<owner>:<component>`. */
  readonly subSeedComponent: string;
  /** Lower values are drawn first (archetype keys such as body style and era use negative values). */
  readonly randomOrder?: number;
}

export interface NumericParameterDefinition extends ParameterDefinitionBase<number> {
  readonly type: 'float' | 'int';
  readonly min: number;
  readonly max: number;
  readonly step: number;
  /** Coherent random range given values drawn earlier; clamped to [min, max]. */
  readonly randomRangeWhen?: (parameters: ParameterRecord) => NumericRandomRange;
}

export interface EnumParameterDefinition extends ParameterDefinitionBase<string> {
  readonly type: 'enum';
  readonly choices: readonly ParameterChoice[];
  readonly randomWeightsWhen?: (parameters: ParameterRecord) => Readonly<Record<string, number>>;
}

export interface BoolParameterDefinition extends ParameterDefinitionBase<boolean> {
  readonly type: 'bool';
  readonly trueWeight?: number;
  /** Like a choice's rule: the option can only be on when this holds (e.g. no light bar with pop-up headlamps). */
  readonly availableWhen?: ParameterCondition;
  /** Shown beside the disabled switch and in the validation message. */
  readonly unavailableHint?: string;
}

export interface ColorParameterDefinition extends ParameterDefinitionBase<string> {
  readonly type: 'color';
  readonly palette: readonly string[];
}

/** A part choice shown as a card grid with thumbnail (or SVG fallback icon). */
export interface PartParameterDefinition extends ParameterDefinitionBase<string> {
  readonly type: 'part';
  readonly choices: readonly PartChoice[];
  /** Part tags rendered in the card thumbnail (AssetPart.tags). */
  readonly previewTags: readonly string[];
  readonly previewView: 'front' | 'rear' | 'side' | 'three-quarter' | 'wheel';
  readonly randomWeightsWhen?: (parameters: ParameterRecord) => Readonly<Record<string, number>>;
}

export type ParameterDefinition =
  | NumericParameterDefinition
  | EnumParameterDefinition
  | BoolParameterDefinition
  | ColorParameterDefinition
  | PartParameterDefinition;

export type ChoiceParameterDefinition = EnumParameterDefinition | PartParameterDefinition;

export interface ParameterGroupMeta {
  readonly id: ParameterGroupId;
  readonly label: string;
}

export const PARAMETER_GROUPS: readonly ParameterGroupMeta[] = [
  { id: 'universal', label: 'Escala Universal' },
  { id: 'dimensions', label: 'Dimensões e Proporções' },
  { id: 'body', label: 'Carroceria e Aerodinâmica' },
  { id: 'wheels', label: 'Rodas, Aros e Pneus' },
  { id: 'lights', label: 'Faróis e Iluminação' },
  { id: 'glazing', label: 'Vidros e Molduras' },
  { id: 'powertrain', label: 'Motorização e Escapamentos' },
  { id: 'chassis', label: 'Chassi e Suspensão' },
  { id: 'details', label: 'Cabine, Assentos e Acabamentos' },
  { id: 'materials', label: 'Pintura e Adesivos' },
  { id: 'wear', label: 'Envelhecimento e Clima' },
  { id: 'export', label: 'Pivô e Eixos' },
] as const;

/** Keys of `ground.car` whose slider carries a recommended band that depends on the body style (the module cannot know it: ADR-01). */
export type RecommendedRangeKey = 'chassis.massTrimPercent' | 'suspension.rideFrequencyHertz' | 'suspension.dampingRatio';

export interface RecommendedRange {
  readonly min: number;
  readonly max: number;
  /** Portuguese name of the style the band was taken from, e.g. "Cupê esportivo". */
  readonly label: string;
  readonly provenance: PhysicsProvenanceLabel;
  /** Where the band comes from: the mass class table of the family, or a design table per style. */
  readonly source: 'CAR_MASS_CLASSES' | 'design-range';
}

export function namespaceOf(key: string): string {
  const dot = key.indexOf('.');
  return dot < 0 ? '' : key.slice(0, dot);
}

export function isParameterVisible(definition: ParameterDefinition, parameters: ParameterRecord): boolean {
  return definition.visibleWhen ? definition.visibleWhen(parameters) : true;
}

export function isChoiceDefinition(definition: ParameterDefinition): definition is ChoiceParameterDefinition {
  return definition.type === 'enum' || definition.type === 'part';
}

/** Typed readers used by generators: parameters are validated before generation. */
export function readNumber(parameters: ParameterRecord, key: string): number {
  const value = parameters[key];
  if (typeof value !== 'number') throw new Error(`Parameter "${key}" is not a number.`);
  return value;
}

export function readString(parameters: ParameterRecord, key: string): string {
  const value = parameters[key];
  if (typeof value !== 'string') throw new Error(`Parameter "${key}" is not a string.`);
  return value;
}

export function readBoolean(parameters: ParameterRecord, key: string): boolean {
  const value = parameters[key];
  if (typeof value !== 'boolean') throw new Error(`Parameter "${key}" is not a boolean.`);
  return value;
}

export function isChoiceAvailable(choice: ParameterChoice, parameters: ParameterRecord): boolean {
  return choice.availableWhen ? choice.availableWhen(parameters) : true;
}

/** Whether an on/off option can be switched on with these parameters (off is always possible). */
export function isToggleAvailable(definition: BoolParameterDefinition, parameters: ParameterRecord): boolean {
  return definition.availableWhen ? definition.availableWhen(parameters) : true;
}
