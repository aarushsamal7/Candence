import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeAudioBandEnergy,
  computeCard3DTilt,
  computeMagneticPull,
  computeScrollLinkedProgress,
  getSpringTransitionConfig,
  splitKineticTokens,
} from './omniaMotion';

test('computeMagneticPull pulls inside radius and zeros outside', () => {
  const inside = computeMagneticPull(20, 0, 80, 10);
  assert.equal(inside.active, true);
  assert.ok(inside.x > 0 && inside.x <= 10);
  assert.equal(inside.y, 0);

  const outside = computeMagneticPull(120, 0, 80, 10);
  assert.deepEqual(outside, { x: 0, y: 0, active: false });
});

test('computeCard3DTilt clamps tilt angles and positions glare coordinates', () => {
  const center = computeCard3DTilt(0, 0, 100, 6);
  assert.equal(center.rotateX, 0);
  assert.equal(center.rotateY, 0);
  assert.equal(center.glareX, 50);
  assert.equal(center.glareY, 50);

  const edge = computeCard3DTilt(2, -2, 100, 6);
  assert.equal(edge.rotateY, 6);
  assert.equal(edge.rotateX, 6);
  assert.equal(edge.glareX, 100);
  assert.equal(edge.glareY, 0);
});

test('computeScrollLinkedProgress clamps cleanly to [0, 1]', () => {
  assert.equal(computeScrollLinkedProgress(0, 900, 1200, 400), 0);
  const mid = computeScrollLinkedProgress(500, 900, 800, 500);
  assert.ok(mid > 0.3 && mid < 0.6);
  assert.equal(computeScrollLinkedProgress(3000, 900, 400, 400), 1);
});

test('getSpringTransitionConfig produces distinct presets for profiles', () => {
  const elastic = getSpringTransitionConfig('elastic', 220, 90);
  const snappy = getSpringTransitionConfig('snappy', 220, 90);
  const minimal = getSpringTransitionConfig('minimal', 220, 90);

  assert.equal(elastic.type, 'spring');
  assert.equal(snappy.type, 'spring');
  assert.ok((elastic.damping ?? 0) < (snappy.damping ?? 0));
  assert.equal(minimal.type, 'tween');
  assert.ok(minimal.duration < elastic.duration);
});

test('splitKineticTokens splits words and characters accurately', () => {
  const words = splitKineticTokens('Hello OMNIA Studio', 'words');
  assert.equal(words.length, 5);
  assert.equal(words[1].isSpace, true);

  const chars = splitKineticTokens('Hi!', 'chars');
  assert.deepEqual(
    chars.map((c) => c.value),
    ['H', 'i', '!']
  );
});

test('computeAudioBandEnergy scales bands and handles empty bars', () => {
  assert.deepEqual(computeAudioBandEnergy([], 100), {
    bass: 0,
    mid: 0,
    treble: 0,
    average: 0,
  });

  const energy = computeAudioBandEnergy([80, 80, 50, 50, 20, 20], 100);
  assert.equal(energy.bass, 0.8);
  assert.equal(energy.mid, 0.5);
  assert.equal(energy.treble, 0.2);
});
