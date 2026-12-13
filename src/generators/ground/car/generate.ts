// Generator of ground.car v3. Builds the body (with movable panels, tight aperture-sealed shut lines,
// era-driven styling and hollow window openings), sculpted exterior bumpers/grilles/moldings,
// multi-material cabin interior, offers typed sockets to the six composed modules and assembles everything.
// The part-emitting sections live in `features/` (ordered by `CAR_FEATURE_BUILDERS`); this file only wires them.
import type { AssetLod, AssetRecipe, AssetResult, Diagnostic } from '../../../model/assets/contract';
import { CAR_FAMILY_ID, CAR_GENERATOR_VERSION, CAR_MODULES, computeCarLayout } from '../../../model/families/ground/car';
import { deriveCarPhysicsSummary } from '../../../model/families/ground/car/physics-summary';
import { createAssemblyBuilder } from '../../shared/assembly';
import { createBuildContext } from '../../shared/build-context';
import { createCarFeatureContext } from './feature-context';
import { CAR_FEATURE_BUILDERS } from './features';
import { createPartSink } from './lamp-cuts';
import { assembleCarModules } from './modules';
import { offerSockets } from './sockets';

export { resolveBodyResolution } from './resolution';

/** Triangle budgets per LOD (docs/vehicles/families/ground.car.md §8): 40 000 / 20 000 / 10 000 since the plan corners and the roof crown got their own stations (ADR-08, emenda 4).*/
export const CAR_TRIANGLE_BUDGET: Readonly<Record<AssetLod, number>> = { 0: 80000, 1: 20000, 2: 11000 };

export function generateCarAsset(recipe: AssetRecipe, extraDiagnostics: readonly Diagnostic[] = []): AssetResult {
  const context = createBuildContext(recipe);
  const layout = computeCarLayout(recipe.parameters);
  const fixtureDiagnostics: Diagnostic[] = [];
  const feature = createCarFeatureContext(context, layout, (diagnostic) => void fixtureDiagnostics.push(diagnostic));
  const assembly = createAssemblyBuilder();
  const sockets = offerSockets(layout, feature.tumblehome, feature.roofType);
  const { add, bodyShells } = createPartSink(context, layout, sockets, assembly);
  for (const { pivot, groups } of feature.body.pivots) assembly.addPivot(pivot, groups);
  for (const builder of CAR_FEATURE_BUILDERS) builder(feature).forEach(add);
  // The lamp probes read the body shells, so the modules go in only after every body feature has been added.
  const noRoom = assembleCarModules({ context, layout, body: feature.body, sockets, assembly, add, bodyShells });
  const physics = deriveCarPhysicsSummary(recipe.parameters, layout);
  return assembly.finalize({
    recipe,
    diagnostics: [...extraDiagnostics, ...noRoom, ...fixtureDiagnostics],
    modules: CAR_MODULES.map((module) => ({ id: module.id, version: module.version })).concat({ id: CAR_FAMILY_ID, version: CAR_GENERATOR_VERSION }),
    triangleBudget: CAR_TRIANGLE_BUDGET[recipe.lod],
    pivotAnchors: { 'ground-center': [0, 0, 0], 'rear-axle': [0, 0, layout.zRearAxle] },
    ...(physics ? { physics } : {}),
  });
}
