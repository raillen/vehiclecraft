// Preloaded by `npm test` (node --import): loads the Manifold kernel once per test process before any car is generated (ADR-35).
import { loadSolidKernel } from '../src/generators/shared/solid';

await loadSolidKernel();
