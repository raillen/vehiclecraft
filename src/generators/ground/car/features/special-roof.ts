// Special bodywork (convertible, F1, vintage), two-tone roof cap, roof rails and spoiler.
import { readBoolean, readString } from '../../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID as OWNER } from '../../../../model/families/ground/car';
import type { AddPartInput } from '../../../shared/assembly';
import { createPaintMaterial, resolveSegments } from '../../../shared/build-context';
import { buildRoofCap, buildRoofRails, buildSpecialBodyDetails, buildSpoiler } from '../details';
import { ROOF_CROWN_SEGMENTS } from '../sections';
import type { CarFeatureBuilder } from './types';

export const buildSpecialRoofFeature: CarFeatureBuilder = ({ build: context, layout, body, tumblehome, roofType, twoTone, materials, paintSeed, attachTo }) => {
  const { trim, glossBlack, brightChrome, brushedAluminum, detailPaint } = materials;
  const p = context.parameters;
  const parts: AddPartInput[] = [];
  const special = buildSpecialBodyDetails(layout, tumblehome, roofType, layout.noseShape);
  if (special.paint) {
    parts.push({ partId: 'body.special-paint', label: 'Carenagem especial', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: detailPaint, mesh: special.paint });
  }
  if (special.trim) {
    parts.push({ partId: 'body.special-trim', label: 'Cobertura e elementos aero', ownerModule: OWNER, tags: ['body', 'trim'], materialSlot: 'trim', material: glossBlack, mesh: special.trim });
  }
  if (special.bright) {
    parts.push({ partId: 'body.special-bright', label: 'Arco santantônio e metais', ownerModule: OWNER, tags: ['body', 'trim'], materialSlot: 'bright-trim', material: brightChrome, mesh: special.bright });
  }

  if (twoTone && roofType === 'hardtop') {
    parts.push({ partId: 'body.roof-cap', label: 'Teto', ownerModule: OWNER, tags: ['body', 'roof'], materialSlot: 'paint-secondary', material: createPaintMaterial(context, { color: context.palette.secondary, textureSeed: paintSeed, zone: 'detail', applyWrap: false }), mesh: buildRoofCap(layout, tumblehome, resolveSegments(context, ROOF_CROWN_SEGMENTS, 2)) });
  }
  if (readBoolean(p, 'car.roofRails') && roofType === 'hardtop') {
    parts.push({ partId: 'body.roof-rails', label: 'Rack de teto', ownerModule: OWNER, tags: ['roof-rails'], materialSlot: 'trim', material: layout.era === 'modern' ? brushedAluminum : trim, mesh: buildRoofRails(layout, tumblehome, context.lod) });
  }
  const spoilerStyle = readString(p, 'car.spoiler');
  const spoiler = buildSpoiler(layout, tumblehome, spoilerStyle, roofType);
  if (spoiler) {
    const spoilerMat = spoilerStyle === 'gt-wing' ? glossBlack : detailPaint;
    const part = { partId: 'body.spoiler', label: 'Aerofólio', ownerModule: OWNER, tags: ['spoiler'], materialSlot: 'paint', material: spoilerMat, mesh: spoiler.mesh };
    parts.push(spoiler.attach && body.groupOrigins.has(spoiler.attach) ? attachTo(spoiler.attach, part) : part);
  }
  return parts;
};
