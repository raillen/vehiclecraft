// ADR-35 spike runner (Node): WASM init cost, build time and run-to-run repeatability of the engine block.
// Usage: npx tsx scripts/spike-manifold.ts [--runs 50]
import { performance } from 'node:perf_hooks';
import Module from 'manifold-3d';
import { reportEngineBlock, type EngineBlockReport } from './spikes/manifold-engine-block';

const runsArgument = process.argv.indexOf('--runs');
const runs = runsArgument >= 0 ? Number(process.argv[runsArgument + 1]) : 50;

const initStart = performance.now();
const toplevel = await Module();
toplevel.setup();
const initMilliseconds = performance.now() - initStart;

const reports: EngineBlockReport[] = [];
const buildMilliseconds: number[] = [];
for (let run = 0; run < runs; run += 1) {
  const start = performance.now();
  reports.push(reportEngineBlock(toplevel));
  buildMilliseconds.push(performance.now() - start);
}

const sorted = [...buildMilliseconds].sort((a, b) => a - b);
const first = reports[0];
if (!first) throw new Error('no run');
const distinctExactHashes = new Set(reports.map((report) => report.exactHash));
const distinctSmoothedHashes = new Set(reports.map((report) => report.smoothedExactHash));
console.log(
  JSON.stringify(
    {
      environment: `node ${process.version}`,
      initMilliseconds: Number(initMilliseconds.toFixed(1)),
      firstBuildMilliseconds: Number((buildMilliseconds[0] ?? 0).toFixed(2)),
      medianBuildMilliseconds: Number((sorted[Math.floor(sorted.length / 2)] ?? 0).toFixed(2)),
      runs,
      distinctExactHashes: distinctExactHashes.size,
      distinctSmoothedHashes: distinctSmoothedHashes.size,
      report: first,
    },
    null,
    2,
  ),
);
