import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  convertUnitValue,
  diffCalendarDates,
  evaluateMathExpression,
  sampleGraphFunction,
  solvePolynomialEquation,
} from './omniaMath.ts';

describe('omniaMath', () => {
  it('evaluates scientific expressions with operator precedence, functions, and implicit multiplication', () => {
    assert.equal(evaluateMathExpression('2 + 3 * 4').value, 14);
    assert.equal(evaluateMathExpression('2(3 + 5)^2').value, 128);
    assert.equal(evaluateMathExpression('sqrt(81) + fact(4)').value, 33);
    assert.equal(evaluateMathExpression('sin(90)', {}, 'deg').value, 1);
    assert.equal(evaluateMathExpression('ln(e^3)').value, 3);
    assert.equal(evaluateMathExpression('unknownFn(5)').ok, false);
  });

  it('samples graph points across ranges cleanly', () => {
    const pts = sampleGraphFunction('x^2', -2, 2, 10);
    assert.equal(pts.length, 11);
    assert.equal(pts[0].y, 4);
    assert.equal(pts[5].y, 0);
    assert.equal(pts[10].y, 4);
  });

  it('solves linear, real quadratic, and complex quadratic equations', () => {
    const realQ = solvePolynomialEquation(1, -5, 6);
    assert.deepEqual(realQ.roots, ['x₁ = 3', 'x₂ = 2']);

    const complexQ = solvePolynomialEquation(1, 0, 4);
    assert.match(complexQ.roots[0], /\+ 2i/);

    const lin = solvePolynomialEquation(0, 2, -10);
    assert.deepEqual(lin.roots, ['x = 5']);
  });

  it('converts units across temperature, length, energy, and computes date spans', () => {
    assert.equal(convertUnitValue('Temperature', 'c', 'f', 100), 212);
    assert.equal(convertUnitValue('Length', 'km', 'm', 2.5), 2500);
    assert.equal(convertUnitValue('Data', 'GB', 'MB', 2), 2048);
    const diff = diffCalendarDates('2026-12-01', '2026-12-18');
    assert.equal(diff.days, 17);
    assert.equal(diff.weeks, 2);
    assert.equal(diff.remainingDays, 3);
  });
});
