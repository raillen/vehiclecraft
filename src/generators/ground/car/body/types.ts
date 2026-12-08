// Contracts of the body build (resolution, materials, result) and the loft/panel records the builders share.
import type { MeshData, NamedPivot, PartMaterialSpec, VectorTuple } from '../../../../model/assets/contract';
import type { ApertureSocket } from '../../../../model/modules/glazing';
import type { AddPartInput } from '../../../shared/assembly';

export interface BodyResolution {
  readonly lengthStations: number;
  readonly archStations: number;
  readonly cornerStations: number;
  readonly arcSegments: number;
  /** Segments of the transverse crown of the hood, the deck and the bed floor (ADR-08, emenda 5). */
  readonly hoodCrownSegments: number;
  /** Segments of the roof's transverse crown. */
  readonly roofCrownSegments: number;
  readonly cabinStations: number;
  readonly panelStations: number;
}

export interface BodyMaterials {
  readonly lower: PartMaterialSpec;
  readonly upper: PartMaterialSpec;
  readonly inner: PartMaterialSpec;
  readonly jamb: PartMaterialSpec;
  readonly pillarTrim: PartMaterialSpec;
  readonly brightTrim: PartMaterialSpec;
}

export interface BodyBuild {
  readonly parts: AddPartInput[];
  readonly pivots: { readonly pivot: NamedPivot; readonly groups: readonly string[] }[];
  readonly apertures: ApertureSocket[];
  /** Node origin of every movable group, for anything else that rides on it (mirrors, handles, plates…). */
  readonly groupOrigins: ReadonlyMap<string, VectorTuple>;
  readonly hatchInnerHalfWidth: number;
}

export type Kind = 'regular' | 'outside' | 'inside' | 'key' | 'bed-start' | 'cab-start';

/** A skin of a movable panel; `flat` ones (closure panels cut from a plane) keep their exact face normals at the seams. */
export interface PanelSkin {
  readonly mesh: MeshData;
  readonly material: PartMaterialSpec;
  readonly slot: string;
  readonly flat?: boolean;
}

export interface StationEntry {
  readonly z: number;
  readonly kind: Kind;
  readonly order: number;
}
