// License plates and their color bands; the rear pair rides the lid when there is one.
import type { VectorTuple } from '../../../../model/assets/contract';
import { readBoolean } from '../../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID as OWNER } from '../../../../model/families/ground/car';
import type { AddPartInput } from '../../../shared/assembly';
import { createMaterial } from '../../../shared/build-context';
import { BUMPER_PROUD, buildPlates, rearPlateCenterY } from '../details';
import { bumperTopY } from '../sections';
import type { CarFeatureBuilder } from './types';

export const buildPlatesFeature: CarFeatureBuilder = ({ build: context, layout, body, seed, attachTo }) => {
  if (!readBoolean(context.parameters, 'car.licensePlates')) return [];
  // Tall modern rear bumpers carry the plate (above the diffuser); short ones leave it on the panel above.
  const rearPlateY = rearPlateCenterY(layout);
  const rearCenter: VectorTuple = rearPlateY !== null
    ? [0, rearPlateY, layout.zTail - BUMPER_PROUD + 0.002]
    : [0, bumperTopY(layout, -1) + 0.095, layout.zTail - 0.002];
  const plates = buildPlates(layout, rearCenter);
  const plateMaterial = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('plate'), color: '#f1f1ec' });
  const bandMaterial = createMaterial(context, { preset: 'plastic-trim', textureSeed: seed('plate-band'), color: '#1c3f94' });
  const rearPlate = { partId: 'body.plate-rear', label: 'Placa traseira', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate', material: plateMaterial, mesh: plates.rear.plate };
  const rearBand = { partId: 'body.plate-rear-band', label: 'Faixa da placa', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate-band', material: bandMaterial, mesh: plates.rear.band };
  // A plate on the bumper stays put; only one on the panel above rides the lid (else it swings off with it).
  const rearClosure = rearPlateY !== null
    ? null
    : body.groupOrigins.has('hatch-lower')
      ? 'hatch-lower'
      : layout.rearOpening === 'hatch' && body.groupOrigins.has('hatch')
        ? 'hatch'
      : layout.rearOpening === 'trunk' && body.groupOrigins.has('trunk')
        ? 'trunk'
        : null;
  const parts: AddPartInput[] = [
    { partId: 'body.plate-front', label: 'Placa dianteira', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate', material: plateMaterial, mesh: plates.front.plate },
    { partId: 'body.plate-front-band', label: 'Faixa da placa', ownerModule: OWNER, tags: ['plate'], materialSlot: 'plate-band', material: bandMaterial, mesh: plates.front.band },
    rearClosure ? attachTo(rearClosure, rearPlate) : rearPlate,
    rearClosure ? attachTo(rearClosure, rearBand) : rearBand,
  ];
  return parts;
};
