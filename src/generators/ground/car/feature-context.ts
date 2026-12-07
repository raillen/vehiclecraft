// Builds, once and before any feature builder runs, everything more than one feature reads: the body, the shared
// materials, the sub-seed helper and the attach helper. Sub-seeds depend only on (seed, owner, version, name), so
// creating a material here instead of where it is first used cannot change what it looks like.
import { relativeToOrigin } from '../../../core/geometry/mesh-math';
import type { Diagnostic } from '../../../model/assets/contract';
import { readBoolean, readNumber, readString } from '../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID, CAR_GENERATOR_VERSION, type CarLayout } from '../../../model/families/ground/car';
import type { AddPartInput } from '../../shared/assembly';
import { createMaterial, createPaintMaterial, deriveComponentSeed, type BuildContext } from '../../shared/build-context';
import { buildCarBody } from './body';
import { resolveBodyResolution } from './resolution';
import type { CarFeatureContext, CarSharedMaterials } from './features/types';

function createSharedMaterials(context: BuildContext, seed: (component: string) => number, paintSeed: number): CarSharedMaterials {
  return {
    trim: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('trim'), color: context.palette.trim }),
    glossBlack: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('pillar-trim'), color: '#111318', agingScale: 0.15 }),
    brightChrome: createMaterial(context, { preset: 'chrome', textureSeed: seed('bright-trim'), agingScale: 0.18 }),
    brushedAluminum: createMaterial(context, { preset: 'aluminum-machined', textureSeed: seed('interior-accent'), agingScale: 0.08 }),
    detailPaint: createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'detail', applyWrap: false }),
    cabinPlastic: createMaterial(context, { preset: 'interior-plastic', textureSeed: seed('cabin'), color: '#222429', agingScale: 0.2 }),
  };
}

export function createCarFeatureContext(build: BuildContext, layout: CarLayout, report: (diagnostic: Diagnostic) => void): CarFeatureContext {
  const p = build.parameters;
  const tumblehome = readNumber(p, 'car.tumblehomeRatio');
  const twoTone = readBoolean(p, 'car.twoToneRoof');
  const roofType = readString(p, 'car.roofType') || 'hardtop';
  const seed = (component: string): number => deriveComponentSeed(build, CAR_FAMILY_ID, CAR_GENERATOR_VERSION, component);
  const paintSeed = seed('paint');
  const materials = createSharedMaterials(build, seed, paintSeed);
  // Body, movable panels, aperture seals and hollow window apertures.
  const upperBodyMaterial =
    roofType === 'convertible-soft'
      ? createMaterial(build, { preset: 'seat-fabric', textureSeed: seed('soft-top'), color: '#1b1d22', agingScale: 0.25 })
      : createPaintMaterial(build, { color: build.palette.primary, textureSeed: paintSeed, zone: 'upper' });
  const body = buildCarBody(
    layout, tumblehome, resolveBodyResolution(build),
    {
      lower: createPaintMaterial(build, { color: build.palette.primary, textureSeed: paintSeed, zone: 'lower' }),
      upper: upperBodyMaterial,
      inner: createMaterial(build, { preset: 'interior-plastic', textureSeed: seed('inner'), color: '#16181d', agingScale: 0.15 }),
      jamb: createMaterial(build, { preset: 'interior-dark', textureSeed: seed('jamb'), agingScale: 0 }),
      pillarTrim: materials.glossBlack,
      brightTrim: materials.brightChrome,
    },
    readString(p, 'car.sunroof'),
    layout.yRoof + (twoTone ? 0.006 : 0.002),
    roofType,
  );
  const attachTo = (group: string, part: Omit<AddPartInput, 'position' | 'attachGroup'>): AddPartInput => {
    const origin = body.groupOrigins.get(group) ?? [0, 0, 0];
    return { ...part, mesh: relativeToOrigin(part.mesh, origin), position: origin, attachGroup: group };
  };
  return { build, layout, body, tumblehome, roofType, twoTone, materials, seed, paintSeed, attachTo, report };
}
