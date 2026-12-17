// The 3D grille: frame, insert, bars and emblem.
import { readString } from '../../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID as OWNER } from '../../../../model/families/ground/car';
import type { AddPartInput } from '../../../shared/assembly';
import { createMaterial, createPaintMaterial } from '../../../shared/build-context';
import { buildGrille, computeFascia } from '../details';
import type { CarFeatureBuilder } from './types';
import { isClassicEra } from '../../../../model/families/ground/car/archetypes';

export const buildGrilleFeature: CarFeatureBuilder = ({ build: context, layout, materials, seed, paintSeed }) => {
  const { glossBlack, brightChrome } = materials;
  const grilleStyle = readString(context.parameters, 'car.grilleStyle');
  const grille = buildGrille(layout, computeFascia(layout), grilleStyle, context.lod);
  const grilleFrameMat = grilleStyle === 'vintage-vertical' || isClassicEra(layout.era) || layout.era === 'two-thousands' ? brightChrome : glossBlack;
  const parts: AddPartInput[] = [];
  parts.push({ partId: 'grille.frame', label: 'Moldura da grade', ownerModule: OWNER, tags: ['grille'], materialSlot: 'grille-frame', material: grilleFrameMat, mesh: grille.frame });
  parts.push({
    partId: 'grille.insert', label: 'Grade', ownerModule: OWNER, tags: ['grille'], materialSlot: 'grille',
    material:
      grilleStyle === 'closed'
        ? createPaintMaterial(context, { color: context.palette.primary, textureSeed: paintSeed, zone: 'detail', applyWrap: false })
        : grille.insertHasHoles
          ? glossBlack
          : grilleStyle === 'mesh'
          ? createMaterial(context, { preset: 'grille-mesh', textureSeed: seed('grille'), textureScaleMeters: 0.22 })
          : createMaterial(context, { preset: 'interior-dark', textureSeed: seed('grille') }),
    mesh: grille.insert,
  });
  if (grille.backing) {
    parts.push({
      partId: 'grille.radiator', label: 'Radiador atrás da grade', ownerModule: OWNER, tags: ['grille'], materialSlot: 'grille-radiator',
      material: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('grille.radiator') }),
      mesh: grille.backing,
    });
  }
  if (grille.bar) {
    parts.push({
      partId: 'grille.bars', label: 'Frisos da grade', ownerModule: OWNER, tags: ['grille'], materialSlot: 'grille-bars',
      material: grilleStyle === 'bar' || grilleStyle === 'mesh' || grilleStyle === 'closed' || grilleStyle === 'vintage-vertical' ? brightChrome : glossBlack,
      mesh: grille.bar,
    });
  }
  parts.push({ partId: 'grille.emblem', label: 'Emblema', ownerModule: OWNER, tags: ['grille'], materialSlot: 'bright-trim', material: brightChrome, mesh: grille.emblem });
  return parts;
};
