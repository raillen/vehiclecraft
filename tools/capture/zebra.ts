// Zebra environment of the capture page (env=zebra): the paint is turned into a neutral mirror under a striped sky,
// so a break in surface continuity (class A) shows as a kink or jump in the stripes. Dev tooling only; see capture.ts.
import * as THREE from 'three';
import type { AssetPart, MaterialPresetId } from '../../src/model/assets/contract';

/** Presets that read as body paint; glass, trim, tyres and lamps keep their own material so the car stays readable. */
export const ZEBRA_MIRRORED_PRESETS: ReadonlySet<MaterialPresetId> = new Set<MaterialPresetId>(['paint-solid', 'paint-metallic', 'steel-painted']);

const ENVIRONMENT_WIDTH = 2048;
const ENVIRONMENT_HEIGHT = 1024;
/** Stripe height in degrees of latitude: about 0,2 m wide on a flank 1 m from the mirror; narrower stripes alias into moiré at 1000 px. */
const STRIPE_DEGREES = 12;
const LIGHT_STRIPE = '#ffffff';
const DARK_STRIPE = '#101418';
const MIRROR_ROUGHNESS = 0.04;

function createStripedCanvas(): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = ENVIRONMENT_WIDTH;
  canvas.height = ENVIRONMENT_HEIGHT;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Este navegador não deu um contexto 2D para desenhar o ambiente zebra.');
  const stripeHeight = (ENVIRONMENT_HEIGHT * STRIPE_DEGREES) / 180;
  const stripeCount = Math.ceil(ENVIRONMENT_HEIGHT / stripeHeight);
  for (let stripe = 0; stripe < stripeCount; stripe += 1) {
    context.fillStyle = stripe % 2 === 0 ? LIGHT_STRIPE : DARK_STRIPE;
    context.fillRect(0, stripe * stripeHeight, ENVIRONMENT_WIDTH, Math.ceil(stripeHeight));
  }
  return canvas;
}

/** Equirectangular stripes in latitude, prefiltered for the reflections of the standard material. */
export function createZebraEnvironment(pmrem: THREE.PMREMGenerator): THREE.Texture {
  const source = new THREE.CanvasTexture(createStripedCanvas());
  source.mapping = THREE.EquirectangularReflectionMapping;
  source.colorSpace = THREE.SRGBColorSpace;
  const prefiltered = pmrem.fromEquirectangular(source).texture;
  source.dispose();
  return prefiltered;
}

/**
 * Swaps the material of every painted part for the mirror and returns how many were swapped.
 * The side of the original material is kept, so a one-sided panel stays one-sided.
 */
export function applyZebraMirror(parts: readonly AssetPart[], meshes: ReadonlyMap<string, THREE.Mesh>): number {
  const mirrorBySide = new Map<THREE.Side, THREE.MeshStandardMaterial>();
  let swapped = 0;
  for (const part of parts) {
    const mesh = meshes.get(part.partId);
    if (!mesh || !ZEBRA_MIRRORED_PRESETS.has(part.material.preset)) continue;
    const originalSide = (mesh.material as THREE.Material).side;
    let mirror = mirrorBySide.get(originalSide);
    if (!mirror) {
      mirror = new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: MIRROR_ROUGHNESS, side: originalSide });
      mirrorBySide.set(originalSide, mirror);
    }
    mesh.material = mirror;
    swapped += 1;
  }
  return swapped;
}
