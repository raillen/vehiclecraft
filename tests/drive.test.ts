// Drive clip (ADR-17): weaves, runs straight, drifts through a half turn and comes back to park where it started.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createStudioAgent } from '../src/agent/commands';
import { exportAssetToGlb } from '../src/export/glb';
import { DRIVE_PLAN, DRIVE_SECONDS } from '../src/generators/shared/drive-motion';
import type { AnimationTrack } from '../src/model/assets/contract';
import { clipTime, sampleTrack } from '../src/model/pose';
import { CAR_MAX_STEER_DEGREES } from '../src/model/families/ground/car';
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

describe('drive plan', () => {
  const { samples, seconds } = DRIVE_PLAN;
  const deg = (radians: number): number => (radians * 180) / Math.PI;

  it('starts and ends parked at home, facing the way it started, and lasts well over 8 s', () => {
    const [first, last] = [samples[0], samples.at(-1)];
    assert.ok(first && last);
    assert.deepEqual([first.x, first.y, first.yaw, first.speed], [0, 0, 0, 0]);
    assert.deepEqual([last.x, last.y, last.speed], [0, 0, 0]);
    assert.ok(Math.abs(deg(last.yaw) - 360) < 1e-9);
    assert.equal(seconds, DRIVE_SECONDS);
    assert.ok(seconds > 12 && seconds < 30, `duration ${seconds}`);
  });

  it('weaves to both sides, then runs straight ahead before the turn', () => {
    const weave = samples.filter((sample) => sample.heading < 0.6 && sample.x < 30);
    assert.ok(Math.max(...weave.map((sample) => sample.y)) > 1.5, 'reaches left');
    assert.ok(Math.min(...weave.map((sample) => sample.y)) < -1.5, 'reaches right');
    assert.ok(samples.some((sample) => Math.abs(sample.y) < 1e-9 && sample.x > 36 && sample.speed > 8), 'straight leg');
  });

  it('drifts: the nose points further into the turn than the motion, with opposite lock', () => {
    const drift = samples.reduce((best, sample) => (sample.slip > best.slip ? sample : best));
    assert.ok(deg(drift.slip) > 30, `slip ${deg(drift.slip)}`);
    assert.ok(drift.steer < 0, 'counter-steer');
    assert.ok(drift.rollRear > drift.rollFront * 0.99);
    assert.ok(deg(Math.max(...samples.map((sample) => Math.abs(sample.steer)))) <= CAR_MAX_STEER_DEGREES + 1e-9);
  });

  it('drives smoothly: no jump in position, heading or wheel roll between two frames', () => {
    samples.slice(1).forEach((sample, index) => {
      const before = samples[index];
      assert.ok(before);
      assert.ok(Math.hypot(sample.x - before.x, sample.y - before.y) < 0.6, `jump at ${index}`);
      assert.ok(Math.abs(sample.yaw - before.yaw) < 0.2, `turn at ${index}`);
      assert.ok(sample.rollFront >= before.rollFront && sample.rollRear >= before.rollRear);
    });
  });
});

describe('drive clip', () => {
  it('lasts as long as the plan and ends where it started, turned a full lap', () => {
    const { clip, move, yaw } = driveOf();
    assert.equal(clip.loop, false);
    assert.equal(move.times.at(-1), DRIVE_SECONDS);
    assert.deepEqual([...at(move, 0), sampleTrack(yaw, 0)], [0, 0, 0]);
    assert.ok(Math.hypot(...at(move, DRIVE_SECONDS)) < 1e-9);
    assert.ok(Math.abs(sampleTrack(yaw, DRIVE_SECONDS) - 360) < 1e-9);
  });

  it('rolls every wheel forward without half-turn jumps, and steers within the pivot limits', () => {
    const { asset, clip } = driveOf();
    let steered = 0;
    let spun = 0;
    for (const track of clip.tracks) {
      if (track.target.kind !== 'pivot') continue;
      const { id } = track.target;
      const pivot = asset.metadata.pivots.find((candidate) => candidate.id === id);
      assert.ok(pivot);
      if (pivot.role === 'wheel-steer') {
        steered += 1;
        assert.ok(track.values.every((angle) => angle >= pivot.limits[0] - 1e-9 && angle <= pivot.limits[1] + 1e-9));
        assert.ok(Math.abs(track.values.at(-1) ?? 1) < 1e-9);
      } else if (pivot.role === 'wheel-spin') {
        spun += 1;
        track.values.slice(1).forEach((degrees, index) => {
          const step = degrees - (track.values[index] ?? degrees);
          assert.ok(step >= 0 && step < 180, `wheel step ${step}`);
        });
      }
    }
    assert.deepEqual([steered, spun], [2, 4]);
  });

  it('follows the forward axis and the scale of the asset', () => {
    const normal = driveOf();
    const turned = driveOf({ 'base.forwardAxis': '+x', 'base.scaleMultiplier': 2 });
    const third = DRIVE_SECONDS / 3;
    assert.ok(Math.abs(Math.hypot(...at(turned.move, third)) - 2 * Math.hypot(...at(normal.move, third))) < 1e-6);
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

  it('starts in the arcade driving style, switches to sim-cade and refuses a style that does not exist', () => {
    const agent = createStudioAgent();
    assert.equal(agent.getSnapshot().viewport.drivingStyle, 'arcade');
    assert.equal(agent.registry.dispatch('session.setViewport', { viewport: { drivingStyle: 'simcade' } }).ok, true);
    assert.equal(agent.getSnapshot().viewport.drivingStyle, 'simcade');
    const rejected = agent.registry.dispatch('session.setViewport', { viewport: { drivingStyle: 'simulação' } });
    assert.equal(rejected.ok, false);
    assert.match(rejected.diagnostics[0]?.message ?? '', /Estilo de direção/);
    assert.equal(agent.getSnapshot().viewport.drivingStyle, 'simcade');
  });
});

describe('clip playback time', () => {
  const clips = driveOf().asset.metadata.animations;
  const named = (name: string) => {
    const clip = clips.find((candidate) => candidate.name === name);
    assert.ok(clip, name);
    return clip;
  };

  it('ends the route when played once, or restarts it when looping', () => {
    assert.deepEqual(clipTime(named('drive'), DRIVE_SECONDS + 1, false), { time: DRIVE_SECONDS, done: true });
    assert.deepEqual(clipTime(named('drive'), DRIVE_SECONDS + 1, true), { time: 1, done: false });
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
