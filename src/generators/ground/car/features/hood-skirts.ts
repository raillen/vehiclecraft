// Custom hood details (attached to the 'hood' pivot group) and side skirts.
import { readString } from '../../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID as OWNER } from '../../../../model/families/ground/car';
import type { AddPartInput } from '../../../shared/assembly';
import { createMaterial } from '../../../shared/build-context';
import { buildHoodDetails, buildSideSkirts } from '../details';
import type { CarFeatureBuilder } from './types';

export const buildHoodSkirtsFeature: CarFeatureBuilder = ({ build: context, layout, body, materials, seed, attachTo }) => {
  const { glossBlack, detailPaint } = materials;
  const hoodStyle = readString(context.parameters, 'car.hoodStyle') || 'stock';
  const sideSkirtStyle = readString(context.parameters, 'car.sideSkirtStyle') || 'none';
  const parts: AddPartInput[] = [];
  const hoodDetails = buildHoodDetails(layout, hoodStyle);
  const hoodPrimaryMat =
    hoodStyle === 'carbon-tuner'
      ? createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('carbon-hood'), color: '#15171b', agingScale: 0.1 })
      : detailPaint;
  if (hoodDetails.primary) {
    const part = { partId: 'hood.custom-primary', label: 'Tomada e relevo do capô', ownerModule: OWNER, tags: ['hood', 'body'], materialSlot: 'paint', material: hoodPrimaryMat, mesh: hoodDetails.primary };
    parts.push(body.groupOrigins.has('hood') ? attachTo('hood', part) : part);
  }
  if (hoodDetails.dark) {
    const part = { partId: 'hood.custom-dark', label: 'Grelha e extrator do capô', ownerModule: OWNER, tags: ['hood', 'trim'], materialSlot: 'trim', material: glossBlack, mesh: hoodDetails.dark };
    parts.push(body.groupOrigins.has('hood') ? attachTo('hood', part) : part);
  }

  const skirts = buildSideSkirts(layout, layout.archFlare, sideSkirtStyle);
  if (skirts.primary) {
    parts.push({ partId: 'body.side-skirts', label: 'Saias laterais', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: detailPaint, mesh: skirts.primary });
  }
  if (skirts.dark) {
    parts.push({ partId: 'body.side-skirts-lip', label: 'Lâmina e duto das saias', ownerModule: OWNER, tags: ['body', 'trim'], materialSlot: 'trim', material: glossBlack, mesh: skirts.dark });
  }
  return parts;
};
