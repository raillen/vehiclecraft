// Exporta os carros e o circuito do jogo C++ para `game/assets/generated/` (ignorado pelo git).
// Rode com `npm run game:assets`.
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { exportAssetToGlb } from '../src/export/glb';
import { buildCircuitGameContract, buildVehicleGameContract, GAME_CAR_PRESET_IDS } from '../src/export/game-contract';
import { generateValid, PRESETS, presetRecipe } from '../tests/helpers';
import { loadSolidKernel } from '../src/generators/shared/solid';

await loadSolidKernel();

const outputDirectory = join(process.cwd(), 'game', 'assets', 'generated');
mkdirSync(outputDirectory, { recursive: true });

for (const presetId of GAME_CAR_PRESET_IDS) {
  const preset = PRESETS.find((entry) => entry.id === presetId);
  if (!preset) throw new Error(`preset do jogo não encontrado: ${presetId}`);
  const asset = generateValid(presetRecipe(preset));
  const contract = buildVehicleGameContract(asset, preset.label);
  writeFileSync(join(outputDirectory, contract.glbFileName), exportAssetToGlb(asset));
  writeFileSync(join(outputDirectory, `${contract.id}.vehicle.json`), JSON.stringify(contract, null, 1));
  console.log(`exportado ${contract.id} (${contract.physics?.drivenAxles ?? 'sem física'})`);
}

writeFileSync(join(outputDirectory, 'circuit.json'), JSON.stringify(buildCircuitGameContract(), null, 1));
console.log(`exportado circuit.json em ${outputDirectory}`);
