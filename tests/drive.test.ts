// Drive clip (ADR-17): one full circle, nose first, back at home; wheels steer into the turn and roll without slipping.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { exportAssetToGlb } from '../src/export/glb';
import { DRIVE_SECONDS, launchCurve } from '../src/generators/shared/drive-motion';
import type { AnimationTrack } from '../src/model/assets/contract';
import { clipTime, sampleTrack } from '../src/model/pose';
import { generateValid, recipeWith } from './helpers';

const driveOf = (parameters: Record<string, unknown> = {}) => {
  const asset = generateValid(recipeWith(parameters as never));
  const clip = asset.metadata.animations.find((candidate) => candidate.name === 'drive');
  assert.ok(clip);
  const root = (path: 'translation' | 'yaw'): AnimationTrack => {
    const track = clip.tracks.find((candidate) => candidate.target.kind === 'root' && candidate.target.path === path);
    assert.ok(track);
    return track;
  };
  return { asset, clip, move: root('translation'), yaw: root('yaw') };
};
const at = (track: AnimationTrack, seconds: number): [number, number] => [sampleTrack(track, seconds, 0), sampleTrack(track, seconds, 2)];

describe('drive clip', () => {
  it('has a launch curve that starts at 0, ends at 1 and never goes back', () => {
    const samples = Array.from({ length: 101 }, (_, index) => launchCurve(index / 100));
    assert.ok(Math.abs(samples[0] ?? 1) < 1e-9 && Math.abs((samples.at(-1) ?? 0) - 1) < 1e-9);
    samples.slice(1).forEach((value, index) => assert.ok(value >= (samples[index] ?? 0) - 1e-9, `goes back at ${index}%`));
  });

  it('lasts 8 s, turns exactly one lap and ends where it started', () => {
    const { clip, move, yaw } = driveOf();
    assert.equal(clip.loop, false);
    assert.equal(move.times.at(-1), DRIVE_SECONDS);
    assert.deepEqual([...at(move, 0), sampleTrack(yaw, 0)], [0, 0, 0]);
    assert.ok(Math.hypot(...at(move, DRIVE_SECONDS)) < 1e-9);
    assert.ok(Math.abs(sampleTrack(yaw, DRIVE_SECONDS) - 360) < 1e-9);
  });

  it('follows a circle: half a lap is a diameter away, and every key is on it', () => {
    const { move } = driveOf();
    const far = at(move, DRIVE_SECONDS / 2);
    const diameter = Math.hypot(...far);
    assert.ok(diameter > 8, `diameter ${diameter}`);
    // Origin and half-lap are opposite points (the car rotates rigidly), so their midpoint is the center.
    for (const time of move.times) {
      const [x, z] = at(move, time);
      assert.ok(Math.abs(Math.hypot(x - far[0] / 2, z - far[1] / 2) - diameter / 2) < 1e-6);
    }
  });

  it('steers the front wheels into the turn and rolls every wheel by its own path', () => {
    const { asset, clip, move, yaw } = driveOf();
    const [farX, farZ] = at(move, DRIVE_SECONDS / 2);
    let steered = 0;
    for (const track of clip.tracks) {
      if (track.target.kind !== 'pivot') continue;
      const { id } = track.target;
      const pivot = asset.metadata.pivots.find((candidate) => candidate.id === id);
      assert.ok(pivot);
      if (pivot.role === 'wheel-steer') {
        steered += 1;
        const angle = sampleTrack(track, DRIVE_SECONDS / 2);
        assert.ok(angle > 15 && angle <= pivot.limits[1], `steer ${angle}`);
        assert.ok(Math.abs(sampleTrack(track, DRIVE_SECONDS)) < 1e-9);
        continue;
      }
      const path = Math.hypot(pivot.origin[0] - farX / 2, pivot.origin[2] - farZ / 2);
      const radius = pivot.origin[1];
      track.values.forEach((degrees, index) => {
        assert.ok(Math.abs(degrees * radius - (yaw.values[index] ?? 0) * path) < 1e-6);
        assert.ok(Math.abs(degrees - (track.values[index - 1] ?? degrees)) < 180);
      });
    }
    assert.equal(steered, 2);
  });

  it('follows the forward axis and the scale of the asset', () => {
    const normal = driveOf();
    const turned = driveOf({ 'base.forwardAxis': '+x', 'base.scaleMultiplier': 2 });
    const half = DRIVE_SECONDS / 2;
    assert.ok(Math.abs(Math.hypot(...at(turned.move, half)) - 2 * Math.hypot(...at(normal.move, half))) < 1e-6);
    assert.ok(at(turned.move, 1)[0] > 0, 'starts along +x');
  });

  it('is exported in the GLB as translation and rotation of the root node', () => {
    const bytes = exportAssetToGlb(driveOf().asset);
    const length = new DataView(bytes.buffer, bytes.byteOffset).getUint32(12, true);
    const gltf = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + length))) as { animations: { name: string; channels: { target: { node: number; path: string } }[] }[] };
    const root = gltf.animations.find((animation) => animation.name === 'drive')?.channels.filter((channel) => channel.target.node === 0);
    assert.deepEqual(root?.map((channel) => channel.target.path), ['translation', 'rotation']);
  });

  it('plays, pauses and loops by name through pose.set, which rejects bad input', () => {
    const agent = createStudioAgent();
    const set = (pose: Record<string, unknown>): boolean => agent.registry.dispatch('pose.set', { pose }).ok;
    const state = () => agent.getSnapshot().pose;
    assert.ok(set({ clip: 'drive', loops: { drive: true } }));
    assert.deepEqual([state().clip, state().paused, state().loops], ['drive', false, { drive: true }]);
    assert.ok(set({ paused: true }));
    assert.equal(state().paused, true);
    assert.ok(set({ clip: 'showcase' }));
    assert.equal(state().paused, false, 'a new clip starts running');
    for (const bad of [{ clip: 'voar' }, { paused: 'sim' }, { loops: { voar: true } }, { loops: { drive: 'sim' } }, { loops: true }]) assert.equal(set(bad), false, JSON.stringify(bad));
    assert.ok(set({ clip: null }));
    assert.deepEqual([state().clip, state().loops], [null, { drive: true }]);
  });

  it('lists only the two made animations as featured', () => {
    const featured = driveOf().asset.metadata.animations.filter((clip) => clip.featured).map((clip) => clip.name);
    assert.deepEqual(featured, ['drive', 'showcase']);
  });

  it('has a camera setting for following the heading', () => {
    const agent = createStudioAgent();
    assert.equal(agent.getSnapshot().viewport.cameraFollowsHeading, true);
    assert.equal(agent.registry.dispatch('session.setViewport', { viewport: { cameraFollowsHeading: false } }).ok, true);
    assert.equal(agent.registry.dispatch('session.setViewport', { viewport: { cameraFollowsHeading: 'não' } }).ok, false);
  });
});

describe('clip playback time', () => {
  const clips = driveOf().asset.metadata.animations;
  const named = (name: string) => {
    const clip = clips.find((candidate) => candidate.name === name);
    assert.ok(clip, name);
    return clip;
  };

  it('ends the lap after 8 s, or restarts it when looping', () => {
    assert.deepEqual(clipTime(named('drive'), 9, false), { time: DRIVE_SECONDS, done: true });
    assert.deepEqual(clipTime(named('drive'), 9, true), { time: 1, done: false });
  });

  it('ends the showcase after one wave, or repeats it without a jump', () => {
    const clip = named('showcase');
    assert.deepEqual(clipTime(clip, 4, false), { time: 3.6, done: true });
    assert.ok(Math.abs(clipTime(clip, 4, true).time - 0.4) < 1e-9);
    for (const track of clip.tracks) assert.ok(Math.abs(((track.values.at(-1) ?? 0) - (track.values[0] ?? 0)) % 360) < 1e-6);
  });

  it('holds an opening when played once and goes back and forth when looping', () => {
    assert.deepEqual(clipTime(named('doors_open'), 5, false), { time: 1.2, done: false });
    assert.ok(Math.abs(clipTime(named('doors_open'), 1.8, true).time - 0.6) < 1e-9);
  });

  it('keeps cyclic clips looping on their own', () => {
    assert.ok(Math.abs(clipTime(named('wheels_spin'), 2.25, false).time - 0.25) < 1e-9);
  });
});
