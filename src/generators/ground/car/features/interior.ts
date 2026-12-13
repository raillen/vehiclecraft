// Cabin interior: carpet, trim, soft dashboard, brushed-aluminum accents, screens, leather wheel and the bays.
import { CAR_FAMILY_ID as OWNER } from '../../../../model/families/ground/car';
import type { AddPartInput } from '../../../shared/assembly';
import { createMaterial, resolveSegments } from '../../../shared/build-context';
import { buildInterior } from '../interior';
import type { CarFeatureBuilder } from './types';
import { isClassicEra } from '../../../../model/families/ground/car/archetypes';

export const buildInteriorFeature: CarFeatureBuilder = ({ build: context, layout, tumblehome, roofType, materials, seed }) => {
  const { brushedAluminum, cabinPlastic } = materials;
  const interior = buildInterior(layout, tumblehome, resolveSegments(context, 22, 8), context.lod, roofType);
  const parts: AddPartInput[] = [];
  parts.push({ partId: 'interior.carpet', label: 'Carpete', ownerModule: OWNER, tags: ['interior'], materialSlot: 'carpet', material: createMaterial(context, { preset: 'seat-fabric', textureSeed: seed('carpet'), color: '#1a1c20', agingScale: 0.4 }), mesh: interior.carpet });
  parts.push({ partId: 'interior.trim', label: 'Acabamento interno', ownerModule: OWNER, tags: ['interior'], materialSlot: 'interior', material: cabinPlastic, mesh: interior.trim });
  parts.push({ partId: 'interior.dashboard', label: 'Painel e console', ownerModule: OWNER, tags: ['interior', 'dashboard'], materialSlot: 'dashboard', material: createMaterial(context, { preset: 'seat-leather', textureSeed: seed('dash'), color: '#1d2026', variant: 'vinyl', textureScaleMeters: 0.32, agingScale: 0.12 }), mesh: interior.dashboard });
  if (context.lod < 2) {
    parts.push({ partId: 'interior.accents', label: 'Detalhes metálicos internos', ownerModule: OWNER, tags: ['interior', 'dashboard'], materialSlot: 'interior-accent', material: brushedAluminum, mesh: interior.accents });
    parts.push({
      partId: 'interior.screens', label: 'Telas do painel', ownerModule: OWNER, tags: ['interior', 'dashboard'], materialSlot: 'dashboard-screen',
      material: createMaterial(context, {
        preset: 'plastic-trim',
        textureSeed: seed('screens'),
        color: isClassicEra(layout.era) ? '#1a221c' : '#101c2c',
        emissiveColor: isClassicEra(layout.era) ? '#d98a2b' : '#2a78b8',
        emissiveIntensity: 0.42,
        agingScale: 0,
      }),
      mesh: interior.screens,
    });
  }
  parts.push({ partId: 'interior.steering-wheel', label: 'Volante', ownerModule: OWNER, tags: ['interior', 'steering'], materialSlot: 'steering', material: createMaterial(context, { preset: 'seat-leather', textureSeed: seed('steering'), color: '#141518', variant: 'leather' }), mesh: interior.steeringWheel });
  parts.push({ partId: 'interior.bays', label: 'Cofre e porta-malas', ownerModule: OWNER, tags: ['interior', 'bay'], materialSlot: 'jamb', material: createMaterial(context, { preset: 'interior-dark', textureSeed: seed('bay'), agingScale: 0.6 }), mesh: interior.bays });
  return parts;
};
