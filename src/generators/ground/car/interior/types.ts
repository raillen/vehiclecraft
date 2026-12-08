// Mesh bundles returned by the interior builders of ground.car.
import type { MeshData } from '../../../../model/assets/contract';
export interface InteriorMeshes {
  readonly carpet: MeshData;
  readonly trim: MeshData;
  readonly dashboard: MeshData;
  readonly accents: MeshData;
  readonly screens: MeshData;
  readonly steeringWheel: MeshData;
  readonly bays: MeshData;
}

export interface DoorCardMeshes {
  readonly card: MeshData;
  readonly upholstery: MeshData;
  readonly accents: MeshData;
}
