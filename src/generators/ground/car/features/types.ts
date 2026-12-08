// Contract of the car's feature builders: each one reads the shared context and returns the parts it contributes.
// `generate.ts` runs them in the order of `CAR_FEATURE_BUILDERS` and feeds every part through its single `add` entry point.
import type { Diagnostic, PartMaterialSpec } from '../../../../model/assets/contract';
import type { CarLayout } from '../../../../model/families/ground/car';
import type { AddPartInput } from '../../../shared/assembly';
import type { BuildContext } from '../../../shared/build-context';
import type { BodyBuild } from '../body';

/** Materials more than one feature wears (the rest are made where they are used). */
export interface CarSharedMaterials {
  readonly trim: PartMaterialSpec;
  readonly glossBlack: PartMaterialSpec;
  readonly brightChrome: PartMaterialSpec;
  readonly brushedAluminum: PartMaterialSpec;
  /** Body paint of the small attachments (handles, mirrors, skirts, spoiler): no wrap graphic. */
  readonly detailPaint: PartMaterialSpec;
  readonly cabinPlastic: PartMaterialSpec;
}

/** Everything a feature reads; built once before any builder runs. */
export interface CarFeatureContext {
  readonly build: BuildContext;
  readonly layout: CarLayout;
  /** The finished body: its parts are emitted by the first builder, the others read its group origins and skins. */
  readonly body: BodyBuild;
  readonly tumblehome: number;
  readonly roofType: string;
  readonly twoTone: boolean;
  readonly materials: CarSharedMaterials;
  /** Sub-seed of a named component of the car family (depends only on seed, owner, version and name). */
  readonly seed: (component: string) => number;
  readonly paintSeed: number;
  /** Re-expresses a part in the local frame of a movable group's origin and attaches it to that group. */
  readonly attachTo: (group: string, part: Omit<AddPartInput, 'position' | 'attachGroup'>) => AddPartInput;
  /** Collects a diagnostic raised while building a feature. */
  readonly report: (diagnostic: Diagnostic) => void;
}

export type CarFeatureBuilder = (context: CarFeatureContext) => readonly AddPartInput[];
