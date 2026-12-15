// Terrain under the play city (ADR-26): a regular height grid in the play frame, sampled bilinearly.
// Pure and headless, shared by the physics, the scene and scripts/generate-track.ts.

/** Heights in meters, rows from north (smallest z) to south, columns from west (smallest x) to east. */
export interface TerrainGrid {
  readonly originX: number;
  readonly originZ: number;
  readonly stepX: number;
  readonly stepZ: number;
  readonly columns: number;
  readonly rows: number;
  readonly heights: readonly number[];
}

const clamp = (value: number, low: number, high: number): number => Math.min(high, Math.max(low, value));

/** Bilinear height at (x, z); outside the grid the border height continues flat. */
export function sampleTerrainHeight(grid: TerrainGrid, x: number, z: number): number {
  const column = clamp((x - grid.originX) / grid.stepX, 0, grid.columns - 1);
  const row = clamp((z - grid.originZ) / grid.stepZ, 0, grid.rows - 1);
  const left = Math.min(Math.floor(column), grid.columns - 2);
  const top = Math.min(Math.floor(row), grid.rows - 2);
  const across = column - left;
  const down = row - top;
  const heightAt = (rowIndex: number, columnIndex: number): number => grid.heights[rowIndex * grid.columns + columnIndex] ?? 0;
  const north = heightAt(top, left) * (1 - across) + heightAt(top, left + 1) * across;
  const south = heightAt(top + 1, left) * (1 - across) + heightAt(top + 1, left + 1) * across;
  return north * (1 - down) + south * down;
}
