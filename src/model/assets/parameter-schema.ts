// Parameter schema. Extends PropCraft's ParameterDefinition (same fields and semantics) with:
// - `owner`: the layer that declares the key (`base`, a capability module id, or a family id);
// - the `part` kind: a choice of vehicle part rendered as a card grid, never as a dropdown.
// See docs/decisoes/adr-01-parametros-em-camadas.md.
import type { ParameterRecord, ParameterValue } from './contract';

export type ParameterKind = 'float' | 'int' | 'enum' | 'bool' | 'color' | 'part';

export type ParameterGroupId =
  | 'universal'
  | 'dimensions'
  | 'body'
  | 'wheels'
  | 'lights'
  | 'glazing'
  | 'powertrain'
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
}

/** Built-in SVG fallback icons for part cards (src/ui/part-icons.ts). */
export type PartIconId =
  | 'body-rounded'
  | 'body-wedge'
  | 'body-boxy'
  | 'rear-upright'
  | 'rear-sloped'
  | 'rear-kamm'
  | 'doors-3'
  | 'doors-5'
  | 'rim-steel'
  | 'rim-hubcap'
  | 'rim-five'
  | 'rim-multi'
  | 'rim-mesh'
  | 'tread-street'
  | 'tread-terrain'
  | 'tread-slick'
  | 'lamp-round'
  | 'lamp-rect'
  | 'lamp-swept'
  | 'lamp-slim'
  | 'lamp-twin'
  | 'tail-vertical'
  | 'tail-bar'
  | 'tail-round'
  | 'tail-wrap'
  | 'grille-slot'
  | 'grille-mesh'
  | 'grille-closed'
  | 'grille-bar'
  | 'bumper-body'
  | 'bumper-black'
  | 'bumper-chrome'
  | 'spoiler-none'
  | 'spoiler-lip'
  | 'spoiler-wing'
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
  | 'palette';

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
}

export interface NumericParameterDefinition extends ParameterDefinitionBase<number> {
  readonly type: 'float' | 'int';
  readonly min: number;
  readonly max: number;
  readonly step: number;
}

export interface EnumParameterDefinition extends ParameterDefinitionBase<string> {
  readonly type: 'enum';
  readonly choices: readonly ParameterChoice[];
}

export interface BoolParameterDefinition extends ParameterDefinitionBase<boolean> {
  readonly type: 'bool';
  readonly trueWeight?: number;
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
  { id: 'universal', label: 'Universal' },
  { id: 'dimensions', label: 'Dimensões' },
  { id: 'body', label: 'Carroceria' },
  { id: 'wheels', label: 'Rodas' },
  { id: 'lights', label: 'Iluminação' },
  { id: 'glazing', label: 'Vidros' },
  { id: 'powertrain', label: 'Trem de força' },
  { id: 'details', label: 'Detalhes' },
  { id: 'materials', label: 'Materiais e paleta' },
  { id: 'wear', label: 'Desgaste' },
  { id: 'export', label: 'Pivô e eixos' },
] as const;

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
