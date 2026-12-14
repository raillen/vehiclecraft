// Standard animation clips derived from pivots and light channels (ADR-09). Every family gets the same
// vocabulary for free: open/close per opening type, wheels spinning, steering sweep and light functions.
import type { AnimationClip, AnimationTrack, LightChannel, NamedPivot, PivotRole, VectorTuple } from '../../model/assets/contract';
import { clampSteerDegrees, DRIVE_PLAN, DRIVE_REFERENCE_WHEELBASE, DRIVE_KEY_RATE } from './drive-motion';

/** Where the vehicle faces and where the ground is, both already in asset space. */
export interface DriveFrame {
  readonly forward: VectorTuple;
  readonly groundY: number;
}

/**
 * Weaves left and right, runs straight, drifts through a half turn, comes back and turns round to park where it
 * started (route in drive-motion.ts, in meters for a 2.65 m wheelbase, scaled to this car). The body yaws about the
 * model origin, so the translation keeps the car's mid-wheelbase point on the planned path.
 */
function driveClip(pivots: readonly NamedPivot[], frame: DriveFrame): AnimationClip | null {
  const [fx, , fz] = frame.forward;
  const along = (pivot: NamedPivot): number => pivot.origin[0] * fx + pivot.origin[2] * fz;
  const leftward = (pivot: NamedPivot): number => pivot.origin[0] * fz - pivot.origin[2] * fx;
  const spin = pivots.filter((pivot) => pivot.role === 'wheel-spin');
  const rear = Math.min(...spin.map(along));
  const front = Math.max(...spin.map(along));
  if (!(front > rear)) return null;
  const scale = (front - rear) / DRIVE_REFERENCE_WHEELBASE;
  const midAlong = (front + rear) / 2;
  const midLeft = (Math.max(...spin.map(leftward)) + Math.min(...spin.map(leftward))) / 2;
  // The car's pivot point (mid-wheelbase) in the XZ plane, and the unit vectors ahead and to the left.
  const [cx, cz] = [midAlong * fx + midLeft * fz, midAlong * fz - midLeft * fx];
  const [lx, lz] = [fz, -fx];

  const { samples } = DRIVE_PLAN;
  const times = samples.map((_, index) => index / DRIVE_KEY_RATE);
  const degrees = (radians: number): number => (radians * 180) / Math.PI;
  const track = (target: AnimationTrack['target'], values: readonly number[]): AnimationTrack => ({ target, times, values, interpolation: 'LINEAR' });
  const translation = samples.flatMap(({ x, y, yaw }) => {
    const [ox, oz] = [(x * fx + y * lx) * scale, (x * fz + y * lz) * scale];
    // Rotating about the origin moves the pivot point; move it back onto the path.
    return [ox + cx - (cx * Math.cos(yaw) + cz * Math.sin(yaw)), 0, oz + cz - (cz * Math.cos(yaw) - cx * Math.sin(yaw))];
  });
  const wheels = spin.map((pivot) => {
    const roll = along(pivot) > midAlong ? 'rollFront' : 'rollRear';
    return track({ kind: 'pivot', id: pivot.id }, samples.map((sample) => degrees((sample[roll] * scale) / (pivot.origin[1] - frame.groundY))));
  });
  const steering = pivots
    .filter((pivot) => pivot.role === 'wheel-steer')
    .map((pivot) => track({ kind: 'pivot', id: pivot.id }, samples.map((sample) => clampSteerDegrees(degrees(sample.steer), pivot.limits))));
  const body = [track({ kind: 'root', path: 'translation' }, translation), track({ kind: 'root', path: 'yaw' }, samples.map((sample) => degrees(sample.yaw)))];
  return { name: 'drive', label: 'Dar uma volta', loop: false, featured: true, tracks: [...body, ...wheels, ...steering] };
}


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

/** Length of the showcase and whole wheel turns in it (≈ 700°/s), so that it repeats without a jump. */
const SHOWCASE_SECONDS = 3.6;
const SHOWCASE_WHEEL_TURNS = 7;

/** Doors swing open and shut once while the wheels spin. */
function showcaseClip(pivots: readonly NamedPivot[]): AnimationClip | null {
  const times = Array.from({ length: Math.round(SHOWCASE_SECONDS * DRIVE_KEY_RATE) + 1 }, (_, index) => index / DRIVE_KEY_RATE);
  const tracks: AnimationTrack[] = pivots
    .filter((pivot) => pivot.role === 'door-hinge' || pivot.role === 'wheel-spin')
    .map((pivot) => ({
      target: { kind: 'pivot', id: pivot.id },
      times,
      values: times.map((time) => (pivot.role === 'door-hinge'
        ? pivot.limits[1] * (0.5 - 0.5 * Math.cos((time / SHOWCASE_SECONDS) * Math.PI * 2))
        : (time / SHOWCASE_SECONDS) * SHOWCASE_WHEEL_TURNS * 360)),
      interpolation: 'LINEAR',
    }));
  return tracks.length > 0 ? { name: 'showcase', label: 'Vitrine: portas e rodas', loop: false, featured: true, tracks } : null;
}

export function buildStandardAnimations(pivots: readonly NamedPivot[], channels: readonly LightChannel[], frame: DriveFrame): AnimationClip[] {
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
    const drive = driveClip(pivots, frame);
    if (drive) clips.push(drive);
  }
  const showcase = showcaseClip(pivots);
  if (showcase) clips.push(showcase);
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
