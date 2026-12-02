import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Atom,
  Brain,
  Clock,
  Cpu,
  Globe,
  Orbit,
  Play,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { DAILY_CURIOSITIES, HISTORICAL_TIMELINES, WORLD_CLOCK_CITIES } from '../../data/omniaData';

type LabTab = 'physics' | 'circuits' | 'molecules' | 'orrery' | 'timelines' | 'brain';

interface MoleculeDef {
  id: string;
  name: string;
  formula: string;
  atoms: Array<{ x: number; y: number; z: number; color: string; r: number; label: string }>;
  bonds: Array<[number, number]>;
}

const MOLECULES: MoleculeDef[] = [
  {
    id: 'h2o',
    name: 'Water (Bent 104.5°)',
    formula: 'H₂O',
    atoms: [
      { x: 0, y: 0, z: 0, color: '#ef4444', r: 18, label: 'O' },
      { x: -58, y: 38, z: 10, color: '#e2e8f0', r: 12, label: 'H' },
      { x: 58, y: 38, z: -10, color: '#e2e8f0', r: 12, label: 'H' },
    ],
    bonds: [[0, 1], [0, 2]],
  },
  {
    id: 'ch4',
    name: 'Methane (Tetrahedral)',
    formula: 'CH₄',
    atoms: [
      { x: 0, y: 0, z: 0, color: '#334155', r: 18, label: 'C' },
      { x: 0, y: -70, z: 0, color: '#e2e8f0', r: 11, label: 'H' },
      { x: -62, y: 36, z: 36, color: '#e2e8f0', r: 11, label: 'H' },
      { x: 62, y: 36, z: 36, color: '#e2e8f0', r: 11, label: 'H' },
      { x: 0, y: 36, z: -66, color: '#e2e8f0', r: 11, label: 'H' },
    ],
    bonds: [[0, 1], [0, 2], [0, 3], [0, 4]],
  },
  {
    id: 'co2',
    name: 'Carbon Dioxide (Linear)',
    formula: 'CO₂',
    atoms: [
      { x: 0, y: 0, z: 0, color: '#334155', r: 17, label: 'C' },
      { x: -75, y: 0, z: 0, color: '#ef4444', r: 16, label: 'O' },
      { x: 75, y: 0, z: 0, color: '#ef4444', r: 16, label: 'O' },
    ],
    bonds: [[0, 1], [0, 2]],
  },
  {
    id: 'octa',
    name: 'Octahedron Geometry',
    formula: 'Platonic',
    atoms: [
      { x: 0, y: -75, z: 0, color: '#38bdf8', r: 10, label: '' },
      { x: 0, y: 75, z: 0, color: '#38bdf8', r: 10, label: '' },
      { x: -75, y: 0, z: 0, color: '#38bdf8', r: 10, label: '' },
      { x: 75, y: 0, z: 0, color: '#38bdf8', r: 10, label: '' },
      { x: 0, y: 0, z: -75, color: '#38bdf8', r: 10, label: '' },
      { x: 0, y: 0, z: 75, color: '#38bdf8', r: 10, label: '' },
    ],
    bonds: [
      [0, 2], [0, 3], [0, 4], [0, 5],
      [1, 2], [1, 3], [1, 4], [1, 5],
      [2, 4], [4, 3], [3, 5], [5, 2],
    ],
  },
];

export const LearningLabsView: React.FC = () => {
  const [tab, setTab] = useState<LabTab>('physics');

  // --- Physics Pendulum & Projectile ---
  const [physMode, setPhysMode] = useState<'pendulum' | 'projectile'>('pendulum');
  const [pendLength, setPendLength] = useState(1.6); // meters
  const [gravity, setGravity] = useState(9.81);
  const [launchSpeed, setLaunchSpeed] = useState(28);
  const [launchAngle, setLaunchAngle] = useState(45);
  const [physRunning, setPhysRunning] = useState(true);
  const physCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // --- Circuits ---
  const [voltage, setVoltage] = useState(12);
  const [r1, setR1] = useState(100);
  const [r2, setR2] = useState(200);
  const [circuitMode, setCircuitMode] = useState<'series' | 'parallel'>('series');
  const [switchClosed, setSwitchClosed] = useState(true);

  const circuitStats = useMemo(() => {
    if (!switchClosed) return { rEq: Infinity, currentMa: 0, powerMw: 0 };
    const rEq = circuitMode === 'series' ? r1 + r2 : (r1 * r2) / Math.max(1, r1 + r2);
    const currentA = voltage / Math.max(0.1, rEq);
    return {
      rEq: Number(rEq.toFixed(1)),
      currentMa: Number((currentA * 1000).toFixed(1)),
      powerMw: Number((voltage * currentA * 1000).toFixed(1)),
    };
  }, [voltage, r1, r2, circuitMode, switchClosed]);

  // --- 3D Molecule Viewer ---
  const [molId, setMolId] = useState('ch4');
  const [rotX, setRotX] = useState(0.35);
  const [rotY, setRotY] = useState(0.5);
  const molCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const molDragRef = useRef<{ x: number; y: number } | null>(null);

  // --- Solar System Orrery ---
  const [orrerySpeed, setOrrerySpeed] = useState(1);
  const [orreryPaused, setOrreryPaused] = useState(false);
  const orreryCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // --- Timelines & World ---
  const [timelineId, setTimelineId] = useState(HISTORICAL_TIMELINES[0].id);
  const [clockTick, setClockTick] = useState(() => new Date());

  // --- Brain Training & Curiosity ---
  const [curiosityIdx, setCuriosityIdx] = useState(0);
  const [seqChallenge, setSeqChallenge] = useState(() => [2, 6, 12, 20, 30]);
  const [seqGuess, setSeqGuess] = useState('');
  const [seqFeedback, setSeqFeedback] = useState<string | null>(null);
  const [gridLit, setGridLit] = useState<number[]>([1, 4, 7]);
  const [gridPicked, setGridPicked] = useState<number[]>([]);
  const [gridReveal, setGridReveal] = useState(true);
  const [brainScore, setBrainScore] = useState(0);

  // Physics Animation Loop
  useEffect(() => {
    if (tab !== 'physics') return;
    const canvas = physCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let t = 0;
    const render = () => {
      if (physRunning) t += 0.03;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      if (physMode === 'pendulum') {
        const omega = Math.sqrt(gravity / pendLength);
        const theta = 0.55 * Math.cos(omega * t);
        const pxLen = 65 + pendLength * 45;
        const pivotX = w / 2;
        const pivotY = 24;
        const bobX = pivotX + pxLen * Math.sin(theta);
        const bobY = pivotY + pxLen * Math.cos(theta);

        ctx.strokeStyle = 'rgba(100,116,139,0.7)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(pivotX - 40, pivotY);
        ctx.lineTo(pivotX + 40, pivotY);
        ctx.stroke();

        ctx.strokeStyle = '#2563eb';
        ctx.beginPath();
        ctx.moveTo(pivotX, pivotY);
        ctx.lineTo(bobX, bobY);
        ctx.stroke();

        ctx.fillStyle = '#0ea5e9';
        ctx.beginPath();
        ctx.arc(bobX, bobY, 15, 0, Math.PI * 2);
        ctx.fill();
      } else {
        const rad = (launchAngle * Math.PI) / 180;
        const vx = launchSpeed * Math.cos(rad);
        const vy = launchSpeed * Math.sin(rad);
        const tTotal = (2 * vy) / gravity;
        const scale = 4.2;
        const originX = 34;
        const groundY = h - 28;

        ctx.strokeStyle = 'rgba(148,163,184,0.4)';
        ctx.beginPath();
        ctx.moveTo(20, groundY);
        ctx.lineTo(w - 20, groundY);
        ctx.stroke();

        ctx.strokeStyle = '#2563eb';
        ctx.lineWidth = 2;
        ctx.beginPath();
        for (let s = 0; s <= 40; s++) {
          const ts = (s / 40) * tTotal;
          const x = originX + vx * ts * scale;
          const y = groundY - (vy * ts - 0.5 * gravity * ts * ts) * scale;
          if (s === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        const currT = t % Math.max(0.2, tTotal);
        const bx = originX + vx * currT * scale;
        const by = groundY - (vy * currT - 0.5 * gravity * currT * currT) * scale;
        ctx.fillStyle = '#f59e0b';
        ctx.beginPath();
        ctx.arc(bx, by, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      animId = window.requestAnimationFrame(render);
    };
    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [tab, physMode, pendLength, gravity, launchSpeed, launchAngle, physRunning]);

  // 3D Molecule Renderer
  useEffect(() => {
    if (tab !== 'molecules') return;
    const canvas = molCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const mol = MOLECULES.find((m) => m.id === molId) ?? MOLECULES[0];
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const project = (p: { x: number; y: number; z: number }) => {
      const cy = Math.cos(rotY);
      const sy = Math.sin(rotY);
      const cx = Math.cos(rotX);
      const sx = Math.sin(rotX);
      const x1 = p.x * cy - p.z * sy;
      const z1 = p.x * sy + p.z * cy;
      const y2 = p.y * cx - z1 * sx;
      const z2 = p.y * sx + z1 * cx;
      const depth = 260 / (260 + z2);
      return { sx: w / 2 + x1 * depth, sy: h / 2 + y2 * depth, depth, z: z2 };
    };

    const projected = mol.atoms.map((a) => ({ ...a, ...project(a) }));

    ctx.strokeStyle = 'rgba(148, 163, 184, 0.75)';
    ctx.lineWidth = 3;
    for (const [i, j] of mol.bonds) {
      const a = projected[i];
      const b = projected[j];
      ctx.beginPath();
      ctx.moveTo(a.sx, a.sy);
      ctx.lineTo(b.sx, b.sy);
      ctx.stroke();
    }

    const sorted = [...projected].sort((a, b) => b.z - a.z);
    for (const a of sorted) {
      ctx.fillStyle = a.color;
      ctx.beginPath();
      ctx.arc(a.sx, a.sy, a.r * a.depth, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.3)';
      ctx.lineWidth = 1;
      ctx.stroke();
      if (a.label) {
        ctx.fillStyle = '#0f172a';
        ctx.font = 'bold 11px sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(a.label, a.sx, a.sy);
      }
    }
  }, [tab, molId, rotX, rotY]);

  // Orrery Animation Loop
  useEffect(() => {
    if (tab !== 'orrery') return;
    const canvas = orreryCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId = 0;
    let t = 0;
    const planets = [
      { name: 'Mercury', r: 34, size: 4, speed: 4.1, color: '#94a3b8' },
      { name: 'Venus', r: 54, size: 6, speed: 1.6, color: '#fbbf24' },
      { name: 'Earth', r: 78, size: 7, speed: 1.0, color: '#38bdf8' },
      { name: 'Mars', r: 104, size: 5.5, speed: 0.53, color: '#f87171' },
      { name: 'Jupiter', r: 136, size: 11, speed: 0.16, color: '#fb923c' },
    ];

    const render = () => {
      if (!orreryPaused) t += 0.015 * orrerySpeed;
      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);
      const cx = w / 2;
      const cy = h / 2;

      ctx.fillStyle = '#f59e0b';
      ctx.beginPath();
      ctx.arc(cx, cy, 16, 0, Math.PI * 2);
      ctx.fill();

      for (const p of planets) {
        ctx.strokeStyle = 'rgba(148,163,184,0.28)';
        ctx.beginPath();
        ctx.arc(cx, cy, p.r, 0, Math.PI * 2);
        ctx.stroke();

        const px = cx + p.r * Math.cos(t * p.speed);
        const py = cy + p.r * Math.sin(t * p.speed);
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(px, py, p.size, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = 'currentColor';
        ctx.font = '10px sans-serif';
        ctx.fillText(p.name, px + p.size + 4, py + 3);
      }

      animId = window.requestAnimationFrame(render);
    };
    animId = window.requestAnimationFrame(render);
    return () => window.cancelAnimationFrame(animId);
  }, [tab, orrerySpeed, orreryPaused]);

  // World clocks tick
  useEffect(() => {
    if (tab !== 'timelines') return;
    const id = window.setInterval(() => setClockTick(new Date()), 1000);
    return () => window.clearInterval(id);
  }, [tab]);

  const startNewPattern = () => {
    const picks = new Set<number>();
    while (picks.size < 3) picks.add(Math.floor(Math.random() * 9));
    setGridLit(Array.from(picks));
    setGridPicked([]);
    setGridReveal(true);
    window.setTimeout(() => setGridReveal(false), 1200);
  };

  const activeTimeline = HISTORICAL_TIMELINES.find((t) => t.id === timelineId) ?? HISTORICAL_TIMELINES[0];
  const pendPeriod = (2 * Math.PI * Math.sqrt(pendLength / gravity)).toFixed(2);
  const projRange = (((launchSpeed * launchSpeed) * Math.sin((2 * launchAngle * Math.PI) / 180)) / gravity).toFixed(1);

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">Interactive Learning Labs</h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Visual physics simulations, DC circuit sandbox, 3D molecular rotator, solar orrery, timelines, and cognitive training.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['physics', 'Physics Lab', Play],
              ['circuits', 'DC Circuits', Cpu],
              ['molecules', '3D Molecules', Atom],
              ['orrery', 'Solar Orrery', Orbit],
              ['timelines', 'Timelines & World', Globe],
              ['brain', 'Brain & Curiosity', Brain],
            ] as Array<[LabTab, string, React.FC<{ className?: string }>]>
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setTab(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border ${
                tab === id
                  ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent'
                  : 'border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
              }`}
            >
              <Icon className="w-3.5 h-3.5" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </div>

      {tab === 'physics' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 glass-panel p-4">
            <canvas
              ref={physCanvasRef}
              width={620}
              height={290}
              className="w-full h-72 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
          </div>
          <div className="glass-panel p-5 space-y-4 text-xs">
            <div className="flex gap-2">
              {(['pendulum', 'projectile'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setPhysMode(m)}
                  className={`flex-1 py-1.5 rounded-lg border capitalize ${
                    physMode === m ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'border-[var(--cadence-border)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>

            {physMode === 'pendulum' ? (
              <>
                <label className="block">
                  <span className="flex justify-between"><span>Length L</span><span className="font-mono-tabular">{pendLength} m</span></span>
                  <input type="range" min={0.4} max={3.0} step={0.1} value={pendLength} onChange={(e) => setPendLength(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
                </label>
                <label className="block">
                  <span className="flex justify-between"><span>Gravity g</span><span className="font-mono-tabular">{gravity} m/s²</span></span>
                  <input type="range" min={1.6} max={20} step={0.1} value={gravity} onChange={(e) => setGravity(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
                </label>
                <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] font-mono-tabular">
                  Period T = 2π√(L/g) = <strong>{pendPeriod} s</strong>
                </div>
              </>
            ) : (
              <>
                <label className="block">
                  <span className="flex justify-between"><span>Launch Speed v₀</span><span className="font-mono-tabular">{launchSpeed} m/s</span></span>
                  <input type="range" min={10} max={45} value={launchSpeed} onChange={(e) => setLaunchSpeed(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
                </label>
                <label className="block">
                  <span className="flex justify-between"><span>Angle θ</span><span className="font-mono-tabular">{launchAngle}°</span></span>
                  <input type="range" min={15} max={80} value={launchAngle} onChange={(e) => setLaunchAngle(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
                </label>
                <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] font-mono-tabular">
                  Horizontal Range R = <strong>{projRange} m</strong>
                </div>
              </>
            )}

            <button
              type="button"
              onClick={() => setPhysRunning((v) => !v)}
              className="w-full py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
            >
              {physRunning ? 'Pause Simulation' : 'Resume Simulation'}
            </button>
          </div>
        </div>
      )}

      {tab === 'circuits' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 glass-panel p-5 flex items-center justify-center">
            <svg viewBox="0 0 500 240" className="w-full max-w-lg">
              <rect x={60} y={40} width={380} height={160} rx={16} fill="none" stroke="var(--cadence-accent)" strokeWidth={3} />
              <rect x={35} y={95} width={50} height={48} rx={8} fill="var(--cadence-surface-solid)" stroke="var(--cadence-border)" />
              <text x={60} y={123} textAnchor="middle" fontSize="13" fontWeight="bold" fill="currentColor">{voltage}V</text>

              <rect x={200} y={24} width={96} height={32} rx={8} fill="var(--cadence-surface-solid)" stroke="var(--cadence-border)" />
              <text x={248} y={44} textAnchor="middle" fontSize="12" fill="currentColor">R₁ = {r1}Ω</text>

              {circuitMode === 'series' ? (
                <>
                  <rect x={200} y={184} width={96} height={32} rx={8} fill="var(--cadence-surface-solid)" stroke="var(--cadence-border)" />
                  <text x={248} y={204} textAnchor="middle" fontSize="12" fill="currentColor">R₂ = {r2}Ω</text>
                </>
              ) : (
                <>
                  <line x1={330} y1={40} x2={330} y2={200} stroke="var(--cadence-accent)" strokeWidth={3} />
                  <rect x={282} y={104} width={96} height={32} rx={8} fill="var(--cadence-surface-solid)" stroke="var(--cadence-border)" />
                  <text x={330} y={124} textAnchor="middle" fontSize="12" fill="currentColor">R₂ = {r2}Ω</text>
                </>
              )}

              <circle
                cx={440}
                cy={120}
                r={18}
                fill={switchClosed ? 'rgba(250, 204, 21, 0.85)' : 'rgba(148, 163, 184, 0.25)'}
                stroke="currentColor"
                strokeWidth={1.5}
              />
              <text x={440} y={124} textAnchor="middle" fontSize="10" fontWeight="bold" fill="#0f172a">
                {switchClosed ? 'ON' : 'OFF'}
              </text>
            </svg>
          </div>

          <div className="glass-panel p-5 space-y-3 text-xs">
            <div className="flex gap-2">
              {(['series', 'parallel'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setCircuitMode(m)}
                  className={`flex-1 py-1.5 rounded-lg border capitalize ${
                    circuitMode === m ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'border-[var(--cadence-border)]'
                  }`}
                >
                  {m}
                </button>
              ))}
            </div>
            <label className="block">
              <span className="flex justify-between"><span>Source Voltage</span><span className="font-mono-tabular">{voltage} V</span></span>
              <input type="range" min={1} max={24} value={voltage} onChange={(e) => setVoltage(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
            </label>
            <label className="block">
              <span className="flex justify-between"><span>Resistor R₁</span><span className="font-mono-tabular">{r1} Ω</span></span>
              <input type="range" min={10} max={500} step={10} value={r1} onChange={(e) => setR1(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
            </label>
            <label className="block">
              <span className="flex justify-between"><span>Resistor R₂</span><span className="font-mono-tabular">{r2} Ω</span></span>
              <input type="range" min={10} max={500} step={10} value={r2} onChange={(e) => setR2(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
            </label>
            <button
              type="button"
              onClick={() => setSwitchClosed((v) => !v)}
              className="w-full py-2 rounded-lg border border-[var(--cadence-border)] font-medium hover:bg-[var(--cadence-surface-muted)]"
            >
              Switch: {switchClosed ? 'Closed (Flowing)' : 'Open (Broken)'}
            </button>
            <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] font-mono-tabular space-y-1">
              <div>Req = {circuitStats.rEq === Infinity ? '∞' : `${circuitStats.rEq} Ω`}</div>
              <div>Current I = {circuitStats.currentMa} mA</div>
              <div>Power P = {circuitStats.powerMw} mW</div>
            </div>
          </div>
        </div>
      )}

      {tab === 'molecules' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 glass-panel p-4">
            <canvas
              ref={molCanvasRef}
              width={560}
              height={300}
              onPointerDown={(e) => {
                molDragRef.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerMove={(e) => {
                if (!molDragRef.current) return;
                const dx = e.clientX - molDragRef.current.x;
                const dy = e.clientY - molDragRef.current.y;
                molDragRef.current = { x: e.clientX, y: e.clientY };
                setRotY((r) => r + dx * 0.012);
                setRotX((r) => r + dy * 0.012);
              }}
              onPointerUp={() => {
                molDragRef.current = null;
              }}
              className="w-full h-72 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] cursor-grab active:cursor-grabbing"
            />
          </div>
          <div className="glass-panel p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-sm">Drag Canvas to Rotate 3D Structure</h3>
            <div className="space-y-1.5">
              {MOLECULES.map((m) => (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => setMolId(m.id)}
                  className={`w-full px-3 py-2 rounded-xl border text-left flex justify-between ${
                    molId === m.id ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'border-[var(--cadence-border)]'
                  }`}
                >
                  <span>{m.name}</span>
                  <span className="font-mono-tabular font-bold">{m.formula}</span>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => {
                setRotX(0.35);
                setRotY(0.5);
              }}
              className="w-full py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center justify-center gap-1"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Orientation</span>
            </button>
          </div>
        </div>
      )}

      {tab === 'orrery' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          <div className="lg:col-span-2 glass-panel p-4">
            <canvas
              ref={orreryCanvasRef}
              width={580}
              height={310}
              className="w-full h-76 rounded-xl bg-slate-950 text-slate-100 border border-[var(--cadence-border)]"
            />
          </div>
          <div className="glass-panel p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-sm">Solar System Orbital Controls</h3>
            <label className="block">
              <span className="flex justify-between"><span>Time Multiplier</span><span className="font-mono-tabular">{orrerySpeed}x</span></span>
              <input type="range" min={0.2} max={5} step={0.2} value={orrerySpeed} onChange={(e) => setOrrerySpeed(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
            </label>
            <button
              type="button"
              onClick={() => setOrreryPaused((p) => !p)}
              className="w-full py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
            >
              {orreryPaused ? 'Resume Orbits' : 'Pause Orbits'}
            </button>
            <p className="text-[var(--cadence-text-muted)]">
              Inner rocky planets orbit proportionally faster according to Keplerian angular velocities.
            </p>
          </div>
        </div>
      )}

      {tab === 'timelines' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Historical Timelines</h3>
              <select
                value={timelineId}
                onChange={(e) => setTimelineId(e.target.value)}
                className="text-xs px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                {HISTORICAL_TIMELINES.map((tl) => (
                  <option key={tl.id} value={tl.id}>
                    {tl.title}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2.5">
              {activeTimeline.events.map((ev) => (
                <div key={ev.year} className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs">
                  <div className="flex items-center gap-2">
                    <span className="font-mono-tabular font-bold text-[var(--cadence-accent)]">{ev.year}</span>
                    <span className="font-semibold">{ev.title}</span>
                  </div>
                  <p className="text-[var(--cadence-text-muted)] mt-0.5">{ev.detail}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-panel p-5 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--cadence-accent)]" />
              <span>World Time &amp; Coordinate Explorer</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
              {WORLD_CLOCK_CITIES.map((c) => {
                const timeStr = clockTick.toLocaleTimeString([], {
                  timeZone: c.tz,
                  hour: '2-digit',
                  minute: '2-digit',
                });
                return (
                  <div key={c.id} className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] flex justify-between items-center">
                    <div>
                      <div className="font-semibold">{c.city}</div>
                      <div className="text-[11px] text-[var(--cadence-text-muted)] font-mono-tabular">
                        {c.lat.toFixed(1)}°, {c.lon.toFixed(1)}°
                      </div>
                    </div>
                    <div className="font-mono-tabular text-sm font-bold">{timeStr}</div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === 'brain' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
          {/* Pattern Matrix */}
          <div className="glass-panel p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm">Spatial Memory Grid</h3>
              <span className="font-mono-tabular">Score: {brainScore}</span>
            </div>
            <div className="grid grid-cols-3 gap-2 max-w-[180px] mx-auto">
              {Array.from({ length: 9 }, (_, i) => {
                const isTarget = gridLit.includes(i);
                const isPicked = gridPicked.includes(i);
                const show = (gridReveal && isTarget) || isPicked;
                return (
                  <button
                    key={i}
                    type="button"
                    disabled={gridReveal}
                    onClick={() => {
                      if (gridPicked.includes(i)) return;
                      const next = [...gridPicked, i];
                      setGridPicked(next);
                      if (gridLit.every((idx) => next.includes(idx)) && next.length === gridLit.length) {
                        setBrainScore((s) => s + 10);
                        window.setTimeout(startNewPattern, 600);
                      }
                    }}
                    className={`h-12 rounded-xl border transition-colors ${
                      show
                        ? isTarget
                          ? 'bg-[var(--cadence-accent)] border-transparent'
                          : 'bg-rose-500 border-transparent'
                        : 'bg-[var(--cadence-surface-muted)] border-[var(--cadence-border)]'
                    }`}
                  />
                );
              })}
            </div>
            <button
              type="button"
              onClick={startNewPattern}
              className="w-full py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
            >
              Flash New Pattern
            </button>
          </div>

          {/* Number Sequence */}
          <div className="glass-panel p-5 space-y-3 text-xs">
            <h3 className="font-semibold text-sm">Number Sequence Reasoning</h3>
            <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] font-mono-tabular text-sm font-semibold text-center">
              {seqChallenge.join(' , ')} , ?
            </div>
            <div className="flex gap-2">
              <input
                type="number"
                value={seqGuess}
                onChange={(e) => setSeqGuess(e.target.value)}
                placeholder="Next number"
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
              <button
                type="button"
                onClick={() => {
                  const last = seqChallenge[seqChallenge.length - 1];
                  const prevDiff = seqChallenge[seqChallenge.length - 1] - seqChallenge[seqChallenge.length - 2];
                  const stepInc = seqChallenge[2] - seqChallenge[1] - (seqChallenge[1] - seqChallenge[0]);
                  const expected = last + prevDiff + stepInc;
                  if (Number(seqGuess) === expected) {
                    setBrainScore((s) => s + 15);
                    setSeqFeedback(`Correct! (${expected})`);
                    const base = Math.floor(Math.random() * 4) + 1;
                    setSeqChallenge([1, 2, 3, 4, 5].map((n) => n * (n + base)));
                    setSeqGuess('');
                  } else {
                    setSeqFeedback(`Try looking at the second differences.`);
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
              >
                Check
              </button>
            </div>
            {seqFeedback && <div className="text-[var(--cadence-accent)]">{seqFeedback}</div>}
          </div>

          {/* Daily Curiosity Explorer */}
          <div className="glass-panel p-5 space-y-3 text-xs">
            <div className="flex items-center justify-between">
              <h3 className="font-semibold text-sm flex items-center gap-1.5">
                <Sparkles className="w-4 h-4 text-[var(--cadence-accent)]" />
                <span>Curiosity Card</span>
              </h3>
              <button
                type="button"
                onClick={() => setCuriosityIdx((i) => (i + 1) % DAILY_CURIOSITIES.length)}
                className="text-[var(--cadence-accent)] hover:underline"
              >
                Next Discovery →
              </button>
            </div>
            <div className="p-3.5 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] space-y-1.5">
              <div className="text-[11px] font-medium text-[var(--cadence-accent)]">
                {DAILY_CURIOSITIES[curiosityIdx].topic}
              </div>
              <div className="font-semibold text-sm">{DAILY_CURIOSITIES[curiosityIdx].title}</div>
              <p className="text-[var(--cadence-text-muted)] leading-relaxed">
                {DAILY_CURIOSITIES[curiosityIdx].fact}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
