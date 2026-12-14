// Gates of docs/ARCHITECTURE.md: layer direction, no cycles, families isolated from each other,
// modules unaware of families.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

const SRC = path.resolve(process.cwd(), 'src');

function collect(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return collect(full);
    return entry.name.endsWith('.ts') ? [full] : [];
  });
}

function importsOf(file: string): string[] {
  const source = fs.readFileSync(file, 'utf8');
  const specs: string[] = [];
  const pattern = /(?:import|export)\s+(?:type\s+)?(?:[\s\S]*?\s+from\s+)?['"]([^'"]+)['"]|import\(\s*['"]([^'"]+)['"]\s*\)/g;
  for (let match = pattern.exec(source); match; match = pattern.exec(source)) {
    const spec = match[1] ?? match[2];
    if (spec) specs.push(spec);
  }
  return specs;
}

function resolveImport(from: string, spec: string): string | null {
  if (!spec.startsWith('.')) return null;
  const base = path.resolve(path.dirname(from), spec);
  for (const candidate of [`${base}.ts`, path.join(base, 'index.ts'), base]) {
    if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) return candidate;
  }
  return null;
}

const rel = (file: string): string => path.relative(SRC, file).split(path.sep).join('/');
const layerOf = (file: string): string => {
  const first = rel(file).split('/')[0] ?? '';
  return first.endsWith('.ts') ? 'root' : first;
};

const ALLOWED: Readonly<Record<string, readonly string[]>> = {
  model: ['model', 'root'],
  core: ['core', 'model', 'root'],
  generators: ['generators', 'core', 'model', 'root'],
  export: ['export', 'core', 'model', 'root'],
  agent: ['agent', 'export', 'generators', 'core', 'model', 'root'],
  rendering: ['rendering', 'core', 'model', 'root'],
  ui: ['ui', 'rendering', 'agent', 'core', 'model', 'root'],
  root: ['root', 'ui', 'rendering', 'agent', 'export', 'generators', 'core', 'model'],
};

const FAMILY_CATEGORIES = ['ground', 'water', 'air', 'space'];

/** `ground/car` for files inside a family folder of generators or model/families, otherwise null. */
function familyOf(file: string): string | null {
  const parts = rel(file).split('/');
  if (parts[0] === 'generators' && FAMILY_CATEGORIES.includes(parts[1] ?? '')) return `${parts[1]}/${parts[2]?.replace(/\.ts$/, '')}`;
  if (parts[0] === 'model' && parts[1] === 'families') return `${parts[2]}/${parts[3]?.replace(/\.ts$/, '')}`;
  return null;
}

const files = collect(SRC);
const edges = files.map((file) => ({ file, targets: importsOf(file).map((spec) => resolveImport(file, spec)).filter((t): t is string => t !== null) }));

describe('architecture gates', () => {
  it('respects the layer dependency direction', () => {
    const violations = edges.flatMap(({ file, targets }) =>
      targets.filter((target) => !(ALLOWED[layerOf(file)] ?? []).includes(layerOf(target))).map((target) => `${rel(file)} -> ${rel(target)}`),
    );
    assert.deepEqual(violations, []);
  });

  it('has no import cycles', () => {
    const graph = new Map(edges.map(({ file, targets }) => [file, targets]));
    const cycles: string[] = [];
    const state = new Map<string, 'visiting' | 'done'>();
    const visit = (node: string, trail: string[]): void => {
      if (state.get(node) === 'done') return;
      if (state.get(node) === 'visiting') {
        cycles.push([...trail.slice(trail.indexOf(node)), node].map(rel).join(' -> '));
        return;
      }
      state.set(node, 'visiting');
      for (const next of graph.get(node) ?? []) visit(next, [...trail, node]);
      state.set(node, 'done');
    };
    for (const file of files) visit(file, []);
    assert.deepEqual(cycles, []);
  });

  it('never lets a family import another family', () => {
    const violations = edges.flatMap(({ file, targets }) => {
      const own = familyOf(file);
      if (!own) return [];
      return targets.filter((target) => {
        const other = familyOf(target);
        return other !== null && other !== own;
      }).map((target) => `${rel(file)} -> ${rel(target)}`);
    });
    assert.deepEqual(violations, []);
  });

  it('keeps capability modules unaware of families', () => {
    const moduleFiles = edges.filter(({ file }) => rel(file).startsWith('model/modules/') || rel(file).startsWith('generators/modules/'));
    const violations = moduleFiles.flatMap(({ file, targets }) =>
      targets.filter((target) => familyOf(target) !== null).map((target) => `${rel(file)} -> ${rel(target)}`),
    );
    assert.deepEqual(violations, []);
    for (const { file } of moduleFiles) {
      assert.doesNotMatch(fs.readFileSync(file, 'utf8'), /['"](ground|water|air|space)\.[a-z-]+['"]/, `${rel(file)} mentions a family id`);
    }
  });

  // `metadata.physics` is plain data in the contract (VehiclePhysicsSummary); the family fills it through the assembly options.
  it('keeps the asset contract free of physics and families, and the physics free of families', () => {
    const importsFrom = (layerPrefix: string, forbidden: (target: string) => boolean): string[] =>
      edges
        .filter(({ file }) => rel(file).startsWith(layerPrefix))
        .flatMap(({ file, targets }) => targets.filter(forbidden).map((target) => `${rel(file)} -> ${rel(target)}`));
    const isPhysics = (target: string): boolean => rel(target).startsWith('model/physics/');
    const isFamily = (target: string): boolean => familyOf(target) !== null;
    assert.deepEqual(importsFrom('model/assets/', (target) => isPhysics(target) || isFamily(target)), []);
    assert.deepEqual(importsFrom('model/physics/', isFamily), []);
  });

  it('keeps generators headless (no DOM, three, Math.random or clock)', () => {
    for (const file of files.filter((candidate) => ['generators', 'model', 'core', 'export'].includes(layerOf(candidate)))) {
      const source = fs.readFileSync(file, 'utf8');
      assert.doesNotMatch(source, /from ['"]three['"]|(?<![\w.'"`$])(?:document|window)\.|Math\.random|Date\.now|performance\.now/, rel(file));
    }
  });
});

describe('size budget of the car generator (Fase 1.5)', () => {
  /** Soft cap from docs/IMPLEMENTATION_PLAN.md §5: warns, never fails — split the file when it grows past it. */
  const SOFT_LINE_CAP = 350;
  it(`warns about files above ${SOFT_LINE_CAP} lines in generators/ground/car`, () => {
    const oversized = files
      .filter((file) => rel(file).startsWith('generators/ground/car/'))
      .map((file) => ({ file: rel(file), lines: fs.readFileSync(file, 'utf8').split('\n').length }))
      .filter(({ lines }) => lines > SOFT_LINE_CAP);
    for (const { file, lines } of oversized) console.warn(`aviso: ${file} tem ${lines} linhas (limite brando ${SOFT_LINE_CAP})`);
    assert.ok(Array.isArray(oversized));
  });
});
