// Pause menu of the Dirigir game (ADR-25): the only way back to the studio. Every button calls back into the shell, which
// dispatches the command (`drive.pause`, `drive.exit`, `session.setViewport`); this module only paints what the session sends.
import { createEl, FLOAT_CARD } from './dom';
import { createEngineSoundControls } from './engine-sound-controls';

export interface DrivePauseMenuCallbacks {
  readonly onResume: () => void;
  readonly onExit: () => void;
  readonly onEngineSoundEnabledChange: (isEnabled: boolean) => void;
  readonly onEngineSoundVolumeChange: (volume: number) => void;
  readonly onCameraFollowsHeadingChange: (follows: boolean) => void;
}

export interface DrivePauseMenuSettings {
  readonly engineSoundEnabled: boolean;
  readonly engineSoundVolume: number;
  readonly cameraFollowsHeading: boolean;
}

export interface DrivePauseMenu {
  readonly element: HTMLElement;
  /** Shows or hides the menu; opening moves focus to "Continuar". */
  setOpen(isOpen: boolean): void;
  setSettings(settings: DrivePauseMenuSettings): void;
}

const CONTROLS: readonly (readonly [keys: string, action: string])[] = [
  ['W / ↑', 'acelera'],
  ['S / ↓', 'freia e dá ré'],
  ['A D / ← →', 'viram'],
  ['Espaço / Shift', 'freio de mão'],
  ['Arrastar', 'olhar em volta'],
  ['Esc', 'pausa e continua'],
];

const SECTION_TITLE = 'text-[10.5px] font-bold uppercase tracking-wide text-slate-500 dark:text-slate-400';

export function createDrivePauseMenu(callbacks: DrivePauseMenuCallbacks): DrivePauseMenu {
  const element = createEl('div', 'hidden absolute inset-0 z-40 items-center justify-center bg-slate-950/55 p-4');
  const card = createEl('div', `${FLOAT_CARD} flex w-full max-w-sm flex-col gap-4 rounded-2xl p-5 text-slate-700 dark:text-slate-200`);
  card.setAttribute('role', 'dialog');
  card.setAttribute('aria-modal', 'true');
  card.setAttribute('aria-labelledby', 'drive-pause-title');
  const title = createEl('h2', 'text-lg font-bold text-slate-900 dark:text-white', 'Pausado');
  title.id = 'drive-pause-title';
  const subtitle = createEl('p', '-mt-3 text-xs text-slate-500 dark:text-slate-400', 'O carro espera parado onde está.');

  const resume = createEl('button', 'cursor-pointer rounded-xl bg-[#0f6858] px-4 py-2.5 text-sm font-bold text-white hover:bg-[#0b5648] dark:bg-teal-600 dark:hover:bg-teal-500', 'Continuar');
  resume.type = 'button';
  resume.addEventListener('click', callbacks.onResume);

  const soundSection = createEl('section', 'flex flex-col gap-2');
  const engineSound = createEngineSoundControls({ onEnabledChange: callbacks.onEngineSoundEnabledChange, onVolumeChange: callbacks.onEngineSoundVolumeChange });
  soundSection.append(createEl('h3', SECTION_TITLE, 'Som'), engineSound.element);

  const cameraSection = createEl('section', 'flex flex-col gap-2');
  let follows = true;
  const followsSwitch = createEl('button', 'flex cursor-pointer items-center justify-between gap-3 rounded-lg px-1 py-1 text-left text-xs font-semibold hover:bg-slate-50 dark:hover:bg-slate-800/70');
  followsSwitch.type = 'button';
  followsSwitch.setAttribute('role', 'switch');
  const followsTrack = createEl('span', '');
  const followsKnob = createEl('span', '');
  followsTrack.appendChild(followsKnob);
  followsSwitch.append(createEl('span', '', 'Câmera gira com o carro'), followsTrack);
  followsSwitch.addEventListener('click', () => callbacks.onCameraFollowsHeadingChange(!follows));
  const paintFollows = (): void => {
    followsSwitch.setAttribute('aria-checked', String(follows));
    followsTrack.className = `relative inline-flex h-5 w-9 shrink-0 items-center rounded-full transition-colors ${follows ? 'bg-[#0f6858] dark:bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'}`;
    followsKnob.className = `inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${follows ? 'translate-x-4.5' : 'translate-x-1'}`;
  };
  paintFollows();
  cameraSection.append(createEl('h3', SECTION_TITLE, 'Câmera'), followsSwitch);

  const controlsSection = createEl('section', 'flex flex-col gap-2');
  const controlsList = createEl('dl', 'grid grid-cols-[auto_1fr] gap-x-3 gap-y-1 text-xs');
  for (const [keys, action] of CONTROLS) {
    controlsList.append(createEl('dt', 'font-mono font-semibold text-slate-900 dark:text-slate-100', keys), createEl('dd', 'text-slate-600 dark:text-slate-300', action));
  }
  controlsSection.append(createEl('h3', SECTION_TITLE, 'Controles'), controlsList);

  const exit = createEl('button', 'cursor-pointer rounded-xl border border-slate-300 px-4 py-2 text-sm font-semibold text-slate-800 hover:bg-slate-50 dark:border-slate-600 dark:text-slate-100 dark:hover:bg-slate-800', 'Sair para o estúdio');
  exit.type = 'button';
  exit.addEventListener('click', callbacks.onExit);

  card.append(title, subtitle, resume, soundSection, cameraSection, controlsSection, exit);
  element.appendChild(card);

  // Keep Tab inside the dialog while it is open.
  card.addEventListener('keydown', (event) => {
    if (event.key !== 'Tab') return;
    const focusable = [...card.querySelectorAll<HTMLElement>('button, input')].filter((item) => !item.hasAttribute('disabled'));
    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    if (!first || !last) return;
    if (event.shiftKey && document.activeElement === first) {
      event.preventDefault();
      last.focus();
    } else if (!event.shiftKey && document.activeElement === last) {
      event.preventDefault();
      first.focus();
    }
  });

  let isOpen = false;
  return {
    element,
    setOpen(nextIsOpen) {
      if (nextIsOpen === isOpen) return;
      isOpen = nextIsOpen;
      element.classList.toggle('hidden', !isOpen);
      element.classList.toggle('flex', isOpen);
      if (isOpen) resume.focus();
      else if (card.contains(document.activeElement)) (document.activeElement as HTMLElement).blur();
    },
    setSettings(settings) {
      engineSound.setEnabled(settings.engineSoundEnabled);
      engineSound.setVolume(settings.engineSoundVolume);
      follows = settings.cameraFollowsHeading;
      paintFollows();
    },
  };
}
