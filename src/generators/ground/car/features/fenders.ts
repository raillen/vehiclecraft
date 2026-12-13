// Pontoon fenders and running boards (ADR-20); an integrated body adds nothing.
import { CAR_FAMILY_ID as OWNER } from '../../../../model/families/ground/car';
import type { AddPartInput } from '../../../shared/assembly';
import { buildPontoonFenders } from '../details';
import type { CarFeatureBuilder } from './types';

export const buildFendersFeature: CarFeatureBuilder = ({ layout, materials }) => {
  const fenders = buildPontoonFenders(layout);
  if (!fenders) return [];
  const parts: AddPartInput[] = [
    { partId: 'body.fenders', label: 'Para-lamas separados', ownerModule: OWNER, tags: ['body'], materialSlot: 'paint', material: materials.detailPaint, mesh: fenders.paint },
    { partId: 'body.running-boards', label: 'Estribos', ownerModule: OWNER, tags: ['body', 'trim'], materialSlot: 'trim', material: materials.glossBlack, mesh: fenders.trim },
    { partId: 'body.running-board-trim', label: 'Friso dos estribos', ownerModule: OWNER, tags: ['body', 'trim'], materialSlot: 'bright-trim', material: materials.brightChrome, mesh: fenders.bright },
  ];
  return parts;
};
