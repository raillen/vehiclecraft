// Declarative family catalog (docs/vehicles/README.md is the narrative counterpart; ADR-06 owns the rationale).
export type VehicleCategoryId = 'ground' | 'water' | 'air' | 'space';
export type FamilyPriority = 'P0' | 'P1' | 'P2' | 'P3';

export interface CatalogFamilyEntry {
  readonly id: string;
  readonly category: VehicleCategoryId;
  readonly label: string;
  readonly priority: FamilyPriority;
  readonly implemented: boolean;
  /** Capability modules the family composes (planned for unimplemented families). */
  readonly modules: readonly string[];
  readonly specPath: string;
}

export const VEHICLE_CATEGORIES: readonly { readonly id: VehicleCategoryId; readonly label: string }[] = [
  { id: 'ground', label: 'Terrestres' },
  { id: 'water', label: 'Aquáticos' },
  { id: 'air', label: 'Aéreos' },
  { id: 'space', label: 'Espaciais e ficção' },
];

const spec = (id: string): string => `docs/vehicles/families/${id}.md`;

export const VEHICLE_CATALOG: readonly CatalogFamilyEntry[] = [
  { id: 'ground.car', category: 'ground', label: 'Carro', priority: 'P0', implemented: true, modules: ['wheel-set', 'lights', 'glazing', 'powertrain', 'chassis', 'suspension', 'seating'], specPath: spec('ground.car') },
  { id: 'ground.motorcycle', category: 'ground', label: 'Moto', priority: 'P1', implemented: false, modules: ['wheel-set', 'lights', 'powertrain', 'seating'], specPath: spec('ground.motorcycle') },
  { id: 'ground.bicycle', category: 'ground', label: 'Bicicleta', priority: 'P1', implemented: false, modules: ['wheel-set', 'seating'], specPath: spec('ground.bicycle') },
  { id: 'ground.truck', category: 'ground', label: 'Caminhão', priority: 'P2', implemented: false, modules: ['wheel-set', 'lights', 'glazing', 'powertrain', 'seating'], specPath: spec('ground.truck') },
  { id: 'ground.bus', category: 'ground', label: 'Ônibus', priority: 'P2', implemented: false, modules: ['wheel-set', 'lights', 'glazing', 'powertrain', 'seating'], specPath: spec('ground.bus') },
  { id: 'ground.animal-cart', category: 'ground', label: 'Carroça e tração animal', priority: 'P2', implemented: false, modules: ['wheel-set', 'seating'], specPath: spec('ground.animal-cart') },
  { id: 'ground.hovercraft', category: 'ground', label: 'Hovercraft', priority: 'P3', implemented: false, modules: ['hull', 'propulsion', 'lights', 'glazing'], specPath: spec('ground.hovercraft') },
  { id: 'water.boat', category: 'water', label: 'Barco', priority: 'P1', implemented: false, modules: ['hull', 'propulsion', 'seating'], specPath: spec('water.boat') },
  { id: 'water.speedboat', category: 'water', label: 'Lancha', priority: 'P2', implemented: false, modules: ['hull', 'propulsion', 'glazing', 'lights', 'seating'], specPath: spec('water.speedboat') },
  { id: 'water.sailboat', category: 'water', label: 'Veleiro', priority: 'P2', implemented: false, modules: ['hull', 'rigging', 'seating'], specPath: spec('water.sailboat') },
  { id: 'water.ship', category: 'water', label: 'Navio', priority: 'P3', implemented: false, modules: ['hull', 'propulsion', 'lights', 'glazing'], specPath: spec('water.ship') },
  { id: 'air.plane', category: 'air', label: 'Avião (hélice e jato)', priority: 'P2', implemented: false, modules: ['wing-set', 'propulsion', 'wheel-set', 'glazing', 'lights'], specPath: spec('air.plane') },
  { id: 'air.helicopter', category: 'air', label: 'Helicóptero', priority: 'P2', implemented: false, modules: ['rotor-set', 'glazing', 'lights', 'wheel-set'], specPath: spec('air.helicopter') },
  { id: 'space.starship', category: 'space', label: 'Nave espacial', priority: 'P3', implemented: false, modules: ['wing-set', 'propulsion', 'glazing', 'lights'], specPath: spec('space.starship') },
];

export function findCatalogEntry(familyId: string): CatalogFamilyEntry | undefined {
  return VEHICLE_CATALOG.find((entry) => entry.id === familyId);
}
