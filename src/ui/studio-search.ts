// Pure, deterministic studio search across presets and visible family parameters.
// Kept free of DOM dependencies so it can be unit-tested headlessly in Node.
import { PARAMETER_GROUPS, type ParameterGroupId } from '../model/assets/parameter-schema';
import type { VehiclePreset } from '../model/presets';

export type SearchInspectorTabId = 'geometry' | 'structure' | 'dynamics' | 'appearance';

export const PARAMETER_GROUP_TABS: Readonly<Record<ParameterGroupId, SearchInspectorTabId>> = {
  dimensions: 'geometry',
  body: 'geometry',
  wheels: 'structure',
  lights: 'structure',
  glazing: 'structure',
  powertrain: 'structure',
  chassis: 'dynamics',
  details: 'structure',
  materials: 'appearance',
  wear: 'appearance',
  universal: 'appearance',
  export: 'appearance',
};

export const SEARCH_TAB_LABELS: Readonly<Record<SearchInspectorTabId, string>> = {
  geometry: 'Carroceria',
  structure: 'Equipamentos',
  dynamics: 'Chassi',
  appearance: 'Pintura',
};

export interface SearchableParameter {
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly group: ParameterGroupId;
  readonly visible: boolean;
}

export interface StudioSearchPresetResult {
  readonly kind: 'preset';
  readonly id: string;
  readonly label: string;
  readonly description: string;
  readonly category?: string;
  readonly score: number;
}

export interface StudioSearchParameterResult {
  readonly kind: 'parameter';
  readonly key: string;
  readonly label: string;
  readonly description: string;
  readonly group: ParameterGroupId;
  readonly groupLabel: string;
  readonly tabId: SearchInspectorTabId;
  readonly tabLabel: string;
  readonly score: number;
}

export interface StudioSearchResults {
  readonly query: string;
  readonly presets: readonly StudioSearchPresetResult[];
  readonly parameters: readonly StudioSearchParameterResult[];
}

export interface StudioSearchInput {
  readonly query: string;
  readonly presets: readonly VehiclePreset[];
  readonly parameters: readonly SearchableParameter[];
  readonly presetLimit?: number;
  readonly parameterLimit?: number;
}

const GROUP_LABEL_MAP = new Map<ParameterGroupId, string>(
  PARAMETER_GROUPS.map((group) => [group.id, group.label]),
);

/** Normalizes accents (NFD), case and edge whitespace for accent-insensitive search. */
export function normalizeSearchText(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

function tokenizeQuery(normalizedQuery: string): readonly string[] {
  if (!normalizedQuery) return [];
  return normalizedQuery.split(/\s+/).filter((token) => token.length > 0);
}

function scoreFieldMatch(
  normalizedQuery: string,
  tokens: readonly string[],
  primary: string,
  secondary: string,
  tertiary: string,
): number | null {
  const combined = `${primary} ${secondary} ${tertiary}`;
  for (const token of tokens) {
    if (!combined.includes(token)) return null;
  }

  let score = 0;
  if (primary === normalizedQuery) score += 120;
  else if (primary.startsWith(normalizedQuery)) score += 80;
  else if (primary.includes(normalizedQuery)) score += 50;

  for (const token of tokens) {
    if (primary.startsWith(token)) score += 28;
    else if (primary.includes(token)) score += 20;
    else if (secondary.includes(token)) score += 12;
    else if (tertiary.includes(token)) score += 6;
  }
  return score;
}

/** Filters presets deterministically by title, description, category or id. */
export function filterPresetsByQuery(presets: readonly VehiclePreset[], query: string): readonly VehiclePreset[] {
  const normalizedQuery = normalizeSearchText(query);
  const tokens = tokenizeQuery(normalizedQuery);
  if (tokens.length === 0) return presets;

  return presets.filter((preset) => {
    const haystack = normalizeSearchText(
      `${preset.label} ${preset.description} ${preset.category ?? ''} ${preset.id}`,
    );
    return tokens.every((token) => haystack.includes(token));
  });
}

/** Searches presets and visible parameters with deterministic accent-normalized ranking. */
export function searchStudio(input: StudioSearchInput): StudioSearchResults {
  const normalizedQuery = normalizeSearchText(input.query);
  const tokens = tokenizeQuery(normalizedQuery);
  if (tokens.length === 0) {
    return { query: input.query, presets: [], parameters: [] };
  }

  const presetMatches: { readonly result: StudioSearchPresetResult; readonly index: number }[] = [];
  input.presets.forEach((preset, index) => {
    const score = scoreFieldMatch(
      normalizedQuery,
      tokens,
      normalizeSearchText(preset.label),
      normalizeSearchText(`${preset.category ?? ''} ${preset.id}`),
      normalizeSearchText(preset.description),
    );
    if (score === null) return;
    presetMatches.push({
      index,
      result: {
        kind: 'preset',
        id: preset.id,
        label: preset.label,
        description: preset.description,
        ...(preset.category !== undefined ? { category: preset.category } : {}),
        score,
      },
    });
  });

  presetMatches.sort((a, b) => b.result.score - a.result.score || a.index - b.index);

  const parameterMatches: { readonly result: StudioSearchParameterResult; readonly index: number }[] = [];
  input.parameters.forEach((parameter, index) => {
    if (!parameter.visible) return;
    const groupLabel = GROUP_LABEL_MAP.get(parameter.group) ?? parameter.group;
    const tabId = PARAMETER_GROUP_TABS[parameter.group];
    const tabLabel = SEARCH_TAB_LABELS[tabId];
    const score = scoreFieldMatch(
      normalizedQuery,
      tokens,
      normalizeSearchText(parameter.label),
      normalizeSearchText(`${groupLabel} ${parameter.group} ${parameter.key}`),
      normalizeSearchText(parameter.description),
    );
    if (score === null) return;
    parameterMatches.push({
      index,
      result: {
        kind: 'parameter',
        key: parameter.key,
        label: parameter.label,
        description: parameter.description,
        group: parameter.group,
        groupLabel,
        tabId,
        tabLabel,
        score,
      },
    });
  });

  parameterMatches.sort((a, b) => b.result.score - a.result.score || a.index - b.index);

  return {
    query: input.query,
    presets: presetMatches.slice(0, input.presetLimit ?? 6).map((item) => item.result),
    parameters: parameterMatches.slice(0, input.parameterLimit ?? 8).map((item) => item.result),
  };
}
