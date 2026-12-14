// Assembly Engine: collects parts, pivots, sockets and contacts, then applies the universal pivot/axis/scale
// convention (base.pivotMode, base.forwardAxis, base.scaleMultiplier) exactly once at the end.
import { inspectPartsGeometry } from '../../core/diagnostics';
import {
  boundsDimensions,
  combineBounds,
  computeMeshBounds,
  rotateYAndScaleMesh,
} from '../../core/geometry/mesh-math';
import type {
  AssetMetadata,
  AssetPart,
  AssetRecipe,
  AssetResult,
  AxisConvention,
  BoundingBox3D,
  Diagnostic,
  MeshData,
  ModuleVersionRecord,
  LightChannel,
  NamedPivot,
  PartMaterialSpec,
  SocketRecord,
  VectorTuple,
  VehiclePhysicsSummary,
} from '../../model/assets/contract';
import { readNumber, readString } from '../../model/assets/parameter-schema';
import { buildStandardAnimations } from './animation';

export interface AddPartInput {
  readonly partId: string;
  readonly label: string;
  readonly ownerModule: string;
  readonly tags: readonly string[];
  readonly materialSlot: string;
  readonly material: PartMaterialSpec;
  /** Mesh in the local frame of `position` (node origin). */
  readonly mesh: MeshData;
  readonly position?: VectorTuple;
  /** Movable group this part rides with (e.g. `door.front.left`); the family collects pivot partIds from it. */
  readonly attachGroup?: string;
}

export interface FinalizeOptions {
  readonly recipe: AssetRecipe;
  readonly diagnostics: readonly Diagnostic[];
  readonly modules: readonly ModuleVersionRecord[];
  readonly triangleBudget: number;
  /** Named anchors (vehicle frame, before scale) offered for base.pivotMode; `bounds-center` is automatic. */
  readonly pivotAnchors: Readonly<Record<string, VectorTuple>>;
  /**
   * Physics of the vehicle in the vehicle frame, at scale 1 and without driver (a family without physics leaves it out).
   * The assembly only moves the center of mass into the asset frame (pivot and forward axis, not scale); it reads nothing else.
   */
  readonly physics?: VehiclePhysicsSummary;
}

export interface AssemblyBuilder {
  addPart(input: AddPartInput): void;
  /** `attachGroups`: every part added with one of these groups joins the pivot's partIds at finalize. */
  addPivot(pivot: NamedPivot, attachGroups?: readonly string[]): void;
  addLightChannel(channel: LightChannel): void;
  addSocket(socket: SocketRecord): void;
  addGroundContact(point: VectorTuple): void;
  finalize(options: FinalizeOptions): AssetResult;
}

const FORWARD_ROTATION: Readonly<Record<AxisConvention['forward'], number>> = {
  '+z': 0,
  '-z': Math.PI,
  '+x': Math.PI / 2,
  '-x': -Math.PI / 2,
};

export function createAssemblyBuilder(): AssemblyBuilder {
  const parts: AddPartInput[] = [];
  const pivots: { pivot: NamedPivot; groups: readonly string[] }[] = [];
  const lightChannels: LightChannel[] = [];
  const sockets: SocketRecord[] = [];
  const contacts: VectorTuple[] = [];

  return {
    addPart: (input) => parts.push(input),
    addPivot: (pivot, attachGroups = []) => pivots.push({ pivot, groups: attachGroups }),
    addLightChannel: (channel) => lightChannels.push(channel),
    addSocket: (socket) => sockets.push(socket),
    addGroundContact: (point) => contacts.push(point),

    finalize(options: FinalizeOptions): AssetResult {
      const parameters = options.recipe.parameters;
      const scale = readNumber(parameters, 'base.scaleMultiplier');
      const forward = readString(parameters, 'base.forwardAxis') as AxisConvention['forward'];
      const pivotMode = readString(parameters, 'base.pivotMode');
      const angle = FORWARD_ROTATION[forward] ?? 0;
      const cos = Math.cos(angle);
      const sin = Math.sin(angle);

      const rawBounds = combineBounds(
        parts.map((part) => {
          const local = computeMeshBounds(part.mesh);
          const p = part.position ?? [0, 0, 0];
          return {
            min: [local.min[0] + p[0], local.min[1] + p[1], local.min[2] + p[2]],
            max: [local.max[0] + p[0], local.max[1] + p[1], local.max[2] + p[2]],
          } satisfies BoundingBox3D;
        }),
      );
      const anchor: VectorTuple =
        pivotMode === 'bounds-center'
          ? [
              (rawBounds.min[0] + rawBounds.max[0]) / 2,
              (rawBounds.min[1] + rawBounds.max[1]) / 2,
              (rawBounds.min[2] + rawBounds.max[2]) / 2,
            ]
          : options.pivotAnchors[pivotMode] ?? [0, 0, 0];

      const transformPointAtScale = (p: VectorTuple, pointScale: number): VectorTuple => {
        const x = (p[0] - anchor[0]) * pointScale;
        const y = (p[1] - anchor[1]) * pointScale;
        const z = (p[2] - anchor[2]) * pointScale;
        return [x * cos + z * sin, y, -x * sin + z * cos];
      };
      const transformPoint = (p: VectorTuple): VectorTuple => transformPointAtScale(p, scale);
      const transformDirection = (d: VectorTuple): VectorTuple => [d[0] * cos + d[2] * sin, d[1], -d[0] * sin + d[2] * cos];

      const finalParts: AssetPart[] = parts.map((part) => {
        const mesh = angle === 0 && scale === 1 ? part.mesh : rotateYAndScaleMesh(part.mesh, angle, scale);
        const position = transformPoint(part.position ?? [0, 0, 0]);
        const local = computeMeshBounds(mesh);
        return {
          partId: part.partId,
          parentId: null,
          label: part.label,
          ownerModule: part.ownerModule,
          tags: part.tags,
          materialSlot: part.materialSlot,
          material: part.material,
          transform: { position, rotation: [0, 0, 0], scale: [1, 1, 1] },
          bounds: {
            min: [local.min[0] + position[0], local.min[1] + position[1], local.min[2] + position[2]],
            max: [local.max[0] + position[0], local.max[1] + position[1], local.max[2] + position[2]],
          },
          mesh,
        };
      });

      const bounds = combineBounds(finalParts.map((part) => part.bounds));
      let triangleCount = 0;
      let vertexCount = 0;
      for (const part of finalParts) {
        triangleCount += part.mesh.indices.length / 3;
        vertexCount += part.mesh.positions.length / 3;
      }
      const materialKeys = new Set(finalParts.map((part) => JSON.stringify(part.material)));

      const diagnostics: Diagnostic[] = [...options.diagnostics, ...inspectPartsGeometry(finalParts)];
      if (triangleCount > options.triangleBudget) {
        diagnostics.push({
          code: 'BUDGET_TRIANGLES_EXCEEDED',
          severity: 'warning',
          path: 'lod',
          message: `O modelo tem ${triangleCount} triângulos, acima do orçamento de ${options.triangleBudget} para o LOD ${options.recipe.lod}.`,
          hint: 'Escolha um LOD mais baixo ou simplifique aros e luzes.',
        });
      }

      const resolvedPivots: NamedPivot[] = pivots.map(({ pivot, groups }) => {
        const attached = parts.filter((part) => part.attachGroup !== undefined && groups.includes(part.attachGroup)).map((part) => part.partId);
        return {
          ...pivot,
          origin: transformPoint(pivot.origin),
          axis: transformDirection(pivot.axis),
          // Slides are in meters, so they scale with the vehicle; rotations do not.
          limits: pivot.kind === 'translation' ? [pivot.limits[0] * scale, pivot.limits[1] * scale] : pivot.limits,
          partIds: Array.from(new Set([...pivot.partIds, ...attached])),
        };
      });

      const metadata: AssetMetadata = {
        dimensions: boundsDimensions(bounds),
        bounds,
        pivotMode,
        axes: { up: '+y', forward, handedness: 'right', unit: 'meter' },
        pivots: resolvedPivots,
        lightChannels,
        animations: buildStandardAnimations(resolvedPivots, lightChannels, { forward: transformDirection([0, 0, 1]), groundY: transformPoint([0, 0, 0])[1] }),
        sockets: sockets.map((socket) => ({ ...socket, position: transformPoint(socket.position), normal: transformDirection(socket.normal) })),
        groundContacts: contacts.map(transformPoint),
        collisionBounds: [bounds],
        materialSlots: Array.from(new Set(finalParts.map((part) => part.materialSlot))),
        modules: options.modules,
        lod: options.recipe.lod,
        triangleBudget: options.triangleBudget,
        styleTags: [options.recipe.style],
        ...(options.physics ? { physics: { ...options.physics, centerOfMassMeters: transformPointAtScale(options.physics.centerOfMassMeters, 1) } } : {}),
      };

      return {
        recipe: options.recipe,
        parts: finalParts,
        metadata,
        diagnostics,
        metrics: {
          triangleCount,
          vertexCount,
          partCount: finalParts.length,
          materialCount: materialKeys.size,
          estimatedDrawCalls: finalParts.length,
        },
      };
    },
  };
}
