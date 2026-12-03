// Explicit schema composition: base universal layer + capability modules + family layer.
// Families never import each other; modules never import families. The family descriptor is the
// only place where the three layers meet (docs/decisoes/adr-01-parametros-em-camadas.md).
import {
  isChoiceDefinition,
  namespaceOf,
  type ParameterDefinition,
} from './parameter-schema';

/** Declarative part of a capability module (layer 2). Geometry builders live in src/generators/modules. */
export interface CapabilityModuleSchema {
  readonly id: string;
  readonly version: number;
  readonly namespace: string;
  readonly label: string;
  readonly schema: readonly ParameterDefinition[];
}

/** A family may only narrow a module parameter: tighter limits, another default, fewer choices. */
export interface ParameterOverride {
  readonly min?: number;
  readonly max?: number;
  readonly defaultValue?: number | string | boolean;
  readonly allowedChoices?: readonly string[];
}

export interface ModuleUsage {
  readonly module: CapabilityModuleSchema;
  readonly overrides?: Readonly<Record<string, ParameterOverride>>;
}

export interface FamilyLayer {
  readonly id: string;
  readonly namespace: string;
  readonly schema: readonly ParameterDefinition[];
}

export interface ComposedSchema {
  readonly schema: readonly ParameterDefinition[];
  readonly modules: readonly CapabilityModuleSchema[];
}

export class SchemaCompositionError extends Error {}

function assertNamespace(definitions: readonly ParameterDefinition[], namespace: string, owner: string): void {
  for (const definition of definitions) {
    if (namespaceOf(definition.key) !== namespace) {
      throw new SchemaCompositionError(
        `Key "${definition.key}" of "${owner}" must use namespace "${namespace}.".`,
      );
    }
    if (definition.owner !== owner) {
      throw new SchemaCompositionError(`Key "${definition.key}" declares owner "${definition.owner}", expected "${owner}".`);
    }
    if (!definition.subSeedComponent.startsWith(`${owner}:`)) {
      throw new SchemaCompositionError(`Key "${definition.key}" must derive its sub-seed from "${owner}:".`);
    }
  }
}

function applyOverride(definition: ParameterDefinition, override: ParameterOverride): ParameterDefinition {
  if (definition.type === 'float' || definition.type === 'int') {
    const min = override.min ?? definition.min;
    const max = override.max ?? definition.max;
    if (min < definition.min || max > definition.max || min > max) {
      throw new SchemaCompositionError(`Override of "${definition.key}" must narrow [${definition.min}, ${definition.max}].`);
    }
    const defaultValue = override.defaultValue ?? definition.defaultValue;
    if (typeof defaultValue !== 'number' || defaultValue < min || defaultValue > max) {
      throw new SchemaCompositionError(`Override default of "${definition.key}" must be a number inside [${min}, ${max}].`);
    }
    return { ...definition, min, max, defaultValue };
  }
  if (isChoiceDefinition(definition)) {
    const allowed = override.allowedChoices;
    const choices = allowed ? definition.choices.filter((choice) => allowed.includes(choice.value)) : definition.choices;
    if (allowed && choices.length !== allowed.length) {
      throw new SchemaCompositionError(`Override of "${definition.key}" lists unknown choices.`);
    }
    const defaultValue = override.defaultValue ?? definition.defaultValue;
    if (typeof defaultValue !== 'string' || !choices.some((choice) => choice.value === defaultValue)) {
      throw new SchemaCompositionError(`Override default of "${definition.key}" must be an allowed choice.`);
    }
    return definition.type === 'part'
      ? { ...definition, choices: choices as typeof definition.choices, defaultValue }
      : { ...definition, choices, defaultValue };
  }
  if (override.min !== undefined || override.max !== undefined || override.allowedChoices !== undefined) {
    throw new SchemaCompositionError(`Override of "${definition.key}" uses fields that its type does not support.`);
  }
  if (override.defaultValue === undefined) return definition;
  if (typeof override.defaultValue !== typeof definition.defaultValue) {
    throw new SchemaCompositionError(`Override default of "${definition.key}" changes the parameter type.`);
  }
  return { ...definition, defaultValue: override.defaultValue } as ParameterDefinition;
}

export function composeVehicleSchema(
  base: CapabilityModuleSchema,
  modules: readonly ModuleUsage[],
  family: FamilyLayer,
): ComposedSchema {
  const layers: CapabilityModuleSchema[] = [base, ...modules.map((usage) => usage.module)];
  const namespaces = new Set<string>();
  for (const layer of [...layers, { namespace: family.namespace, id: family.id }]) {
    if (namespaces.has(layer.namespace)) {
      throw new SchemaCompositionError(`Namespace "${layer.namespace}" is declared twice in "${family.id}".`);
    }
    namespaces.add(layer.namespace);
  }

  assertNamespace(base.schema, base.namespace, base.id);
  const composed: ParameterDefinition[] = [...base.schema];

  for (const usage of modules) {
    assertNamespace(usage.module.schema, usage.module.namespace, usage.module.id);
    const overrides = usage.overrides ?? {};
    for (const overriddenKey of Object.keys(overrides)) {
      if (!usage.module.schema.some((definition) => definition.key === overriddenKey)) {
        throw new SchemaCompositionError(`Override "${overriddenKey}" does not exist in module "${usage.module.id}".`);
      }
    }
    for (const definition of usage.module.schema) {
      const override = overrides[definition.key];
      composed.push(override ? applyOverride(definition, override) : definition);
    }
  }

  assertNamespace(family.schema, family.namespace, family.id);
  composed.push(...family.schema);

  const seen = new Set<string>();
  for (const definition of composed) {
    if (seen.has(definition.key)) {
      throw new SchemaCompositionError(`Duplicate key "${definition.key}" in "${family.id}".`);
    }
    seen.add(definition.key);
  }

  return { schema: composed, modules: layers };
}
