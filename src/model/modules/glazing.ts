// Capability module `glazing` (docs/vehicles/modules/glazing.md).
// Builds glass panes, a dark backing and frame strips on window apertures offered by a family.
import type { CapabilityModuleSchema } from '../assets/composition';
import type { VectorTuple } from '../assets/contract';
import type { ParameterDefinition } from '../assets/parameter-schema';

export const GLAZING_MODULE_ID = 'glazing';
export const GLAZING_MODULE_VERSION = 2;

export type ApertureRole = 'windshield' | 'side' | 'rear' | 'canopy';

/**
 * A planar convex window opening on a family surface (3+ corners in perimeter order, either direction).
 * Windows on a movable panel name its `attachGroup` and node `attachOrigin` (the panel hinge), so the
 * glass rides with the door/hatch (ADR-09).
 */
export interface ApertureSocket {
  readonly id: string;
  readonly role: ApertureRole;
  readonly corners: readonly VectorTuple[];
  readonly normal: VectorTuple;
  readonly attachGroup?: string;
  readonly attachOrigin?: VectorTuple;
  /** Opaque dark layer behind the glass for families without a modeled interior. */
  readonly darkBacking: boolean;
}

const GLAZING_SCHEMA: readonly ParameterDefinition[] = [
  {
    key: 'glazing.tintColor',
    type: 'color',
    owner: GLAZING_MODULE_ID,
    label: 'Cor do vidro',
    description: 'Tonalidade do vidro.',
    defaultValue: '#22303a',
    palette: ['#22303a', '#2c3b33', '#151a1f', '#3a4a5a', '#4b3b2a'],
    group: 'glazing',
    affects: 'material',
    randomPolicy: 'weighted',
    subSeedComponent: 'glazing:tint',
  },
  {
    key: 'glazing.opacity',
    type: 'float',
    owner: GLAZING_MODULE_ID,
    label: 'Opacidade do vidro',
    description: 'Quanto o vidro esconde o fundo escuro (0,3 = transparente, 0,95 = película forte).',
    min: 0.3,
    max: 0.95,
    step: 0.05,
    defaultValue: 0.55,
    group: 'glazing',
    affects: 'material',
    randomPolicy: 'triangular',
    subSeedComponent: 'glazing:tint',
  },
  {
    key: 'glazing.frameStyle',
    type: 'part',
    owner: GLAZING_MODULE_ID,
    label: 'Moldura dos vidros',
    description: 'Friso em volta de cada vidro.',
    defaultValue: 'rubber-black',
    choices: [
      { value: 'rubber-black', label: 'Borracha', description: 'Borracha preta aparente.', icon: 'frame-rubber' },
      { value: 'chrome-trim', label: 'Cromado', description: 'Friso cromado fino.', icon: 'frame-chrome' },
      { value: 'body-color', label: 'Cor do carro', description: 'Moldura pintada na cor principal.', icon: 'frame-body' },
      { value: 'flush', label: 'Faceado', description: 'Sem moldura: vidro rente à carroceria.', icon: 'frame-flush' },
    ],
    previewTags: ['glazing'],
    previewView: 'side',
    group: 'glazing',
    affects: 'geometry',
    randomPolicy: 'weighted',
    subSeedComponent: 'glazing:frame',
  },
];

export const GLAZING_MODULE: CapabilityModuleSchema = {
  id: GLAZING_MODULE_ID,
  version: GLAZING_MODULE_VERSION,
  namespace: 'glazing',
  label: 'Vidros',
  schema: GLAZING_SCHEMA,
};
