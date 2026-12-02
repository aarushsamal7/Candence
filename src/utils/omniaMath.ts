// Safe recursive-descent math parser, graphing sampler, equation solver, and unit converter

export interface EvalResult {
  ok: boolean;
  value?: number;
  formatted?: string;
  error?: string;
}

type Token =
  | { type: 'num'; value: number }
  | { type: 'ident'; value: string }
  | { type: 'op'; value: string }
  | { type: 'paren'; value: '(' | ')' | ',' };

const CONSTANTS: Record<string, number> = {
  pi: Math.PI,
  e: Math.E,
  tau: Math.PI * 2,
  phi: (1 + Math.sqrt(5)) / 2,
  c: 299792458,
  g: 9.80665,
};

function factorial(n: number): number {
  if (!Number.isInteger(n) || n < 0 || n > 170) return NaN;
  let res = 1;
  for (let i = 2; i <= n; i++) res *= i;
  return res;
}

function tokenize(expr: string): Token[] {
  const tokens: Token[] = [];
  let i = 0;
  const s = expr.replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-');

  while (i < s.length) {
    const ch = s[i];
    if (/\s/.test(ch)) {
      i++;
      continue;
    }
    if (/\d|\./.test(ch)) {
      let numStr = '';
      while (i < s.length && /[\d.]/.test(s[i])) {
        numStr += s[i++];
      }
      if ((s[i] === 'e' || s[i] === 'E') && /[+\-\d]/.test(s[i + 1] || '')) {
        numStr += s[i++];
        if (s[i] === '+' || s[i] === '-') numStr += s[i++];
        while (i < s.length && /\d/.test(s[i])) numStr += s[i++];
      }
      const val = Number(numStr);
      if (Number.isNaN(val)) throw new Error(`Invalid number "${numStr}"`);
      tokens.push({ type: 'num', value: val });
      continue;
    }
    if (/[a-zA-Z_]/.test(ch)) {
      let id = '';
      while (i < s.length && /[a-zA-Z0-9_]/.test(s[i])) {
        id += s[i++];
      }
      tokens.push({ type: 'ident', value: id.toLowerCase() });
      continue;
    }
    if (ch === '(' || ch === ')' || ch === ',') {
      tokens.push({ type: 'paren', value: ch });
      i++;
      continue;
    }
    if ('+-*/^%!'.includes(ch)) {
      tokens.push({ type: 'op', value: ch });
      i++;
      continue;
    }
    throw new Error(`Unexpected character "${ch}"`);
  }

  // Insert implicit multiplication: `2x`, `2(x+1)`, `)x`, `)(`, `x(` where x is not a known function
  const FUNCTIONS = new Set([
    'sin', 'cos', 'tan', 'asin', 'acos', 'atan',
    'sinh', 'cosh', 'tanh', 'sqrt', 'cbrt', 'abs',
    'ln', 'log', 'log10', 'log2', 'exp', 'floor',
    'ceil', 'round', 'min', 'max', 'pow', 'fact',
  ]);

  const out: Token[] = [];
  for (let k = 0; k < tokens.length; k++) {
    const curr = tokens[k];
    const prev = out[out.length - 1];
    if (prev) {
      const prevIsValue =
        prev.type === 'num' ||
        (prev.type === 'paren' && prev.value === ')') ||
        (prev.type === 'ident' && !FUNCTIONS.has(prev.value)) ||
        (prev.type === 'op' && prev.value === '!');
      const currStartsValue =
        curr.type === 'num' ||
        curr.type === 'ident' ||
        (curr.type === 'paren' && curr.value === '(');
      if (prevIsValue && currStartsValue) {
        out.push({ type: 'op', value: '*' });
      }
    }
    out.push(curr);
  }
  return out;
}

export function evaluateMathExpression(
  expression: string,
  variables: Record<string, number> = {},
  angleMode: 'rad' | 'deg' = 'rad'
): EvalResult {
  const trimmed = expression.trim();
  if (!trimmed) return { ok: false, error: 'Enter an expression' };

  try {
    const tokens = tokenize(trimmed);
    let pos = 0;

    const peek = (): Token | undefined => tokens[pos];
    const consume = (): Token => tokens[pos++];

    const toRad = (v: number) => (angleMode === 'deg' ? (v * Math.PI) / 180 : v);
    const fromRad = (v: number) => (angleMode === 'deg' ? (v * 180) / Math.PI : v);

    const callFn = (name: string, args: number[]): number => {
      switch (name) {
        case 'sin': return Math.sin(toRad(args[0]));
        case 'cos': return Math.cos(toRad(args[0]));
        case 'tan': return Math.tan(toRad(args[0]));
        case 'asin': return fromRad(Math.asin(args[0]));
        case 'acos': return fromRad(Math.acos(args[0]));
        case 'atan': return fromRad(Math.atan(args[0]));
        case 'sinh': return Math.sinh(args[0]);
        case 'cosh': return Math.cosh(args[0]);
        case 'tanh': return Math.tanh(args[0]);
        case 'sqrt': return Math.sqrt(args[0]);
        case 'cbrt': return Math.cbrt(args[0]);
        case 'abs': return Math.abs(args[0]);
        case 'ln': return Math.log(args[0]);
        case 'log':
        case 'log10': return Math.log10(args[0]);
        case 'log2': return Math.log2(args[0]);
        case 'exp': return Math.exp(args[0]);
        case 'floor': return Math.floor(args[0]);
        case 'ceil': return Math.ceil(args[0]);
        case 'round': return Math.round(args[0]);
        case 'fact': return factorial(args[0]);
        case 'min': return Math.min(...args);
        case 'max': return Math.max(...args);
        case 'pow': return Math.pow(args[0], args[1] ?? 1);
        default: throw new Error(`Unknown function "${name}"`);
      }
    };

    const parseExpr = (): number => parseAddSub();

    const parseAddSub = (): number => {
      let left = parseMulDiv();
      while (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
        const op = consume().value;
        const right = parseMulDiv();
        left = op === '+' ? left + right : left - right;
      }
      return left;
    };

    const parseMulDiv = (): number => {
      let left = parseUnary();
      while (
        peek()?.type === 'op' &&
        (peek()!.value === '*' || peek()!.value === '/' || peek()!.value === '%')
      ) {
        const op = consume().value;
        const right = parseUnary();
        if (op === '*') left *= right;
        else if (op === '/') left /= right;
        else left %= right;
      }
      return left;
    };

    const parseUnary = (): number => {
      if (peek()?.type === 'op' && (peek()!.value === '+' || peek()!.value === '-')) {
        const op = consume().value;
        const val = parseUnary();
        return op === '-' ? -val : val;
      }
      return parsePower();
    };

    const parsePower = (): number => {
      const base = parsePostfix();
      if (peek()?.type === 'op' && peek()!.value === '^') {
        consume();
        const exp = parseUnary();
        return Math.pow(base, exp);
      }
      return base;
    };

    const parsePostfix = (): number => {
      let val = parsePrimary();
      while (peek()?.type === 'op' && peek()!.value === '!') {
        consume();
        val = factorial(val);
      }
      return val;
    };

    const parsePrimary = (): number => {
      const t = peek();
      if (!t) throw new Error('Unexpected end of expression');
      if (t.type === 'num') {
        consume();
        return t.value;
      }
      if (t.type === 'paren' && t.value === '(') {
        consume();
        const val = parseExpr();
        const closing = consume();
        if (!closing || closing.type !== 'paren' || closing.value !== ')') {
          throw new Error('Missing closing parenthesis');
        }
        return val;
      }
      if (t.type === 'ident') {
        consume();
        if (peek()?.type === 'paren' && peek()!.value === '(') {
          consume();
          const args: number[] = [];
          if (!(peek()?.type === 'paren' && peek()!.value === ')')) {
            args.push(parseExpr());
            while (peek()?.type === 'paren' && peek()!.value === ',') {
              consume();
              args.push(parseExpr());
            }
          }
          const closing = consume();
          if (!closing || closing.type !== 'paren' || closing.value !== ')') {
            throw new Error(`Missing ')' after ${t.value}`);
          }
          return callFn(t.value, args);
        }
        if (t.value in variables) return variables[t.value];
        if (t.value in CONSTANTS) return CONSTANTS[t.value];
        throw new Error(`Unknown symbol "${t.value}"`);
      }
      throw new Error('Invalid syntax');
    };

    const result = parseExpr();
    if (pos < tokens.length) throw new Error('Unexpected trailing input');
    if (!Number.isFinite(result)) return { ok: false, error: 'Undefined / Infinity' };

    const rounded = Math.abs(result) < 1e-12 ? 0 : Number(result.toPrecision(12));
    return { ok: true, value: rounded, formatted: String(rounded) };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Invalid expression' };
  }
}

export function sampleGraphFunction(
  expr: string,
  xMin: number,
  xMax: number,
  steps = 240
): Array<{ x: number; y: number | null }> {
  const pts: Array<{ x: number; y: number | null }> = [];
  const step = (xMax - xMin) / Math.max(10, steps);
  for (let i = 0; i <= steps; i++) {
    const x = xMin + i * step;
    const res = evaluateMathExpression(expr, { x });
    pts.push({
      x,
      y: res.ok && res.value !== undefined && Math.abs(res.value) < 1e6 ? res.value : null,
    });
  }
  return pts;
}

export interface EquationSolution {
  kind: 'linear' | 'quadratic';
  summary: string;
  roots: string[];
  discriminant?: number;
  vertex?: { x: number; y: number };
}

export function solvePolynomialEquation(a: number, b: number, c: number): EquationSolution {
  if (Math.abs(a) < 1e-12) {
    if (Math.abs(b) < 1e-12) {
      return {
        kind: 'linear',
        summary: Math.abs(c) < 1e-12 ? 'Infinite solutions (0 = 0)' : 'No solution (contradiction)',
        roots: [],
      };
    }
    const root = -c / b;
    const clean = Number(root.toPrecision(8));
    return {
      kind: 'linear',
      summary: `Linear root: x = ${clean}`,
      roots: [`x = ${clean}`],
    };
  }

  const d = b * b - 4 * a * c;
  const vx = Number((-b / (2 * a)).toPrecision(6));
  const vy = Number((a * vx * vx + b * vx + c).toPrecision(6));

  if (d > 1e-12) {
    const r1 = Number(((-b + Math.sqrt(d)) / (2 * a)).toPrecision(8));
    const r2 = Number(((-b - Math.sqrt(d)) / (2 * a)).toPrecision(8));
    return {
      kind: 'quadratic',
      discriminant: Number(d.toPrecision(8)),
      vertex: { x: vx, y: vy },
      roots: [`x₁ = ${r1}`, `x₂ = ${r2}`],
      summary: `Two real roots (Δ = ${Number(d.toPrecision(6))})`,
    };
  }
  if (Math.abs(d) <= 1e-12) {
    const r = Number((-b / (2 * a)).toPrecision(8));
    return {
      kind: 'quadratic',
      discriminant: 0,
      vertex: { x: vx, y: vy },
      roots: [`x = ${r} (repeated)`],
      summary: 'One repeated real root (Δ = 0)',
    };
  }
  const real = Number((-b / (2 * a)).toPrecision(6));
  const imag = Number((Math.sqrt(-d) / (2 * a)).toPrecision(6));
  return {
    kind: 'quadratic',
    discriminant: Number(d.toPrecision(8)),
    vertex: { x: vx, y: vy },
    roots: [`x₁ = ${real} + ${imag}i`, `x₂ = ${real} − ${imag}i`],
    summary: `Two complex conjugate roots (Δ = ${Number(d.toPrecision(6))})`,
  };
}

export type UnitCategory =
  | 'Length'
  | 'Mass'
  | 'Temperature'
  | 'Time'
  | 'Data'
  | 'Energy'
  | 'Speed'
  | 'Pressure';

export interface UnitDef {
  id: string;
  label: string;
  toBase: (v: number) => number;
  fromBase: (v: number) => number;
}

const linearUnit = (id: string, label: string, factor: number): UnitDef => ({
  id,
  label,
  toBase: (v) => v * factor,
  fromBase: (v) => v / factor,
});

export const UNIT_CATEGORIES: Record<UnitCategory, UnitDef[]> = {
  Length: [
    linearUnit('m', 'Meters (m)', 1),
    linearUnit('km', 'Kilometers (km)', 1000),
    linearUnit('cm', 'Centimeters (cm)', 0.01),
    linearUnit('mm', 'Millimeters (mm)', 0.001),
    linearUnit('mi', 'Miles (mi)', 1609.344),
    linearUnit('ft', 'Feet (ft)', 0.3048),
    linearUnit('in', 'Inches (in)', 0.0254),
    linearUnit('ly', 'Light Years (ly)', 9.4607e15),
  ],
  Mass: [
    linearUnit('kg', 'Kilograms (kg)', 1),
    linearUnit('g', 'Grams (g)', 0.001),
    linearUnit('mg', 'Milligrams (mg)', 1e-6),
    linearUnit('lb', 'Pounds (lb)', 0.45359237),
    linearUnit('oz', 'Ounces (oz)', 0.0283495231),
    linearUnit('t', 'Metric Tonnes (t)', 1000),
  ],
  Temperature: [
    { id: 'c', label: 'Celsius (°C)', toBase: (v) => v, fromBase: (v) => v },
    { id: 'f', label: 'Fahrenheit (°F)', toBase: (v) => ((v - 32) * 5) / 9, fromBase: (v) => (v * 9) / 5 + 32 },
    { id: 'k', label: 'Kelvin (K)', toBase: (v) => v - 273.15, fromBase: (v) => v + 273.15 },
  ],
  Time: [
    linearUnit('s', 'Seconds (s)', 1),
    linearUnit('min', 'Minutes (min)', 60),
    linearUnit('hr', 'Hours (hr)', 3600),
    linearUnit('day', 'Days', 86400),
    linearUnit('wk', 'Weeks', 604800),
  ],
  Data: [
    linearUnit('B', 'Bytes (B)', 1),
    linearUnit('KB', 'Kilobytes (KB)', 1024),
    linearUnit('MB', 'Megabytes (MB)', 1024 ** 2),
    linearUnit('GB', 'Gigabytes (GB)', 1024 ** 3),
    linearUnit('TB', 'Terabytes (TB)', 1024 ** 4),
    linearUnit('bit', 'Bits (b)', 0.125),
  ],
  Energy: [
    linearUnit('J', 'Joules (J)', 1),
    linearUnit('kJ', 'Kilojoules (kJ)', 1000),
    linearUnit('cal', 'Calories (cal)', 4.184),
    linearUnit('kcal', 'Kilocalories (kcal)', 4184),
    linearUnit('Wh', 'Watt-hours (Wh)', 3600),
    linearUnit('kWh', 'Kilowatt-hours (kWh)', 3.6e6),
    linearUnit('eV', 'Electronvolts (eV)', 1.602176634e-19),
  ],
  Speed: [
    linearUnit('mps', 'Meters/sec (m/s)', 1),
    linearUnit('kph', 'Kilometers/hr (km/h)', 1 / 3.6),
    linearUnit('mph', 'Miles/hr (mph)', 0.44704),
    linearUnit('knot', 'Knots (kn)', 0.514444),
  ],
  Pressure: [
    linearUnit('Pa', 'Pascals (Pa)', 1),
    linearUnit('kPa', 'Kilopascals (kPa)', 1000),
    linearUnit('bar', 'Bar', 100000),
    linearUnit('atm', 'Atmospheres (atm)', 101325),
    linearUnit('psi', 'PSI', 6894.757),
  ],
};

export function convertUnitValue(
  category: UnitCategory,
  fromId: string,
  toId: string,
  value: number
): number {
  const defs = UNIT_CATEGORIES[category];
  const fromDef = defs.find((u) => u.id === fromId) ?? defs[0];
  const toDef = defs.find((u) => u.id === toId) ?? defs[0];
  const base = fromDef.toBase(value);
  return Number(toDef.fromBase(base).toPrecision(10));
}

export function diffCalendarDates(startIso: string, endIso: string): {
  days: number;
  weeks: number;
  remainingDays: number;
  hours: number;
} {
  const a = new Date(`${startIso}T00:00:00Z`).getTime();
  const b = new Date(`${endIso}T00:00:00Z`).getTime();
  if (Number.isNaN(a) || Number.isNaN(b)) {
    return { days: 0, weeks: 0, remainingDays: 0, hours: 0 };
  }
  const days = Math.round((b - a) / 86400000);
  const absDays = Math.abs(days);
  return {
    days,
    weeks: Math.floor(absDays / 7),
    remainingDays: absDays % 7,
    hours: days * 24,
  };
}
