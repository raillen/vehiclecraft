// Door cards of the interior (ride on each movable door).
import type { MeshData } from '../../../../model/assets/contract';
import { mergeMeshes } from '../../../../core/geometry/mesh-math';
import type { CarLayout, DoorSpan } from '../../../../model/families/ground/car';
import { buildExtrudedOutlineMesh, createSurfaceFrame, ellipseOutline, roundedRectOutline, type OutlinePoint } from '../../../shared/panel';
import { buildPathSweepMesh, type SweepFrame } from '../../../shared/sweep';
import { minSkinHalfWidth } from '../sections';
import type { DoorCardMeshes } from './types';

/**
 * Multi-material sculpted inner door card (rides on each movable door):
 * contoured trim panel, sweeping padded armrest + stitched mid-insert, metallic release handle,
 * decorative trim spear, and circular metallic speaker bezel ring.
 */
export function buildDoorCard(layout: CarLayout, door: DoorSpan, detailed: boolean): DoorCardMeshes {
  const zMid = (door.zFront + door.zRear) / 2;
  const doorLen = Math.max(0.32, Math.abs(door.zFront - door.zRear) - 0.085);
  const innerX = door.side * (minSkinHalfWidth(layout, zMid, layout.yFloor + 0.14, layout.yBelt) - 0.03);
  const panelHeight = Math.max(0.24, layout.yBelt - layout.yFloor - 0.14);
  const yBot = layout.yBelt - panelHeight;
  const yArm = layout.yBelt - 0.195;
  const inward = -door.side;

  // Strictly convex contoured inner door trim shell (tapered shoulder roll + rounded lower edge)
  const cardProfile: OutlinePoint[] = [
    [-0.012, yBot],
    [0.016, yBot],
    [0.024, yBot + panelHeight * 0.35],
    [0.024, yBot + panelHeight * 0.72],
    [0.016, layout.yBelt - 0.024],
    [-0.008, layout.yBelt - 0.005],
  ];
  const cardFrame = createSurfaceFrame([innerX, 0, zMid - doorLen / 2], [0, 0, 1], [0, 1, 0]);
  const mirroredCardProfile = cardProfile.map(([u, v]): OutlinePoint => [u * inward, v]);
  const mainCard = buildExtrudedOutlineMesh({
    outline: inward > 0 ? mirroredCardProfile : [...mirroredCardProfile].reverse(),
    frame: cardFrame,
    depth: doorLen,
    includeBack: true,
  });

  // Lower door map pocket tray & speaker boss (full detail on LOD0)
  const cardParts: MeshData[] = [mainCard];
  if (detailed) {
    const pocketFrame = createSurfaceFrame([innerX + inward * 0.02, yBot + 0.058, zMid - doorLen * 0.05], [inward, 0, 0], [0, 1, 0]);
    cardParts.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(doorLen * 0.56, 0.078, 0.018, 2), frame: pocketFrame, depth: 0.028 }));
    const spkZ = zMid + doorLen * 0.25;
    const spkY = yBot + 0.105;
    const spkFrame = createSurfaceFrame([innerX + inward * 0.016, spkY, spkZ], [inward, 0, 0], [0, 1, 0]);
    cardParts.push(buildExtrudedOutlineMesh({ outline: ellipseOutline(0.125, 0.125, 12), frame: spkFrame, depth: 0.012 }));
  }

  // Padded sweeping ergonomic armrest + upholstered center insert panel
  const armFrames: SweepFrame[] = detailed
    ? [
        { point: [innerX + inward * 0.018, yArm - 0.012, zMid - doorLen * 0.34], outward: [inward, 0, 0], up: [0, 1, 0] },
        { point: [innerX + inward * 0.026, yArm, zMid - doorLen * 0.08], outward: [inward, 0, 0], up: [0, 1, 0] },
        { point: [innerX + inward * 0.028, yArm + 0.006, zMid + doorLen * 0.14], outward: [inward, 0, 0], up: [0, 1, 0] },
        { point: [innerX + inward * 0.022, yArm + 0.048, zMid + doorLen * 0.3], outward: [inward, 0, 0], up: [0, 1, 0] },
      ]
    : [
        { point: [innerX + inward * 0.022, yArm - 0.006, zMid - doorLen * 0.32], outward: [inward, 0, 0], up: [0, 1, 0] },
        { point: [innerX + inward * 0.024, yArm + 0.036, zMid + doorLen * 0.28], outward: [inward, 0, 0], up: [0, 1, 0] },
      ];
  const armrestPad = buildPathSweepMesh({
    frames: armFrames,
    profile: [[0, -0.02], [0.036, -0.016], [0.044, 0.004], [0.038, 0.02], [0, 0.022]],
    capEnds: true,
  });
  const insertFrame = createSurfaceFrame([innerX + inward * 0.018, yArm + 0.088, zMid - doorLen * 0.02], [inward, 0, 0], [0, 1, 0]);
  const insertPad = buildExtrudedOutlineMesh({ outline: roundedRectOutline(doorLen * 0.72, 0.095, 0.022, detailed ? 2 : 1), frame: insertFrame, depth: 0.01 });

  // Brushed metallic accents: inner door release handle + decorative upper trim spear + speaker ring
  const accentPieces: MeshData[] = [];
  const handleZ = zMid + doorLen * 0.24;
  const handleY = layout.yBelt - 0.092;
  const handleFrame = createSurfaceFrame([innerX + inward * 0.022, handleY, handleZ], [inward, 0, 0], [0, 1, 0]);
  accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(0.085, 0.022, 0.007, 1), frame: handleFrame, depth: 0.014 }));
  const spearFrame = createSurfaceFrame([innerX + inward * 0.021, layout.yBelt - 0.056, zMid], [inward, 0, 0], [0, 1, 0]);
  accentPieces.push(buildExtrudedOutlineMesh({ outline: roundedRectOutline(doorLen * 0.82, 0.014, 0.005, 1), frame: spearFrame, depth: 0.008 }));
  if (detailed) {
    const spkRingFrame = createSurfaceFrame([innerX + inward * 0.026, yBot + 0.105, zMid + doorLen * 0.25], [inward, 0, 0], [0, 1, 0]);
    accentPieces.push(buildExtrudedOutlineMesh({ outline: ellipseOutline(0.115, 0.115, 12), frame: spkRingFrame, depth: 0.005 }));
  }

  return {
    card: mergeMeshes(cardParts),
    upholstery: mergeMeshes([armrestPad, insertPad]),
    accents: mergeMeshes(accentPieces),
  };
}
