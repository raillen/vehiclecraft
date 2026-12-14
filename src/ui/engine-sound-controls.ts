// Liga/desliga e volume do som do motor (ADR-22): um switch e um slider, sem card próprio — quem hospeda (o HUD do
// Dirigir, a sala do dinamômetro) já está num cartão. Tudo sai por comando (`session.setViewport` no chamador);
// aqui só se pinta o estado que a sessão manda de volta.
import { createEl } from './dom';

export interface EngineSoundControlsCallbacks {
  readonly onEnabledChange: (isEnabled: boolean) => void;
  readonly onVolumeChange: (volume: number) => void;
}

export interface EngineSoundControls {
  readonly element: HTMLElement;
  setEnabled(isEnabled: boolean): void;
  setVolume(volume: number): void;
}

const PERCENT = 100;

export function createEngineSoundControls(callbacks: EngineSoundControlsCallbacks): EngineSoundControls {
  let isEnabled = true;

  const element = createEl('div', 'flex items-center gap-2');
  const toggle = createEl('button', '');
  toggle.type = 'button';
  toggle.setAttribute('role', 'switch');
  toggle.setAttribute('aria-label', 'Som do motor');
  const knob = createEl('span', '');
  toggle.appendChild(knob);
  const toggleLabel = createEl('span', 'text-xs font-semibold text-slate-700 dark:text-slate-200', 'Som do motor');

  const volume = createEl('input', 'w-24 cursor-pointer disabled:cursor-not-allowed disabled:opacity-40');
  volume.type = 'range';
  volume.min = '0';
  volume.max = String(PERCENT);
  volume.step = '1';
  volume.value = '60';
  volume.setAttribute('aria-label', 'Volume do som do motor');

  const paint = (): void => {
    toggle.className = `relative inline-flex h-5 w-9 shrink-0 cursor-pointer items-center rounded-full transition-colors ${isEnabled ? 'bg-[#0f6858] dark:bg-teal-500' : 'bg-slate-200 dark:bg-slate-700'}`;
    toggle.setAttribute('aria-checked', String(isEnabled));
    knob.className = `inline-block h-3.5 w-3.5 transform rounded-full bg-white shadow-xs transition-transform ${isEnabled ? 'translate-x-4.5' : 'translate-x-1'}`;
    volume.disabled = !isEnabled;
  };
  paint();

  toggle.addEventListener('click', () => {
    isEnabled = !isEnabled;
    paint();
    callbacks.onEnabledChange(isEnabled);
  });
  volume.addEventListener('input', () => callbacks.onVolumeChange(Number(volume.value) / PERCENT));
  // Soltar o slider devolve o foco ao documento: no Dirigir, as setas voltam a esterçar em vez de mexer no volume.
  volume.addEventListener('change', () => volume.blur());

  element.append(toggle, toggleLabel, volume);
  return {
    element,
    setEnabled(nextIsEnabled) {
      isEnabled = nextIsEnabled;
      paint();
    },
    setVolume(nextVolume) {
      if (document.activeElement === volume) return;
      volume.value = String(Math.round(nextVolume * PERCENT));
    },
  };
}
