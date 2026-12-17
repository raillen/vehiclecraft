// Bumpers, recessed lower intakes and exhaust cutout bays, diffuser strakes, brightwork accents and rear reflectors.
import type { PartMaterialSpec } from '../../../../model/assets/contract';
import { readString } from '../../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID as OWNER } from '../../../../model/families/ground/car';
import { describePowertrainFeatures } from '../../../../model/modules/powertrain';
import type { AddPartInput } from '../../../shared/assembly';
import { createMaterial, createPaintMaterial, resolveSegments, type BuildContext } from '../../../shared/build-context';
import { buildBumpers, buildDiffuserStrakes } from '../details';
import type { CarFeatureBuilder } from './types';

function bumperMaterial(context: BuildContext, style: string, seed: number): PartMaterialSpec {
  if (style === 'body-color' || style === 'tuner-splitter') return createPaintMaterial(context, { color: context.palette.primary, textureSeed: seed, zone: 'lower' });
  if (style === 'chrome' || style === 'vintage-bar') return createMaterial(context, { preset: 'chrome', textureSeed: seed });
  return createMaterial(context, { preset: 'plastic-trim', textureSeed: seed, color: context.palette.trim });
}

export const buildBumpersFeature: CarFeatureBuilder = ({ build: context, layout, materials, seed }) => {
  const { trim, brightChrome } = materials;
  const bumperStyle = readString(context.parameters, 'car.bumperStyle') || 'body-color';
  const parts: AddPartInput[] = [];
  const { exhaustSlots } = describePowertrainFeatures(context.parameters);
  const bumpers = buildBumpers(layout, resolveSegments(context, 6, 2), context.lod, bumperStyle, exhaustSlots);
  parts.push({ partId: 'body.bumpers', label: 'Para-choques', ownerModule: OWNER, tags: ['bumper'], materialSlot: 'bumper', material: bumperMaterial(context, bumperStyle, seed('bumper')), mesh: bumpers.shells });
  parts.push({ partId: 'body.bumper-intakes', label: 'Entradas de ar, difusor e recortes de escape', ownerModule: OWNER, tags: ['bumper'], materialSlot: 'trim', material: trim, mesh: bumpers.intakes });
  const strakes = buildDiffuserStrakes(layout, context.lod);
  if (strakes) parts.push({ partId: 'body.diffuser-strakes', label: 'Aletas do difusor', ownerModule: OWNER, tags: ['aero', 'underbody'], materialSlot: 'trim', material: trim, mesh: strakes });
  if (bumpers.accents && context.lod < 2) {
    parts.push({ partId: 'body.bumper-accents', label: 'Frisos do para-choque', ownerModule: OWNER, tags: ['bumper', 'trim'], materialSlot: 'bright-trim', material: brightChrome, mesh: bumpers.accents });
  }
  if (bumpers.reflectors && context.lod < 2) {
    parts.push({
      partId: 'body.bumper-reflectors', label: 'Refletores traseiros', ownerModule: OWNER, tags: ['bumper', 'lamp'], materialSlot: 'bumper-reflector',
      material: createMaterial(context, { preset: 'lamp-lens', variant: 'taillamp', textureSeed: seed('reflector'), color: '#c41814', opacity: 0.96, agingScale: 0.15 }),
      mesh: bumpers.reflectors,
    });
  }
  return parts;
};
