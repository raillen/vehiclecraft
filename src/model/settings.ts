// Viewport/session display settings. Not part of the recipe: never exported, never in undo history.
export type ViewportBackgroundId = 'light-cyclorama' | 'studio-dark' | 'slate-neutral' | 'warm-atelier';

export type CameraPresetId = 'three-quarter' | 'front' | 'side' | 'back' | 'top';

export type CameraProjectionMode = 'perspective' | 'orthographic';

export type NavigationToolMode = 'orbit' | 'pan';

export type StudioThemeId = 'light' | 'dark';

/** How the Dirigir game drives (ADR-30): `arcade` holds a drift as a game state, `simcade` leaves it to the tires and the assists. */
export type DrivingStyleId = 'arcade' | 'simcade';

/** O modo Dirigir está desligado no estúdio: sem botão no dock e sem entrada pela sala do dinamômetro. O jogo, o HUD e a física seguem no código e nos testes. */
export const DRIVE_MODE_ENABLED = false;

export interface ViewportSettings {
  readonly showPreviewPane: boolean;
  /** Shows the full studio chrome (top bar, inspector, toolbars). False leaves only 3D + restore pill. */
  readonly showChrome: boolean;
  readonly showGrid: boolean;
  readonly showWireframe: boolean;
  readonly showBounds: boolean;
  readonly showPivots: boolean;
  readonly showSockets: boolean;
  /** Diegetic inspection points floating over the viewport parts. */
  readonly showInspectionPoints: boolean;
  readonly autoRotate: boolean;
  /** While an animation drives the vehicle: the camera turns with its heading (off = it only follows). */
  readonly cameraFollowsHeading: boolean;
  /** Driving on the circuit instead of the studio (ADR-18). */
  readonly playMode: boolean;
  /** The dynamometer room instead of the studio. Exclusive with `playMode`: turning one on turns the other off. */
  readonly dynoMode: boolean;
  /** The drive game's pause menu is open: the physics stands still. Only the `drive.pause` command sets it; leaving `playMode` clears it. */
  readonly drivePaused: boolean;
  /** The synthesized engine sound while driving or on the dynamometer (ADR-22). It starts only after a user gesture. */
  readonly engineSoundEnabled: boolean;
  /** Master volume of the engine sound, from 0 (silent) to 1. */
  readonly engineSoundVolume: number;
  /** Driving style of the Dirigir game, picked in its pause menu (ADR-30). */
  readonly drivingStyle: DrivingStyleId;
  readonly background: ViewportBackgroundId;
  readonly cameraProjection: CameraProjectionMode;
  readonly navigationTool: NavigationToolMode;
  readonly theme: StudioThemeId;
}

export const DEFAULT_VIEWPORT_SETTINGS: ViewportSettings = {
  showPreviewPane: true,
  showChrome: true,
  showGrid: true,
  showWireframe: false,
  showBounds: false,
  showPivots: false,
  showSockets: false,
  showInspectionPoints: true,
  autoRotate: false,
  cameraFollowsHeading: true,
  playMode: false,
  dynoMode: false,
  drivePaused: false,
  engineSoundEnabled: true,
  engineSoundVolume: 0.6,
  drivingStyle: 'arcade',
  background: 'light-cyclorama',
  cameraProjection: 'perspective',
  navigationTool: 'orbit',
  theme: 'light',
};

export interface BackgroundPreset {
  readonly id: ViewportBackgroundId;
  readonly label: string;
  readonly hexColor: string;
  readonly floorColor: string;
  readonly gridMajorColor: string;
  readonly gridMinorColor: string;
  readonly isLight: boolean;
}

// Values copied from PropCraft src/model/settings.ts so both studios look alike.
export const VIEWPORT_BACKGROUNDS: readonly BackgroundPreset[] = [
  { id: 'light-cyclorama', label: 'Estúdio Claro', hexColor: '#edf2f7', floorColor: '#e7eef5', gridMajorColor: '#cfd9e5', gridMinorColor: '#dde6f0', isLight: true },
  { id: 'studio-dark', label: 'Estúdio Escuro', hexColor: '#131720', floorColor: '#171c26', gridMajorColor: '#2d3648', gridMinorColor: '#1f2634', isLight: false },
  { id: 'slate-neutral', label: 'Ardósia Neutra', hexColor: '#232934', floorColor: '#282f3c', gridMajorColor: '#414b5d', gridMinorColor: '#313948', isLight: false },
  { id: 'warm-atelier', label: 'Ateliê Quente', hexColor: '#211d1a', floorColor: '#27221e', gridMajorColor: '#463c34', gridMinorColor: '#332c26', isLight: false },
];

export const CAMERA_PRESETS: readonly { readonly id: CameraPresetId; readonly label: string; readonly direction: readonly [number, number, number] }[] = [
  { id: 'three-quarter', label: '3/4', direction: [0.62, 0.32, 0.72] },
  { id: 'front', label: 'Frente', direction: [0, 0.12, 1] },
  { id: 'side', label: 'Lado', direction: [1, 0.1, 0] },
  { id: 'back', label: 'Trás', direction: [0, 0.15, -1] },
  { id: 'top', label: 'Topo', direction: [0, 1, 0.001] },
];

const BOOLEAN_KEYS = ['showPreviewPane', 'showChrome', 'showGrid', 'showWireframe', 'showBounds', 'showPivots', 'showSockets', 'showInspectionPoints', 'autoRotate', 'cameraFollowsHeading', 'playMode', 'dynoMode', 'engineSoundEnabled'] as const;

/** Validates a partial patch at the command boundary; returns an error string or the merged settings. */
export function mergeViewportSettings(current: ViewportSettings, patch: Record<string, unknown>): ViewportSettings | string {
  const next: Record<string, unknown> = { ...current };
  for (const [key, value] of Object.entries(patch)) {
    if ((BOOLEAN_KEYS as readonly string[]).includes(key)) {
      if (typeof value !== 'boolean') return `"${key}" precisa ser verdadeiro ou falso.`;
    } else if (key === 'drivePaused') {
      return '"drivePaused" não muda por aqui: use o comando drive.pause, que só vale dentro do modo Dirigir.';
    } else if (key === 'engineSoundVolume') {
      if (typeof value !== 'number' || !Number.isFinite(value) || value < 0 || value > 1) {
        return `"engineSoundVolume" precisa ser um número de 0 (mudo) a 1 (volume máximo).`;
      }
    } else if (key === 'drivingStyle') {
      if (value !== 'arcade' && value !== 'simcade') {
        return `Estilo de direção "${String(value)}" não existe. Use "arcade" (drift como estado do jogo) ou "simcade" (drift pelos pneus).`;
      }
    } else if (key === 'background') {
      if (!VIEWPORT_BACKGROUNDS.some((background) => background.id === value)) return `Fundo "${String(value)}" não existe.`;
    } else if (key === 'cameraProjection') {
      if (value !== 'perspective' && value !== 'orthographic') {
        return `Projeção "${String(value)}" não existe. Use "perspective" ou "orthographic".`;
      }
    } else if (key === 'navigationTool') {
      if (value !== 'orbit' && value !== 'pan') {
        return `Ferramenta de navegação "${String(value)}" não existe. Use "orbit" ou "pan".`;
      }
    } else if (key === 'theme') {
      if (value !== 'light' && value !== 'dark') {
        return `Tema "${String(value)}" não existe. Use "light" ou "dark".`;
      }
    } else {
      return `A configuração "${key}" não existe.`;
    }
    next[key] = value;
  }
  return resolveExclusiveModes(patch, next as unknown as ViewportSettings);
}

/** Driving and the dynamometer share the screen: the mode switched on by the patch wins, and both on in one patch is an error. */
function resolveExclusiveModes(patch: Record<string, unknown>, merged: ViewportSettings): ViewportSettings | string {
  if (patch['playMode'] === true && patch['dynoMode'] === true) return '`playMode` e `dynoMode` não podem ficar ligados ao mesmo tempo.';
  if (!merged.playMode && merged.drivePaused) return resolveExclusiveModes(patch, { ...merged, drivePaused: false });
  if (!merged.playMode || !merged.dynoMode) return merged;
  return patch['playMode'] === true ? { ...merged, dynoMode: false } : { ...merged, playMode: false };
}
