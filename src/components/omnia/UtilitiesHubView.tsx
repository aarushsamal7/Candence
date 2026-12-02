import React, { useEffect, useMemo, useRef, useState } from 'react';
import QRCode from 'qrcode';
import {
  Atom,
  BookOpen,
  Calculator,
  Check,
  Code2,
  Copy,
  Download,
  FileText,
  Image as ImageIcon,
  QrCode,
  RefreshCw,
  Shapes,
  Sparkles,
} from 'lucide-react';
import { useOmnia } from '../../context/OmniaContext';
import { PERIODIC_ELEMENTS, PeriodicElement, SCIENTIFIC_CONSTANTS } from '../../data/omniaData';
import {
  convertUnitValue,
  diffCalendarDates,
  evaluateMathExpression,
  sampleGraphFunction,
  solvePolynomialEquation,
  UNIT_CATEGORIES,
  UnitCategory,
} from '../../utils/omniaMath';
import {
  analyzeTextStats,
  CitationStyle,
  computeLineDiff,
  formatTextTransform,
  generateCitation,
  TextTransformKind,
} from '../../utils/omniaKnowledge';

type UtilitySection = 'calc' | 'writing' | 'media-qr' | 'science';

export const UtilitiesHubView: React.FC = () => {
  const { omnia, setOmniaState, logActivity } = useOmnia();
  const [section, setSection] = useState<UtilitySection>('calc');

  // --- Calculator & Grapher ---
  const [expr, setExpr] = useState('sin(pi/4)^2 + cos(pi/4)^2');
  const [angleMode, setAngleMode] = useState<'rad' | 'deg'>('rad');
  const [calcHistory, setCalcHistory] = useState<Array<{ expr: string; out: string }>>([]);
  const evalOut = useMemo(() => evaluateMathExpression(expr, {}, angleMode), [expr, angleMode]);

  const [graphFns, setGraphFns] = useState<string[]>(['sin(x)', '0.2*x^2 - 1']);
  const [xRange, setXRange] = useState(6);
  const graphCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Equation solver
  const [coefA, setCoefA] = useState(1);
  const [coefB, setCoefB] = useState(-5);
  const [coefC, setCoefC] = useState(6);
  const polySol = useMemo(() => solvePolynomialEquation(coefA, coefB, coefC), [coefA, coefB, coefC]);

  // Unit converter
  const [unitCat, setUnitCat] = useState<UnitCategory>('Length');
  const [fromUnit, setFromUnit] = useState('km');
  const [toUnit, setToUnit] = useState('mi');
  const [unitVal, setUnitVal] = useState(10);
  const convertedVal = useMemo(
    () => convertUnitValue(unitCat, fromUnit, toUnit, unitVal),
    [unitCat, fromUnit, toUnit, unitVal]
  );

  // Date & Percentage
  const [dateStart, setDateStart] = useState('2026-01-15');
  const [dateEnd, setDateEnd] = useState('2026-05-20');
  const dateDiff = useMemo(() => diffCalendarDates(dateStart, dateEnd), [dateStart, dateEnd]);
  const [pctPart, setPctPart] = useState(42);
  const [pctWhole, setPctWhole] = useState(50);

  // Random wheel
  const [wheelOptions, setWheelOptions] = useState('Calculus\nPhysics\nChemistry\nActive Recall\nShort Break');
  const [wheelPicked, setWheelPicked] = useState<string | null>(null);

  // --- Writing, Text & Citations ---
  const [diffLeft, setDiffLeft] = useState('Line 1: Newton second law F = ma\nLine 2: Momentum p = mv');
  const [diffRight, setDiffRight] = useState('Line 1: Newton second law F = dp/dt\nLine 2: Momentum p = mv\nLine 3: Impulse J = Δp');
  const diffLines = useMemo(() => computeLineDiff(diffLeft, diffRight), [diffLeft, diffRight]);
  const mdStats = useMemo(() => analyzeTextStats(omnia.scratchpadMarkdown), [omnia.scratchpadMarkdown]);
  const [citeForm, setCiteForm] = useState({
    authors: 'Feynman, R. P.',
    title: 'Six Easy Pieces',
    year: '1995',
    publisherOrJournal: 'Basic Books',
    url: '',
  });
  const [citeStyle, setCiteStyle] = useState<CitationStyle>('APA');
  const citationText = useMemo(() => generateCitation(citeForm, citeStyle), [citeForm, citeStyle]);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  // Snippets & Glossary creation
  const [newSnipTitle, setNewSnipTitle] = useState('');
  const [newSnipLang, setNewSnipLang] = useState('Python');
  const [newSnipCode, setNewSnipCode] = useState('');
  const [newGlossaryTerm, setNewGlossaryTerm] = useState('');
  const [newGlossaryDef, setNewGlossaryDef] = useState('');

  // --- Media, QR & PDF ---
  const [qrInput, setQrInput] = useState('https://cadence.study/session');
  const [qrSvg, setQrSvg] = useState('');
  const [qrPngUrl, setQrPngUrl] = useState('');

  const [imgSrc, setImgSrc] = useState<string | null>(null);
  const [imgBrightness, setImgBrightness] = useState(100);
  const [imgContrast, setImgContrast] = useState(100);
  const [imgGrayscale, setImgGrayscale] = useState(false);
  const [imgFormat, setImgFormat] = useState<'image/png' | 'image/jpeg' | 'image/webp'>('image/png');
  const imgCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const [batchPrefix, setBatchPrefix] = useState('Physics_Unit_');
  const [batchRawNames, setBatchRawNames] = useState('lecture1.pdf\nnotes_draft.md\ndiagram.png');

  const [pdfInfo, setPdfInfo] = useState<{ name: string; sizeKb: number; pagesEst: number; header: string } | null>(null);

  // --- Science Ref & Geometry ---
  const [selectedEl, setSelectedEl] = useState<PeriodicElement>(PERIODIC_ELEMENTS[5]); // Carbon
  const [elSearch, setElSearch] = useState('');
  const [geoPoints, setGeoPoints] = useState<Array<{ x: number; y: number }>>([
    { x: 90, y: 180 },
    { x: 260, y: 180 },
    { x: 165, y: 60 },
  ]);
  const geoCanvasRef = useRef<HTMLCanvasElement | null>(null);

  // Render Grapher Canvas
  useEffect(() => {
    if (section !== 'calc') return;
    const canvas = graphCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    const toPxX = (x: number) => ((x + xRange) / (2 * xRange)) * w;
    const toPxY = (y: number) => h - ((y + xRange * 0.65) / (2 * xRange * 0.65)) * h;

    // Grid
    ctx.strokeStyle = 'rgba(148, 163, 184, 0.22)';
    ctx.lineWidth = 1;
    for (let gx = -Math.floor(xRange); gx <= Math.floor(xRange); gx++) {
      const px = toPxX(gx);
      ctx.beginPath();
      ctx.moveTo(px, 0);
      ctx.lineTo(px, h);
      ctx.stroke();
    }
    const ySpan = Math.floor(xRange * 0.65);
    for (let gy = -ySpan; gy <= ySpan; gy++) {
      const py = toPxY(gy);
      ctx.beginPath();
      ctx.moveTo(0, py);
      ctx.lineTo(w, py);
      ctx.stroke();
    }

    // Axes
    ctx.strokeStyle = 'rgba(100, 116, 139, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, toPxY(0));
    ctx.lineTo(w, toPxY(0));
    ctx.moveTo(toPxX(0), 0);
    ctx.lineTo(toPxX(0), h);
    ctx.stroke();

    const colors = ['#2563eb', '#10b981', '#f59e0b', '#ec4899'];
    graphFns.forEach((fnStr, idx) => {
      if (!fnStr.trim()) return;
      const pts = sampleGraphFunction(fnStr, -xRange, xRange, 220);
      ctx.strokeStyle = colors[idx % colors.length];
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      let started = false;
      for (const pt of pts) {
        if (pt.y === null || !Number.isFinite(pt.y)) {
          started = false;
          continue;
        }
        const px = toPxX(pt.x);
        const py = toPxY(pt.y);
        if (!started) {
          ctx.moveTo(px, py);
          started = true;
        } else {
          ctx.lineTo(px, py);
        }
      }
      ctx.stroke();
    });
  }, [section, graphFns, xRange]);

  // Generate QR SVG & PNG
  useEffect(() => {
    if (section !== 'media-qr') return;
    const text = qrInput.trim() || 'https://cadence.study';
    void QRCode.toString(text, { type: 'svg', margin: 2 }).then(setQrSvg).catch(() => undefined);
    void QRCode.toDataURL(text, { width: 320, margin: 2 }).then(setQrPngUrl).catch(() => undefined);
  }, [section, qrInput]);

  // Render Image Studio Canvas
  useEffect(() => {
    if (!imgSrc || section !== 'media-qr') return;
    const canvas = imgCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const img = new window.Image();
    img.onload = () => {
      const maxW = 460;
      const scale = Math.min(1, maxW / img.width);
      canvas.width = Math.round(img.width * scale);
      canvas.height = Math.round(img.height * scale);
      ctx.filter = `brightness(${imgBrightness}%) contrast(${imgContrast}%) grayscale(${imgGrayscale ? 100 : 0}%)`;
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    };
    img.src = imgSrc;
  }, [imgSrc, imgBrightness, imgContrast, imgGrayscale, section]);

  // Render Geometry Construction Canvas
  useEffect(() => {
    if (section !== 'science') return;
    const canvas = geoCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const w = canvas.width;
    const h = canvas.height;
    ctx.clearRect(0, 0, w, h);

    ctx.strokeStyle = 'rgba(148,163,184,0.2)';
    for (let x = 20; x < w; x += 20) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    for (let y = 20; y < h; y += 20) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }

    if (geoPoints.length >= 2) {
      ctx.strokeStyle = '#2563eb';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(geoPoints[0].x, geoPoints[0].y);
      for (let i = 1; i < geoPoints.length; i++) ctx.lineTo(geoPoints[i].x, geoPoints[i].y);
      if (geoPoints.length >= 3) ctx.closePath();
      ctx.stroke();
    }
    geoPoints.forEach((p, idx) => {
      ctx.fillStyle = '#0ea5e9';
      ctx.beginPath();
      ctx.arc(p.x, p.y, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'currentColor';
      ctx.font = '11px sans-serif';
      ctx.fillText(`P${idx + 1}`, p.x + 8, p.y - 6);
    });
  }, [section, geoPoints]);

  const copyText = (id: string, value: string) => {
    void navigator.clipboard?.writeText(value);
    setCopiedId(id);
    window.setTimeout(() => setCopiedId(null), 1500);
  };

  const applyTransform = (kind: TextTransformKind) => {
    try {
      const next = formatTextTransform(omnia.scratchpadMarkdown, kind);
      setOmniaState((p) => ({ ...p, scratchpadMarkdown: next }), true);
    } catch {
      // ignore invalid JSON transform
    }
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight">OMNIA Productivity Utilities</h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Calculators, multi-function grapher, solvers, Markdown &amp; diff tools, citations, QR &amp; media processor, and 118-element scientific reference.
          </p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {(
            [
              ['calc', 'Calculators & Solvers', Calculator],
              ['writing', 'Writing, Diff & Citations', FileText],
              ['media-qr', 'QR, Image & PDF Tools', QrCode],
              ['science', 'Periodic Table & Geometry', Atom],
            ] as Array<[UtilitySection, string, React.FC<{ className?: string }>]>
          ).map(([id, label, Icon]) => (
            <button
              key={id}
              type="button"
              onClick={() => setSection(id)}
              className={`px-3 py-1.5 rounded-xl text-xs font-medium flex items-center gap-1.5 border ${
                section === id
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

      {section === 'calc' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Scientific Calculator */}
          <div className="glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Scientific Calculator</h3>
              <div className="flex items-center gap-1">
                {(['rad', 'deg'] as const).map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => setAngleMode(m)}
                    className={`px-2 py-0.5 rounded text-[11px] uppercase ${
                      angleMode === m ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]' : 'border border-[var(--cadence-border)]'
                    }`}
                  >
                    {m}
                  </button>
                ))}
              </div>
            </div>
            <input
              type="text"
              value={expr}
              onChange={(e) => setExpr(e.target.value)}
              aria-label="Mathematical expression"
              className="w-full font-mono-tabular text-sm px-3 py-2.5 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <div className="flex items-center justify-between px-3 py-2 rounded-xl bg-[var(--cadence-surface-muted)]">
              <span className="text-xs text-[var(--cadence-text-muted)]">Result</span>
              <span className={`font-mono-tabular text-lg font-bold ${evalOut.ok ? '' : 'text-rose-500 text-xs'}`}>
                {evalOut.ok ? evalOut.formatted : evalOut.error}
              </span>
            </div>
            <div className="grid grid-cols-5 gap-1.5 text-xs">
              {['sin(', 'cos(', 'tan(', 'sqrt(', 'ln(', 'log(', 'pi', 'e', '^', '!'].map((tok) => (
                <button
                  key={tok}
                  type="button"
                  onClick={() => setExpr((p) => p + tok)}
                  className="py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] font-mono-tabular"
                >
                  {tok}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  if (evalOut.ok && evalOut.formatted) {
                    setCalcHistory((h) => [{ expr, out: evalOut.formatted! }, ...h].slice(0, 6));
                  }
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
              >
                Save to History
              </button>
              <button
                type="button"
                onClick={() => setExpr('')}
                className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] text-xs"
              >
                Clear
              </button>
            </div>
            {calcHistory.length > 0 && (
              <ul className="text-xs space-y-1 pt-2 border-t border-[var(--cadence-border)]">
                {calcHistory.map((h, i) => (
                  <li key={i} className="flex justify-between font-mono-tabular text-[var(--cadence-text-muted)]">
                    <span className="truncate">{h.expr}</span>
                    <span className="font-semibold text-[var(--cadence-text)]">= {h.out}</span>
                  </li>
                ))}
              </ul>
            )}
          </div>

          {/* Multi-function Grapher */}
          <div className="glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Function Graphing Plotter</h3>
              <div className="flex items-center gap-2 text-xs">
                <span className="font-mono-tabular">±{xRange}</span>
                <input
                  type="range"
                  min={2}
                  max={20}
                  value={xRange}
                  onChange={(e) => setXRange(Number(e.target.value))}
                  aria-label="Graph range"
                  className="w-24 accent-[var(--cadence-accent)]"
                />
              </div>
            </div>
            <canvas
              ref={graphCanvasRef}
              width={480}
              height={240}
              className="w-full h-52 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
              {graphFns.map((fnStr, idx) => (
                <div key={idx} className="flex items-center gap-2">
                  <span className="text-xs font-mono-tabular text-[var(--cadence-text-muted)]">y{idx + 1}=</span>
                  <input
                    type="text"
                    value={fnStr}
                    onChange={(e) =>
                      setGraphFns((list) => list.map((v, i) => (i === idx ? e.target.value : v)))
                    }
                    className="flex-1 text-xs font-mono-tabular px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                  />
                </div>
              ))}
            </div>
          </div>

          {/* Equation Solver + Unit Converter */}
          <div className="glass-panel p-5 space-y-4">
            <h3 className="text-sm font-semibold">Polynomial Solver (ax² + bx + c = 0)</h3>
            <div className="grid grid-cols-3 gap-2 text-xs">
              {(
                [
                  ['a', coefA, setCoefA],
                  ['b', coefB, setCoefB],
                  ['c', coefC, setCoefC],
                ] as const
              ).map(([lbl, val, setter]) => (
                <label key={lbl} className="space-y-1">
                  <span className="font-mono-tabular text-[var(--cadence-text-muted)]">{lbl}</span>
                  <input
                    type="number"
                    value={val}
                    onChange={(e) => setter(Number(e.target.value))}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
                  />
                </label>
              ))}
            </div>
            <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] text-xs space-y-1">
              <div className="font-semibold">{polySol.summary}</div>
              <div className="font-mono-tabular text-[var(--cadence-accent)]">
                {polySol.roots.join(' · ') || 'No real or complex finite roots'}
              </div>
              {polySol.vertex && (
                <div className="text-[var(--cadence-text-muted)] font-mono-tabular">
                  Vertex: ({polySol.vertex.x}, {polySol.vertex.y})
                </div>
              )}
            </div>

            <div className="pt-3 border-t border-[var(--cadence-border)] space-y-2.5">
              <h3 className="text-sm font-semibold">Unit Converter</h3>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
                <select
                  value={unitCat}
                  onChange={(e) => {
                    const cat = e.target.value as UnitCategory;
                    setUnitCat(cat);
                    setFromUnit(UNIT_CATEGORIES[cat][0].id);
                    setToUnit(UNIT_CATEGORIES[cat][1]?.id ?? UNIT_CATEGORIES[cat][0].id);
                  }}
                  className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                >
                  {(Object.keys(UNIT_CATEGORIES) as UnitCategory[]).map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  value={unitVal}
                  onChange={(e) => setUnitVal(Number(e.target.value))}
                  className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
                />
                <select
                  value={fromUnit}
                  onChange={(e) => setFromUnit(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                >
                  {UNIT_CATEGORIES[unitCat].map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
                <select
                  value={toUnit}
                  onChange={(e) => setToUnit(e.target.value)}
                  className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                >
                  {UNIT_CATEGORIES[unitCat].map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="text-xs font-mono-tabular font-semibold">
                {unitVal} {fromUnit} = {convertedVal} {toUnit}
              </div>
            </div>
          </div>

          {/* Date, Percentage & Decision Randomizer */}
          <div className="glass-panel p-5 space-y-4">
            <h3 className="text-sm font-semibold">Date Span, Percentage &amp; Decision Picker</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input
                type="date"
                value={dateStart}
                onChange={(e) => setDateStart(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <input
                type="date"
                value={dateEnd}
                onChange={(e) => setDateEnd(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
            </div>
            <div className="text-xs font-mono-tabular text-[var(--cadence-text-muted)]">
              Span: <strong>{dateDiff.days} days</strong> ({dateDiff.weeks}w {dateDiff.remainingDays}d · {dateDiff.hours}h)
            </div>

            <div className="flex items-center gap-2 text-xs pt-2 border-t border-[var(--cadence-border)]">
              <input
                type="number"
                value={pctPart}
                onChange={(e) => setPctPart(Number(e.target.value))}
                className="w-20 px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
              <span>out of</span>
              <input
                type="number"
                value={pctWhole}
                onChange={(e) => setPctWhole(Number(e.target.value))}
                className="w-20 px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-mono-tabular"
              />
              <span className="font-mono-tabular font-semibold text-[var(--cadence-accent)]">
                = {pctWhole ? ((pctPart / pctWhole) * 100).toFixed(2) : '0'}%
              </span>
            </div>

            <div className="space-y-2 pt-2 border-t border-[var(--cadence-border)]">
              <div className="flex items-center justify-between text-xs font-medium">
                <span>Random Study Picker (One per line)</span>
                <button
                  type="button"
                  onClick={() => {
                    const opts = wheelOptions.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
                    if (opts.length > 0) {
                      const pick = opts[Math.floor(Math.random() * opts.length)];
                      setWheelPicked(pick);
                      logActivity('Random Decision Picked', pick, 'Utilities');
                    }
                  }}
                  className="px-2.5 py-1 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] flex items-center gap-1"
                >
                  <RefreshCw className="w-3 h-3" />
                  <span>Pick Random</span>
                </button>
              </div>
              <textarea
                rows={3}
                value={wheelOptions}
                onChange={(e) => setWheelOptions(e.target.value)}
                className="w-full text-xs p-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              {wheelPicked && (
                <div className="p-2 rounded-lg bg-[var(--cadence-accent-soft)] text-xs font-semibold text-center">
                  Selected: {wheelPicked}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {section === 'writing' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* Markdown Scratchpad + Analyzer + Transforms */}
          <div className="glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold">Markdown Scratchpad &amp; Readability Studio</h3>
              <div className="text-[11px] font-mono-tabular text-[var(--cadence-text-muted)]">
                {mdStats.words}w · {mdStats.characters}c · ~{mdStats.readingMinutes}m read
              </div>
            </div>
            <textarea
              rows={7}
              value={omnia.scratchpadMarkdown}
              onChange={(e) => setOmniaState((p) => ({ ...p, scratchpadMarkdown: e.target.value }))}
              className="w-full text-xs font-mono-tabular p-3 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <div className="flex flex-wrap gap-1.5">
              {(
                [
                  ['title', 'Title Case'],
                  ['upper', 'UPPER'],
                  ['lower', 'lower'],
                  ['sort-lines', 'Sort Lines'],
                  ['dedupe-lines', 'Dedupe Lines'],
                  ['strip-blank', 'Strip Blank'],
                  ['slug', 'Slugify'],
                  ['json-pretty', 'JSON Pretty'],
                ] as Array<[TextTransformKind, string]>
              ).map(([kind, label]) => (
                <button
                  key={kind}
                  type="button"
                  onClick={() => applyTransform(kind)}
                  className="px-2 py-1 rounded-lg border border-[var(--cadence-border)] text-[11px] hover:bg-[var(--cadence-surface-muted)]"
                >
                  {label}
                </button>
              ))}
            </div>
            {mdStats.hints.length > 0 && (
              <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 text-xs space-y-1">
                {mdStats.hints.map((h, i) => (
                  <div key={i}>{h}</div>
                ))}
              </div>
            )}
            <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] space-y-1 text-xs">
              <div className="text-[11px] font-medium text-[var(--cadence-text-muted)]">Structured Preview</div>
              {omnia.scratchpadMarkdown.split(/\r?\n/).map((line, i) => {
                if (line.startsWith('# ')) return <div key={i} className="text-base font-bold">{line.slice(2)}</div>;
                if (line.startsWith('## ')) return <div key={i} className="text-sm font-semibold">{line.slice(3)}</div>;
                if (line.startsWith('- ')) return <div key={i} className="pl-3">• {line.slice(2)}</div>;
                return <p key={i}>{line || '\u00A0'}</p>;
              })}
            </div>
          </div>

          {/* Line-by-line Text Diff & Citation Generator */}
          <div className="space-y-5">
            <div className="glass-panel p-5 space-y-3">
              <h3 className="text-sm font-semibold">Line-by-Line Text Diff Checker</h3>
              <div className="grid grid-cols-2 gap-2">
                <textarea
                  rows={4}
                  value={diffLeft}
                  onChange={(e) => setDiffLeft(e.target.value)}
                  aria-label="Original text"
                  className="text-xs font-mono-tabular p-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
                <textarea
                  rows={4}
                  value={diffRight}
                  onChange={(e) => setDiffRight(e.target.value)}
                  aria-label="Updated text"
                  className="text-xs font-mono-tabular p-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
              </div>
              <div className="max-h-36 overflow-y-auto rounded-lg border border-[var(--cadence-border)] font-mono-tabular text-[11px]">
                {diffLines.map((d, i) => (
                  <div
                    key={i}
                    className={`px-2 py-0.5 ${
                      d.type === 'added'
                        ? 'bg-emerald-500/15 text-emerald-700 dark:text-emerald-300'
                        : d.type === 'removed'
                          ? 'bg-rose-500/15 text-rose-700 dark:text-rose-300'
                          : ''
                    }`}
                  >
                    {d.type === 'added' ? '+ ' : d.type === 'removed' ? '- ' : '  '}
                    {d.line}
                  </div>
                ))}
              </div>
            </div>

            <div className="glass-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold">Academic Citation Generator</h3>
                <select
                  value={citeStyle}
                  onChange={(e) => setCiteStyle(e.target.value as CitationStyle)}
                  className="text-xs px-2 py-1 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                >
                  {(['APA', 'MLA', 'Chicago', 'Harvard', 'BibTeX'] as CitationStyle[]).map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <input
                  placeholder="Authors"
                  value={citeForm.authors}
                  onChange={(e) => setCiteForm((f) => ({ ...f, authors: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
                <input
                  placeholder="Year"
                  value={citeForm.year}
                  onChange={(e) => setCiteForm((f) => ({ ...f, year: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
                <input
                  placeholder="Title"
                  value={citeForm.title}
                  onChange={(e) => setCiteForm((f) => ({ ...f, title: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
                <input
                  placeholder="Publisher / Journal"
                  value={citeForm.publisherOrJournal}
                  onChange={(e) => setCiteForm((f) => ({ ...f, publisherOrJournal: e.target.value }))}
                  className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                />
              </div>
              <div className="p-2.5 rounded-lg bg-[var(--cadence-surface-muted)] text-xs font-mono-tabular flex items-start justify-between gap-2">
                <pre className="whitespace-pre-wrap flex-1">{citationText}</pre>
                <button
                  type="button"
                  onClick={() => copyText('cite', citationText)}
                  className="p-1.5 rounded border border-[var(--cadence-border)] shrink-0"
                >
                  {copiedId === 'cite' ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                </button>
              </div>
            </div>
          </div>

          {/* Code Snippet Organiser */}
          <div className="glass-panel p-5 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <Code2 className="w-4 h-4 text-[var(--cadence-accent)]" />
              <span>Code Snippet Organiser</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs">
              <input
                placeholder="Snippet title"
                value={newSnipTitle}
                onChange={(e) => setNewSnipTitle(e.target.value)}
                className="sm:col-span-2 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <input
                placeholder="Language"
                value={newSnipLang}
                onChange={(e) => setNewSnipLang(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
            </div>
            <textarea
              rows={2}
              placeholder="Code body..."
              value={newSnipCode}
              onChange={(e) => setNewSnipCode(e.target.value)}
              className="w-full text-xs font-mono-tabular p-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <button
              type="button"
              onClick={() => {
                if (!newSnipTitle.trim() || !newSnipCode.trim()) return;
                setOmniaState((p) => ({
                  ...p,
                  snippets: [
                    {
                      id: `snip-${Date.now()}`,
                      title: newSnipTitle.trim(),
                      language: newSnipLang.trim() || 'Text',
                      code: newSnipCode,
                      notes: '',
                    },
                    ...p.snippets,
                  ],
                }));
                setNewSnipTitle('');
                setNewSnipCode('');
              }}
              className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
            >
              Add Snippet
            </button>
            <div className="space-y-2 max-h-56 overflow-y-auto">
              {omnia.snippets.map((s) => (
                <div key={s.id} className="p-2.5 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs space-y-1">
                  <div className="flex items-center justify-between font-semibold">
                    <span>{s.title} · {s.language}</span>
                    <button
                      type="button"
                      onClick={() => copyText(s.id, s.code)}
                      className="text-[11px] text-[var(--cadence-accent)]"
                    >
                      {copiedId === s.id ? 'Copied' : 'Copy'}
                    </button>
                  </div>
                  <pre className="text-[11px] font-mono-tabular overflow-x-auto">{s.code}</pre>
                </div>
              ))}
            </div>
          </div>

          {/* Formula & Glossary Builder */}
          <div className="glass-panel p-5 space-y-3">
            <h3 className="text-sm font-semibold flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-[var(--cadence-accent)]" />
              <span>Personal Glossary &amp; Formula Reference</span>
            </h3>
            <div className="flex gap-2 text-xs">
              <input
                placeholder="Term or formula"
                value={newGlossaryTerm}
                onChange={(e) => setNewGlossaryTerm(e.target.value)}
                className="w-1/3 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <input
                placeholder="Definition or identity"
                value={newGlossaryDef}
                onChange={(e) => setNewGlossaryDef(e.target.value)}
                className="flex-1 px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <button
                type="button"
                onClick={() => {
                  if (!newGlossaryTerm.trim() || !newGlossaryDef.trim()) return;
                  setOmniaState((p) => ({
                    ...p,
                    glossary: [
                      {
                        id: `gl-${Date.now()}`,
                        term: newGlossaryTerm.trim(),
                        subject: 'General',
                        definition: newGlossaryDef.trim(),
                        example: '',
                      },
                      ...p.glossary,
                    ],
                  }));
                  setNewGlossaryTerm('');
                  setNewGlossaryDef('');
                }}
                className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
              >
                Add
              </button>
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto">
              {omnia.glossary.map((g) => (
                <div key={g.id} className="p-2.5 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs">
                  <div className="font-semibold">{g.term}</div>
                  <div className="text-[var(--cadence-text-muted)] mt-0.5">{g.definition}</div>
                  {g.example && <div className="font-mono-tabular text-[11px] text-[var(--cadence-accent)] mt-1">{g.example}</div>}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {section === 'media-qr' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* QR Code Generator */}
          <div className="glass-panel p-5 space-y-3">
            <h3 className="text-sm font-semibold">QR Code Studio (SVG &amp; PNG Export)</h3>
            <input
              type="text"
              value={qrInput}
              onChange={(e) => setQrInput(e.target.value)}
              placeholder="Enter URL, study link, or plain text..."
              className="w-full text-xs px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
            <div className="flex flex-wrap items-center gap-4">
              {qrSvg && (
                <div
                  className="w-40 h-40 p-2 rounded-xl bg-white border border-[var(--cadence-border)]"
                  dangerouslySetInnerHTML={{ __html: qrSvg }}
                />
              )}
              <div className="space-y-2 text-xs">
                <p className="text-[var(--cadence-text-muted)] max-w-xs">
                  Encodes URLs, flashcard share links, or study room IDs with ISO error correction.
                </p>
                {qrPngUrl && (
                  <a
                    href={qrPngUrl}
                    download="cadence-qr.png"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Download PNG</span>
                  </a>
                )}
              </div>
            </div>
          </div>

          {/* Image Filter & Format Converter */}
          <div className="glass-panel p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <ImageIcon className="w-4 h-4 text-[var(--cadence-accent)]" />
                <span>Image Studio &amp; Converter</span>
              </h3>
              <input
                type="file"
                accept="image/*"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = () => setImgSrc(String(reader.result));
                  reader.readAsDataURL(file);
                }}
                className="text-[11px] max-w-44"
              />
            </div>
            <div className="grid grid-cols-3 gap-2 text-xs">
              <label>
                <span>Brightness {imgBrightness}%</span>
                <input type="range" min={40} max={180} value={imgBrightness} onChange={(e) => setImgBrightness(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
              </label>
              <label>
                <span>Contrast {imgContrast}%</span>
                <input type="range" min={40} max={180} value={imgContrast} onChange={(e) => setImgContrast(Number(e.target.value))} className="w-full accent-[var(--cadence-accent)]" />
              </label>
              <label className="flex items-center gap-1.5 pt-4">
                <input type="checkbox" checked={imgGrayscale} onChange={(e) => setImgGrayscale(e.target.checked)} className="accent-[var(--cadence-accent)]" />
                <span>Grayscale</span>
              </label>
            </div>
            {imgSrc ? (
              <div className="space-y-2">
                <canvas ref={imgCanvasRef} className="max-w-full rounded-xl border border-[var(--cadence-border)]" />
                <div className="flex items-center gap-2 text-xs">
                  <select
                    value={imgFormat}
                    onChange={(e) => setImgFormat(e.target.value as typeof imgFormat)}
                    className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                  >
                    <option value="image/png">PNG</option>
                    <option value="image/jpeg">JPEG</option>
                    <option value="image/webp">WEBP</option>
                  </select>
                  <button
                    type="button"
                    onClick={() => {
                      const c = imgCanvasRef.current;
                      if (!c) return;
                      const url = c.toDataURL(imgFormat, 0.92);
                      const a = document.createElement('a');
                      a.href = url;
                      a.download = `edited-image.${imgFormat.split('/')[1]}`;
                      a.click();
                    }}
                    className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
                  >
                    Export Image
                  </button>
                </div>
              </div>
            ) : (
              <div className="py-10 text-center text-xs text-[var(--cadence-text-muted)] border border-dashed border-[var(--cadence-border)] rounded-xl">
                Upload an image file to adjust tone filters and convert between PNG, JPEG, and WEBP locally.
              </div>
            )}
          </div>

          {/* Batch File Renamer */}
          <div className="glass-panel p-5 space-y-3">
            <h3 className="text-sm font-semibold">Batch File Renamer &amp; Prefix Generator</h3>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <input
                value={batchPrefix}
                onChange={(e) => setBatchPrefix(e.target.value)}
                placeholder="Prefix"
                className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <button
                type="button"
                onClick={() => {
                  const renamed = batchRawNames
                    .split(/\r?\n/)
                    .filter(Boolean)
                    .map((n, i) => `${batchPrefix}${String(i + 1).padStart(2, '0')}_${n.trim().replace(/\s+/g, '_')}`)
                    .join('\n');
                  copyText('rename', renamed);
                }}
                className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
              >
                {copiedId === 'rename' ? 'Copied Output' : 'Copy Renamed List'}
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono-tabular">
              <textarea
                rows={4}
                value={batchRawNames}
                onChange={(e) => setBatchRawNames(e.target.value)}
                className="p-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
              <pre className="p-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] overflow-x-auto">
                {batchRawNames
                  .split(/\r?\n/)
                  .filter(Boolean)
                  .map((n, i) => `${batchPrefix}${String(i + 1).padStart(2, '0')}_${n.trim().replace(/\s+/g, '_')}`)
                  .join('\n')}
              </pre>
            </div>
          </div>

          {/* PDF Inspector */}
          <div className="glass-panel p-5 space-y-3">
            <h3 className="text-sm font-semibold">PDF Metadata &amp; Page Counter</h3>
            <input
              type="file"
              accept="application/pdf,.pdf"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (!file) return;
                const reader = new FileReader();
                reader.onload = () => {
                  const raw = String(reader.result || '');
                  const pageMatches = raw.match(/\/Type\s*\/Page\b/g);
                  const headerMatch = raw.match(/%PDF-\d\.\d/);
                  setPdfInfo({
                    name: file.name,
                    sizeKb: Math.round(file.size / 1024),
                    pagesEst: Math.max(1, pageMatches?.length ?? 1),
                    header: headerMatch?.[0] ?? 'PDF Document',
                  });
                };
                reader.readAsText(file);
              }}
              className="text-xs"
            />
            {pdfInfo ? (
              <div className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] text-xs space-y-1 font-mono-tabular">
                <div>File: <strong>{pdfInfo.name}</strong></div>
                <div>Format: {pdfInfo.header}</div>
                <div>Estimated Pages: {pdfInfo.pagesEst}</div>
                <div>Size: {pdfInfo.sizeKb} KB</div>
              </div>
            ) : (
              <p className="text-xs text-[var(--cadence-text-muted)]">
                Select any local PDF to inspect version spec, page count, and file weight offline.
              </p>
            )}
          </div>
        </div>
      )}

      {section === 'science' && (
        <div className="space-y-5">
          {/* 118-Element Periodic Table */}
          <div className="glass-panel p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold">Interactive 118-Element Periodic Table</h3>
                <p className="text-xs text-[var(--cadence-text-muted)]">
                  Click any element to inspect atomic number, weight, phase, and group classification.
                </p>
              </div>
              <input
                type="text"
                value={elSearch}
                onChange={(e) => setElSearch(e.target.value)}
                placeholder="Filter element..."
                className="text-xs px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              />
            </div>

            <div className="overflow-x-auto pb-2">
              <div
                className="grid gap-1 min-w-[820px]"
                style={{ gridTemplateColumns: 'repeat(18, minmax(38px, 1fr))' }}
              >
                {PERIODIC_ELEMENTS.map((el) => {
                  const q = elSearch.trim().toLowerCase();
                  const dimmed =
                    q &&
                    !el.name.toLowerCase().includes(q) &&
                    !el.symbol.toLowerCase().includes(q) &&
                    String(el.number) !== q;
                  const active = selectedEl.number === el.number;
                  return (
                    <button
                      key={el.number}
                      type="button"
                      onClick={() => setSelectedEl(el)}
                      style={{ gridRow: el.row, gridColumn: el.col }}
                      className={`p-1 rounded-lg border text-left transition-all ${
                        active
                          ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent scale-105 z-10'
                          : 'bg-[var(--cadence-surface-muted)] border-[var(--cadence-border)] hover:border-[var(--cadence-accent)]'
                      } ${dimmed ? 'opacity-25' : ''}`}
                    >
                      <div className="text-[9px] font-mono-tabular opacity-75">{el.number}</div>
                      <div className="text-xs font-bold leading-tight">{el.symbol}</div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] flex flex-wrap items-center justify-between gap-3 text-xs">
              <div>
                <div className="text-base font-bold">
                  {selectedEl.number}. {selectedEl.name} ({selectedEl.symbol})
                </div>
                <div className="text-[var(--cadence-text-muted)] mt-0.5">{selectedEl.summary}</div>
              </div>
              <div className="font-mono-tabular text-right">
                <div className="font-semibold">{selectedEl.mass} u</div>
                <div className="text-[var(--cadence-text-muted)]">{selectedEl.phase}</div>
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {/* Scientific Constants */}
            <div className="glass-panel p-5 space-y-3">
              <h3 className="text-sm font-semibold flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-[var(--cadence-accent)]" />
                <span>Physical &amp; Mathematical Constants</span>
              </h3>
              <div className="max-h-64 overflow-y-auto space-y-1.5 text-xs">
                {SCIENTIFIC_CONSTANTS.map((c) => (
                  <div
                    key={c.symbol}
                    className="flex items-center justify-between p-2 rounded-lg bg-[var(--cadence-surface-muted)]"
                  >
                    <div>
                      <span className="font-mono-tabular font-bold mr-2">{c.symbol}</span>
                      <span>{c.name}</span>
                    </div>
                    <span className="font-mono-tabular text-[var(--cadence-accent)]">{c.value}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Geometry Construction Sandbox */}
            <div className="glass-panel p-5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-semibold flex items-center gap-2">
                  <Shapes className="w-4 h-4 text-[var(--cadence-accent)]" />
                  <span>Interactive Geometry Canvas</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setGeoPoints([])}
                  className="text-xs px-2.5 py-1 rounded-lg border border-[var(--cadence-border)]"
                >
                  Clear Vertices
                </button>
              </div>
              <canvas
                ref={geoCanvasRef}
                width={420}
                height={220}
                onClick={(e) => {
                  const rect = e.currentTarget.getBoundingClientRect();
                  const x = ((e.clientX - rect.left) / rect.width) * e.currentTarget.width;
                  const y = ((e.clientY - rect.top) / rect.height) * e.currentTarget.height;
                  setGeoPoints((pts) => [...pts, { x: Math.round(x), y: Math.round(y) }]);
                }}
                className="w-full h-52 rounded-xl bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] cursor-crosshair"
              />
              <div className="text-xs text-[var(--cadence-text-muted)] font-mono-tabular">
                Click anywhere on the grid to place vertices ({geoPoints.length} vertices placed).
                {geoPoints.length >= 3 &&
                  ` Perimeter ≈ ${Math.round(
                    geoPoints.reduce((acc, p, i) => {
                      const next = geoPoints[(i + 1) % geoPoints.length];
                      return acc + Math.hypot(next.x - p.x, next.y - p.y);
                    }, 0)
                  )} px`}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
