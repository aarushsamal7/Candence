import test from 'node:test';
import assert from 'node:assert/strict';
import {
  FONT_STACKS,
  resolveBodyFontStack,
  resolveDisplayFontStack,
  resolveNumberFontStack,
} from './typography';

test('resolveNumberFontStack respects independent number font choices', () => {
  assert.equal(resolveNumberFontStack('arial', 'jetbrains-mono'), FONT_STACKS['jetbrains-mono']);
  assert.equal(resolveNumberFontStack('fraunces', 'arial'), FONT_STACKS.arial);
  assert.equal(resolveNumberFontStack('arial', 'plus-jakarta'), FONT_STACKS['plus-jakarta']);
});

test('resolveNumberFontStack follows body font when set to match', () => {
  assert.equal(resolveNumberFontStack('fraunces', 'match'), FONT_STACKS.fraunces);
  assert.equal(resolveNumberFontStack('dm-sans', 'match'), FONT_STACKS['dm-sans']);
  assert.equal(resolveNumberFontStack('arial', undefined), FONT_STACKS.arial);
});

test('resolveBodyFontStack and resolveDisplayFontStack fall back safely to Arial', () => {
  assert.equal(resolveBodyFontStack('arial'), FONT_STACKS.arial);
  assert.equal(resolveDisplayFontStack('arial'), FONT_STACKS.arial);
  assert.equal(resolveDisplayFontStack('fraunces'), FONT_STACKS.fraunces);
});
