// Wheel liners, lower cladding, wipers and antenna.
import { readString } from '../../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID as OWNER } from '../../../../model/families/ground/car';
import type { AddPartInput } from '../../../shared/assembly';
import { createMaterial, resolveSegments } from '../../../shared/build-context';
import { buildCladding, buildExteriorAccents, buildWheelLiners } from '../details';
import type { CarFeatureBuilder } from './types';

export const buildBodyHardwareFeature: CarFeatureBuilder = ({ build: context, layout, tumblehome, roofType, materials, seed }) => {
  const { trim, glossBlack } = materials;
  const parts: AddPartInput[] = [];
  parts.push({
    partId: 'body.wheel-liners', label: 'Caixas de roda', ownerModule: OWNER, tags: ['body', 'liner'], materialSlot: 'liner',
    material: createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('liner'), color: '#121314' }), mesh: buildWheelLiners(layout, resolveSegments(context, 24, 4)),
  });
  const cladding = buildCladding(layout, layout.archFlare, readString(context.parameters, 'car.cladding'), resolveSegments(context, 14, 3));
  if (cladding) parts.push({ partId: 'body.cladding', label: 'Proteções laterais', ownerModule: OWNER, tags: ['cladding'], materialSlot: 'trim', material: trim, mesh: cladding });
  if (context.lod < 2 && roofType !== 'open-cockpit') {
    parts.push({ partId: 'body.accents', label: 'Limpadores e antena', ownerModule: OWNER, tags: ['trim'], materialSlot: 'trim', material: glossBlack, mesh: buildExteriorAccents(layout, tumblehome, roofType) });
  }
  return parts;
};
