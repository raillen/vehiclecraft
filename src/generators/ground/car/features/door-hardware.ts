// Per door: sculpted handle and recess, side molding (frisos), multi-material door card, and (front doors) the mirror.
// Every piece is attached to its door's pivot group so it swings with it.
import type { Diagnostic } from '../../../../model/assets/contract';
import { readBoolean, readNumber, readString } from '../../../../model/assets/parameter-schema';
import { CAR_FAMILY_ID as OWNER } from '../../../../model/families/ground/car';
import type { AddPartInput } from '../../../shared/assembly';
import { createMaterial } from '../../../shared/build-context';
import type { ShellMesh } from '../../../shared/surface-probe';
import { buildDoorHandle, buildDoorMolding, buildMirror, type HandlePose, type MirrorPose } from '../details';
import { buildDoorCard } from '../interior';
import type { CarFeatureBuilder } from './types';
import { isClassicEra } from '../../../../model/families/ground/car/archetypes';

const mm = (meters: number): string => String(Math.round(meters * 1000));

/** A handle shift that would take it off the flat of the door is shortened: say so. */
function handleUpLimited(requested: number, applied: number): Diagnostic {
  return {
    code: 'CAR_HANDLE_UP_LIMITED', severity: 'warning', path: 'parameters.car.handleShiftUpMm',
    message: `A maçaneta sobe só ${mm(applied)} mm (pedido: ${mm(requested)} mm): acima disso a concha chega ao ombro da porta, onde a lataria curva para dentro e a peça ficaria solta no ar.`,
    hint: 'Use um valor até esse limite. Ombros mais retos (anos 80) e uma linha de cintura mais alta dão mais curso.',
    relatedPaths: ['car.handleShiftUpMm', 'car.era', 'car.beltLineRatio'],
  };
}

export const buildDoorHardwareFeature: CarFeatureBuilder = ({ build: context, layout, body, tumblehome, materials, seed, attachTo, report }) => {
  const { trim, glossBlack, brightChrome, brushedAluminum, detailPaint, cabinPlastic } = materials;
  const p = context.parameters;
  const flare = layout.archFlare;
  const moldingStyle = readString(p, 'car.moldingStyle') || 'era-default';
  const handleStyle = readString(p, 'car.handleStyle');
  const mirrorsOn = readBoolean(p, 'car.mirrors');
  const doorSoftTrim = createMaterial(context, { preset: 'seat-leather', textureSeed: seed('door-pad'), color: readString(p, 'seating.color'), textureScaleMeters: 0.36, agingScale: 0.15, variant: 'leather' });
  const mirrorRepeaterMat = createMaterial(context, { preset: 'lamp-lens', variant: 'headlamp', textureSeed: seed('mirror-repeater'), color: '#f3f7fc', opacity: 0.92, agingScale: 0.1 });
  const handlePose: HandlePose = {
    thickness: readNumber(p, 'car.handleThicknessMm') / 1000,
    forward: readNumber(p, 'car.handleShiftForwardMm') / 1000,
    up: readNumber(p, 'car.handleShiftUpMm') / 1000,
  };
  const mirrorPose: MirrorPose = {
    yaw: (readNumber(p, 'car.mirrorYawDegrees') * Math.PI) / 180,
    forward: readNumber(p, 'car.mirrorShiftForwardMm') / 1000,
    up: readNumber(p, 'car.mirrorShiftUpMm') / 1000,
  };
  const parts: AddPartInput[] = [];
  let handleUpApplied = handlePose.up;
  for (const door of layout.doors) {
    const skinPart = body.parts.find((part) => part.partId === `${door.id}.skin`);
    const handle = buildDoorHandle(layout, door, handleStyle, context.lod, handlePose, skinPart ? { mesh: skinPart.mesh, position: skinPart.position ?? [0, 0, 0] } : undefined);
    handleUpApplied = handle.upApplied;
    const handleMat = handleStyle === 'flush' ? glossBlack : isClassicEra(layout.era) ? brightChrome : detailPaint;
    parts.push(attachTo(door.id, { partId: `${door.id}.handle`, label: 'Maçaneta', ownerModule: OWNER, tags: ['door', 'handle'], materialSlot: 'handle', material: handleMat, mesh: handle.handle }));
    parts.push(attachTo(door.id, { partId: `${door.id}.handle-recess`, label: 'Concha da maçaneta', ownerModule: OWNER, tags: ['door'], materialSlot: 'trim', material: trim, mesh: handle.recess }));

    if (context.lod < 2) {
      const molding = buildDoorMolding(layout, door, flare, moldingStyle);
      if (molding.trim) {
        const moldingMat = moldingStyle === 'era-default' && layout.era === 'nineties' ? detailPaint : trim;
        parts.push(attachTo(door.id, { partId: `${door.id}.molding`, label: 'Friso lateral', ownerModule: OWNER, tags: ['door', 'trim'], materialSlot: 'trim', material: moldingMat, mesh: molding.trim }));
      }
      if (molding.bright && context.lod === 0) {
        parts.push(attachTo(door.id, { partId: `${door.id}.molding-bright`, label: 'Detalhe cromado do friso', ownerModule: OWNER, tags: ['door', 'trim'], materialSlot: 'bright-trim', material: brightChrome, mesh: molding.bright }));
      }
    }

    if (context.lod < 2) {
      const doorCard = buildDoorCard(layout, door, context.lod === 0);
      parts.push(attachTo(door.id, { partId: `${door.id}.card`, label: 'Forro de porta', ownerModule: OWNER, tags: ['door', 'interior'], materialSlot: 'interior', material: cabinPlastic, mesh: doorCard.card }));
      if (context.lod === 0) {
        parts.push(attachTo(door.id, { partId: `${door.id}.card-pad`, label: 'Apoio de braço da porta', ownerModule: OWNER, tags: ['door', 'interior'], materialSlot: 'interior-pad', material: doorSoftTrim, mesh: doorCard.upholstery }));
        parts.push(attachTo(door.id, { partId: `${door.id}.card-accent`, label: 'Maçaneta interna e friso', ownerModule: OWNER, tags: ['door', 'interior'], materialSlot: 'interior-accent', material: brushedAluminum, mesh: doorCard.accents }));
      }
    }
    if (mirrorsOn && door.row === 'front') {
      // The foot stands on what the body built there: this door, its pillar trim and the greenhouse.
      const cabin = body.parts
        .filter((part) => part.partId === 'body.greenhouse' || part.partId === 'body.greenhouse-trim' || (part.partId.startsWith(`${door.id}.`) && /\.(skin|skin-1|pillar-trim)$/.test(part.partId)))
        .map((part): ShellMesh => ({ mesh: part.mesh, position: part.position ?? [0, 0, 0] }));
      const mirror = buildMirror(layout, tumblehome, door, readString(p, 'car.mirrorStyle'), context.lod, mirrorPose, cabin);
      parts.push(attachTo(door.id, { partId: `${door.id}.mirror`, label: 'Retrovisor', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'paint', material: detailPaint, mesh: mirror.housing }));
      parts.push(attachTo(door.id, { partId: `${door.id}.mirror-glass`, label: 'Espelho', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'mirror-glass', material: createMaterial(context, { preset: 'chrome', textureSeed: seed('mirror-glass'), agingScale: 0.2 }), mesh: mirror.glass }));
      parts.push(attachTo(door.id, { partId: `${door.id}.mirror-stalk`, label: 'Base do retrovisor', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'trim', material: glossBlack, mesh: mirror.stalk }));
      if (mirror.repeater && context.lod < 2) {
        parts.push(attachTo(door.id, { partId: `${door.id}.mirror-repeater`, label: 'Seta do retrovisor', ownerModule: OWNER, tags: ['mirror'], materialSlot: 'mirror-repeater', material: mirrorRepeaterMat, mesh: mirror.repeater }));
      }
    }
  }
  if (handleUpApplied < handlePose.up - 1e-9) report(handleUpLimited(handlePose.up, handleUpApplied));
  return parts;
};
