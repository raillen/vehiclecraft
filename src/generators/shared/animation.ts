// Standard animation clips derived from pivots and light channels (ADR-09). Every family gets the same
// vocabulary for free: open/close per opening type, wheels spinning, steering sweep and light functions.
import type { AnimationClip, AnimationTrack, LightChannel, NamedPivot, PivotRole } from '../../model/assets/contract';

interface OpeningClip {
  readonly name: string;
  readonly label: string;
  readonly roles: readonly PivotRole[];
}

const OPENINGS: readonly OpeningClip[] = [
  { name: 'doors_open', label: 'Abrir portas', roles: ['door-hinge'] },
  { name: 'hood_open', label: 'Abrir capô', roles: ['hood-hinge'] },
  { name: 'headlamps_open', label: 'Abrir faróis escamoteáveis', roles: ['headlamp-hinge'] },
  { name: 'rear_open', label: 'Abrir porta-malas', roles: ['trunk-hinge', 'hatch-hinge', 'tailgate-hinge'] },
  { name: 'sunroof_open', label: 'Abrir teto solar', roles: ['sunroof-slide'] },
];

function openTrack(pivot: NamedPivot): AnimationTrack {
  return { target: { kind: 'pivot', id: pivot.id }, times: [0, 1.2], values: [0, pivot.limits[1]], interpolation: 'LINEAR' };
}

function lightTrack(channel: LightChannel, on: boolean): AnimationTrack {
  return { target: { kind: 'light', id: channel.id }, times: [0], values: [on ? 1 : 0], interpolation: 'STEP' };
}

function blinkTrack(channel: LightChannel): AnimationTrack {
  return { target: { kind: 'light', id: channel.id }, times: [0, 0.4, 0.8], values: [1, 0, 1], interpolation: 'STEP' };
}

export function buildStandardAnimations(pivots: readonly NamedPivot[], channels: readonly LightChannel[]): AnimationClip[] {
  const clips: AnimationClip[] = [];
  for (const opening of OPENINGS) {
    const tracks = pivots.filter((pivot) => opening.roles.includes(pivot.role)).map(openTrack);
    if (tracks.length > 0) clips.push({ name: opening.name, label: opening.label, loop: false, tracks });
  }
  const spin = pivots.filter((pivot) => pivot.role === 'wheel-spin');
  if (spin.length > 0) {
    // Four keys per turn keep quaternion interpolation unambiguous in every glTF player.
    clips.push({
      name: 'wheels_spin', label: 'Girar rodas', loop: true,
      tracks: spin.map((pivot) => ({ target: { kind: 'pivot', id: pivot.id }, times: [0, 0.25, 0.5, 0.75, 1], values: [0, 90, 180, 270, 360], interpolation: 'LINEAR' })),
    });
  }
  const steer = pivots.filter((pivot) => pivot.role === 'wheel-steer');
  if (steer.length > 0) {
    clips.push({
      name: 'steer_sweep', label: 'Esterçar', loop: true,
      tracks: steer.map((pivot) => ({ target: { kind: 'pivot', id: pivot.id }, times: [0, 1, 3, 4], values: [0, pivot.limits[1], pivot.limits[0], 0], interpolation: 'LINEAR' })),
    });
  }
  const find = (id: LightChannel['id']): LightChannel | undefined => channels.find((channel) => channel.id === id);
  const lights: readonly [string, string, readonly LightChannel['id'][]][] = [
    ['lights_low', 'Farol baixo', ['low-beam', 'tail']],
    ['lights_high', 'Farol alto', ['high-beam', 'low-beam', 'tail']],
    ['lights_brake', 'Freio', ['brake', 'tail']],
    ['lights_reverse', 'Ré', ['reverse']],
    ['lights_fog', 'Neblina', ['fog']],
  ];
  // Pop-up headlamps rise whenever a beam is lit, like the real mechanism.
  const popups = pivots.filter((pivot) => pivot.role === 'headlamp-hinge');
  for (const [name, label, ids] of lights) {
    const on = ids.map(find).filter((channel): channel is LightChannel => channel !== undefined);
    if (on.length === 0) continue;
    const off = channels.filter((channel) => !ids.includes(channel.id));
    const raise = ids.includes('low-beam') ? popups.map(openTrack) : [];
    clips.push({ name, label, loop: false, tracks: [...raise, ...on.map((channel) => lightTrack(channel, true)), ...off.map((channel) => lightTrack(channel, false))] });
  }
  const blinkers: readonly [string, string, readonly LightChannel['id'][]][] = [
    ['indicator_left', 'Seta esquerda', ['indicator-left']],
    ['indicator_right', 'Seta direita', ['indicator-right']],
    ['hazard', 'Pisca-alerta', ['indicator-left', 'indicator-right']],
  ];
  for (const [name, label, ids] of blinkers) {
    const blinking = ids.map(find).filter((channel): channel is LightChannel => channel !== undefined);
    if (blinking.length > 0) clips.push({ name, label, loop: true, tracks: blinking.map(blinkTrack) });
  }
  return clips;
}
