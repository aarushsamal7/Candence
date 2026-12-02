import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Bookmark,
  Brush,
  Check,
  Compass,
  Download,
  Eraser,
  Flame,
  Globe,
  Heart,
  Palette,
  Play,
  Plus,
  RefreshCw,
  RotateCcw,
  Sparkles,
  Square,
  Trash2,
  Type,
} from 'lucide-react';
import { useUniverse } from '../../../context/OmniaUniverseContext';
import { DISCOVERY_POOL, RANDOM_COUNTRIES } from '../../../data/omniaUniverseData';
import { CreativeArtwork, PersonalRoutine } from '../../../types/omniaUniverse';
import { computeRoutineConsistencyPct, computeRoutineStreak } from '../../../utils/omniaUniverse';

export const CreativeStudioView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [studioMode, setStudioMode] = useState<'canvas' | 'palettes' | 'typography' | 'gallery'>('canvas');
  const [artKind, setArtKind] = useState<CreativeArtwork['kind']>('Painting / Doodle');
  const [artTitle, setArtTitle] = useState('Midnight Study Sketch');
  const [brushColor, setBrushColor] = useState('#2563eb');
  const [brushSize, setBrushSize] = useState(6);
  const [tool, setTool] = useState<'brush' | 'eraser' | 'rect'>('brush');
  const [bgHex, setBgHex] = useState('#0f172a');
  const [gradA, setGradA] = useState('#1d4ed8');
  const [gradB, setGradB] = useState('#7c3aed');
  const [typoSample, setTypoSample] = useState('Quiet Craft & Curiosity');
  const [typoFont, setTypoFont] = useState('Georgia, serif');
  const [typoSize, setTypoSize] = useState(34);

  const [paletteName, setPaletteName] = useState('');
  const [paletteHexes, setPaletteHexes] = useState('#0f172a, #2563eb, #38bdf8, #e2e8f0');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);

  const resetCanvasWithBg = (hex = bgHex) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = hex;
    ctx.fillRect(0, 0, c.width, c.height);
  };

  useEffect(() => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    ctx.fillStyle = bgHex;
    ctx.fillRect(0, 0, c.width, c.height);
  }, []);

  const paintGradientBackdrop = () => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, gradA);
    grad.addColorStop(1, gradB);
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);
  };

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current!;
    const rect = c.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * c.width,
      y: ((e.clientY - rect.top) / rect.height) * c.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const pt = getCoords(e);
    if (tool === 'rect') {
      ctx.fillStyle = brushColor;
      ctx.fillRect(pt.x - brushSize * 3, pt.y - brushSize * 2, brushSize * 6, brushSize * 4);
      return;
    }
    drawingRef.current = true;
    lastPtRef.current = pt;
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const c = canvasRef.current;
    if (!c) return;
    const ctx = c.getContext('2d');
    if (!ctx) return;
    const pt = getCoords(e);
    const prev = lastPtRef.current || pt;
    ctx.strokeStyle = tool === 'eraser' ? bgHex : brushColor;
    ctx.lineWidth = brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(prev.x, prev.y);
    ctx.lineTo(pt.x, pt.y);
    ctx.stroke();
    lastPtRef.current = pt;
  };

  const onPointerUp = () => {
    drawingRef.current = false;
    lastPtRef.current = null;
  };

  const saveArtwork = () => {
    const c = canvasRef.current;
    if (!c) return;
    const dataUrl = c.toDataURL('image/png');
    const artwork: CreativeArtwork = {
      id: `art-${Date.now()}`,
      title: artTitle.trim() || 'Untitled Studio Work',
      kind: artKind,
      dataUrl,
      createdAt: new Date().toISOString().slice(0, 10),
    };
    setUniverse((prev) => ({ ...prev, artworks: [artwork, ...prev.artworks] }));
  };

  const downloadCanvasPng = () => {
    const c = canvasRef.current;
    if (!c) return;
    const a = document.createElement('a');
    a.href = c.toDataURL('image/png');
    a.download = `${artTitle.trim().replace(/\s+/g, '-').toLowerCase() || 'omnia-artwork'}.png`;
    a.click();
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Creative Studio</h1>
          <p className="text-sm opacity-75">
            Free-hand sketch & wallpaper canvas, gradient generator, color palette designer, typography playground, and personal gallery.
          </p>
        </div>

        <div className="flex flex-wrap gap-1 rounded-xl bg-slate-500/10 p-1 text-xs font-semibold">
          {(
            [
              ['canvas', 'Drawing & Poster Canvas'],
              ['palettes', 'Palettes & Gradients'],
              ['typography', 'Typography Playground'],
              ['gallery', `Gallery (${universe.artworks.length})`],
            ] as const
          ).map(([id, label]) => (
            <button
              key={id}
              onClick={() => setStudioMode(id)}
              className={`rounded-lg px-3 py-1.5 ${studioMode === id ? 'bg-blue-600 text-white' : 'opacity-75'}`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {studioMode === 'canvas' && (
        <div className="grid gap-5 lg:grid-cols-4">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-3 h-fit">
            <input
              value={artTitle}
              onChange={(e) => setArtTitle(e.target.value)}
              placeholder="Artwork title"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <select
              value={artKind}
              onChange={(e) => setArtKind(e.target.value as CreativeArtwork['kind'])}
              className="w-full rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
            >
              <option value="Painting / Doodle">Painting / Doodle</option>
              <option value="Poster">Poster Design</option>
              <option value="Wallpaper">Custom Wallpaper</option>
              <option value="Moodboard">Moodboard</option>
              <option value="Sticker / Logo">Sticker / Logo</option>
            </select>

            <div className="grid grid-cols-3 gap-1.5 text-xs">
              <button
                onClick={() => setTool('brush')}
                className={`flex items-center justify-center gap-1 rounded-lg py-2 font-semibold ${
                  tool === 'brush' ? 'bg-blue-600 text-white' : 'bg-slate-500/15'
                }`}
              >
                <Brush className="h-3.5 w-3.5" /> Brush
              </button>
              <button
                onClick={() => setTool('rect')}
                className={`flex items-center justify-center gap-1 rounded-lg py-2 font-semibold ${
                  tool === 'rect' ? 'bg-blue-600 text-white' : 'bg-slate-500/15'
                }`}
              >
                <Square className="h-3.5 w-3.5" /> Stamp
              </button>
              <button
                onClick={() => setTool('eraser')}
                className={`flex items-center justify-center gap-1 rounded-lg py-2 font-semibold ${
                  tool === 'eraser' ? 'bg-blue-600 text-white' : 'bg-slate-500/15'
                }`}
              >
                <Eraser className="h-3.5 w-3.5" /> Erase
              </button>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span>Stroke Color</span>
              <input type="color" value={brushColor} onChange={(e) => setBrushColor(e.target.value)} />
            </div>
            <div>
              <div className="flex justify-between text-xs">
                <span>Brush Size</span>
                <span>{brushSize}px</span>
              </div>
              <input
                type="range"
                min={2}
                max={36}
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-full"
              />
            </div>

            <div className="border-t border-slate-500/15 pt-3 space-y-2 text-xs">
              <div className="flex items-center justify-between">
                <span>Solid Backdrop</span>
                <input
                  type="color"
                  value={bgHex}
                  onChange={(e) => {
                    setBgHex(e.target.value);
                    resetCanvasWithBg(e.target.value);
                  }}
                />
              </div>
              <div className="flex items-center justify-between gap-2">
                <input type="color" value={gradA} onChange={(e) => setGradA(e.target.value)} />
                <input type="color" value={gradB} onChange={(e) => setGradB(e.target.value)} />
                <button
                  onClick={paintGradientBackdrop}
                  className="flex-1 rounded-lg bg-slate-500/15 px-2 py-1.5 font-semibold hover:bg-slate-500/25"
                >
                  Apply Gradient
                </button>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-2">
              <button
                onClick={() => resetCanvasWithBg(bgHex)}
                className="flex items-center justify-center gap-1 rounded-xl border border-slate-500/25 py-2 text-xs font-semibold"
              >
                <RotateCcw className="h-3.5 w-3.5" /> Clear
              </button>
              <button
                onClick={downloadCanvasPng}
                className="flex items-center justify-center gap-1 rounded-xl border border-slate-500/25 py-2 text-xs font-semibold"
              >
                <Download className="h-3.5 w-3.5" /> PNG
              </button>
              <button
                onClick={saveArtwork}
                className="col-span-2 rounded-xl bg-blue-600 py-2.5 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Save to Personal Gallery
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
            <canvas
              ref={canvasRef}
              width={900}
              height={520}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerLeave={onPointerUp}
              className="w-full cursor-crosshair touch-none rounded-xl border border-slate-500/25"
            />
          </div>
        </div>
      )}

      {studioMode === 'palettes' && (
        <div className="grid gap-5 lg:grid-cols-2">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-4">
            <h2 className="flex items-center gap-2 text-base font-bold">
              <Palette className="h-4 w-4 text-blue-500" /> Personal Color Palettes
            </h2>
            <div className="flex gap-2">
              <input
                value={paletteName}
                onChange={(e) => setPaletteName(e.target.value)}
                placeholder="Palette title"
                className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
              />
              <input
                value={paletteHexes}
                onChange={(e) => setPaletteHexes(e.target.value)}
                placeholder="#hex, #hex..."
                className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-xs font-mono"
              />
              <button
                onClick={() => {
                  const colors = paletteHexes
                    .split(',')
                    .map((s) => s.trim())
                    .filter((s) => /^#[0-9a-fA-F]{3,8}$/.test(s));
                  if (!paletteName.trim() || colors.length === 0) return;
                  setUniverse((prev) => ({
                    ...prev,
                    palettes: [{ id: `pal-${Date.now()}`, name: paletteName.trim(), colors }, ...prev.palettes],
                  }));
                  setPaletteName('');
                }}
                className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white"
              >
                Save
              </button>
            </div>
            <div className="space-y-3">
              {universe.palettes.map((pal) => (
                <div key={pal.id} className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-3">
                  <div className="mb-2 flex items-center justify-between text-xs font-bold">
                    <span>{pal.name}</span>
                    <button
                      onClick={() =>
                        setUniverse((prev) => ({ ...prev, palettes: prev.palettes.filter((p) => p.id !== pal.id) }))
                      }
                      className="opacity-60 hover:text-rose-500"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                  <div className="grid grid-cols-5 gap-2">
                    {pal.colors.map((hex, i) => (
                      <button
                        key={i}
                        onClick={() => setBrushColor(hex)}
                        className="group rounded-lg p-2 text-[10px] font-mono text-white shadow-sm"
                        style={{ backgroundColor: hex }}
                        title="Click to load into Studio Brush"
                      >
                        <span className="rounded bg-black/45 px-1">{hex}</span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-4">
            <h2 className="text-base font-bold">Live Gradient Wallpaper Generator</h2>
            <div
              className="h-48 w-full rounded-2xl border border-slate-500/20 shadow-inner"
              style={{ background: `linear-gradient(135deg, ${gradA}, ${gradB})` }}
            />
            <div className="flex items-center gap-4 text-xs">
              <label className="flex items-center gap-2">
                Start <input type="color" value={gradA} onChange={(e) => setGradA(e.target.value)} />
              </label>
              <label className="flex items-center gap-2">
                End <input type="color" value={gradB} onChange={(e) => setGradB(e.target.value)} />
              </label>
              <code className="flex-1 truncate rounded-lg bg-slate-500/15 px-2.5 py-1.5 font-mono">
                linear-gradient(135deg, {gradA}, {gradB})
              </code>
            </div>
          </div>
        </div>
      )}

      {studioMode === 'typography' && (
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-6 backdrop-blur-xl space-y-4">
          <div className="flex flex-wrap items-center gap-3">
            <Type className="h-4 w-4 text-blue-500" />
            <select
              value={typoFont}
              onChange={(e) => setTypoFont(e.target.value)}
              className="rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
            >
              <option value="Georgia, serif">Editorial Serif (Georgia)</option>
              <option value="Arial, sans-serif">Clean Sans (Arial)</option>
              <option value="'Courier New', monospace">Typewriter Mono</option>
              <option value="'Trebuchet MS', sans-serif">Modern Display</option>
            </select>
            <input
              type="range"
              min={18}
              max={64}
              value={typoSize}
              onChange={(e) => setTypoSize(Number(e.target.value))}
            />
            <span className="text-xs font-mono">{typoSize}px</span>
          </div>
          <input
            value={typoSample}
            onChange={(e) => setTypoSample(e.target.value)}
            className="w-full rounded-xl border border-slate-500/25 bg-transparent px-4 py-2 text-sm"
          />
          <div
            className="rounded-2xl border border-slate-500/20 p-10 text-center"
            style={{ fontFamily: typoFont, fontSize: `${typoSize}px`, background: `linear-gradient(135deg, ${gradA}22, ${gradB}22)` }}
          >
            {typoSample}
          </div>
        </div>
      )}

      {studioMode === 'gallery' && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {universe.artworks.length === 0 ? (
            <div className="col-span-full rounded-2xl border border-dashed border-slate-500/30 p-8 text-center text-sm opacity-75">
              No saved artworks yet. Draw or design a wallpaper on the Canvas tab and click “Save to Personal Gallery”.
            </div>
          ) : (
            universe.artworks.map((art) => (
              <div key={art.id} className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
                <img src={art.dataUrl} alt={art.title} className="h-44 w-full rounded-xl object-cover" />
                <div className="mt-2 flex items-center justify-between">
                  <div>
                    <div className="text-sm font-bold">{art.title}</div>
                    <div className="text-xs opacity-70">
                      {art.kind} · {art.createdAt}
                    </div>
                  </div>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({ ...prev, artworks: prev.artworks.filter((x) => x.id !== art.id) }))
                    }
                    className="rounded-lg p-1.5 opacity-60 hover:text-rose-500"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
};

export const CuriosityView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [countryIdx, setCountryIdx] = useState(0);
  const [search, setSearch] = useState('');

  const [customTitle, setCustomTitle] = useState('');
  const [customCat, setCustomCat] = useState('Personal Curiosity');
  const [customDetail, setCustomDetail] = useState('');

  const allItems = useMemo(() => {
    const customMapped = universe.customCuriosities.map((c) => ({ ...c, isCustom: true }));
    return [...customMapped, ...DISCOVERY_POOL.map((d) => ({ ...d, isCustom: false }))];
  }, [universe.customCuriosities]);

  const categories = useMemo(
    () => ['ALL', ...Array.from(new Set(allItems.map((i) => i.category)))],
    [allItems]
  );

  // Pick a deterministic daily featured item based on day-of-year
  const dailyIdx = Math.floor(Date.now() / 86_400_000) % DISCOVERY_POOL.length;
  const dailyFeatured = DISCOVERY_POOL[dailyIdx];
  const randomCountry = RANDOM_COUNTRIES[countryIdx % RANDOM_COUNTRIES.length];

  const filtered = allItems.filter((it) => {
    const q = search.trim().toLowerCase();
    const catOk = selectedCategory === 'ALL' || it.category === selectedCategory;
    const searchOk = !q || it.title.toLowerCase().includes(q) || it.detail.toLowerCase().includes(q);
    return catOk && searchOk;
  });

  const isSaved = (title: string) => universe.savedDiscoveries.some((s) => s.title === title);

  const toggleSaveDiscovery = (item: { category: string; title: string; detail: string }) => {
    setUniverse((prev) => {
      const exists = prev.savedDiscoveries.find((s) => s.title === item.title);
      if (exists) {
        return { ...prev, savedDiscoveries: prev.savedDiscoveries.filter((s) => s.title !== item.title) };
      }
      return {
        ...prev,
        savedDiscoveries: [
          {
            id: `sd-${Date.now()}`,
            category: item.category,
            title: item.title,
            detail: item.detail,
            savedAt: new Date().toISOString().slice(0, 10),
            favorite: false,
          },
          ...prev.savedDiscoveries,
        ],
      };
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Daily Discovery & Personal Curiosity</h1>
          <p className="text-sm opacity-75">
            Featured daily facts, science, vocabulary, inventions, random country explorer, and your saved curiosity archive.
          </p>
        </div>

        <input
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search discoveries..."
          className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3.5 py-2 text-sm backdrop-blur-xl"
        />
      </div>

      {/* Daily Featured + Random Country Explorer */}
      <div className="grid gap-5 lg:grid-cols-2">
        <div className="rounded-2xl border border-blue-500/30 bg-gradient-to-br from-blue-600/15 via-indigo-600/10 to-transparent p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs font-bold text-blue-500">
            <span className="flex items-center gap-1.5">
              <Sparkles className="h-4 w-4" /> Featured Today · {dailyFeatured.category}
            </span>
            <button
              onClick={() => toggleSaveDiscovery(dailyFeatured)}
              className="rounded-lg bg-blue-600/20 px-2.5 py-1 hover:bg-blue-600/30"
            >
              {isSaved(dailyFeatured.title) ? 'Saved ✓' : 'Save Discovery'}
            </button>
          </div>
          <h2 className="mt-2 text-lg font-bold">{dailyFeatured.title}</h2>
          <p className="mt-1.5 text-sm leading-relaxed opacity-85">{dailyFeatured.detail}</p>
        </div>

        <div className="rounded-2xl border border-emerald-500/30 bg-gradient-to-br from-emerald-600/15 via-teal-600/10 to-transparent p-5 backdrop-blur-xl">
          <div className="flex items-center justify-between text-xs font-bold text-emerald-500">
            <span className="flex items-center gap-1.5">
              <Globe className="h-4 w-4" /> Random Country Explorer
            </span>
            <button
              onClick={() => setCountryIdx((i) => (i + 1) % RANDOM_COUNTRIES.length)}
              className="flex items-center gap-1 rounded-lg bg-emerald-600/20 px-2.5 py-1 hover:bg-emerald-600/30"
            >
              <RefreshCw className="h-3.5 w-3.5" /> Explore Another
            </button>
          </div>
          <h2 className="mt-2 text-lg font-bold">
            {randomCountry.name} · <span className="text-sm font-normal opacity-80">{randomCountry.capital}</span>
          </h2>
          <div className="text-xs opacity-70">{randomCountry.region}</div>
          <p className="mt-1.5 text-sm leading-relaxed opacity-85">{randomCountry.highlight}</p>
        </div>
      </div>

      {/* Category Filter */}
      <div className="flex flex-wrap gap-1.5">
        {categories.map((cat) => (
          <button
            key={cat}
            onClick={() => setSelectedCategory(cat)}
            className={`rounded-xl px-3 py-1.5 text-xs font-semibold ${
              selectedCategory === cat ? 'bg-blue-600 text-white' : 'border border-slate-500/20 bg-[var(--omnia-card)]'
            }`}
          >
            {cat === 'ALL' ? 'All Discoveries' : cat}
          </button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Custom Curiosity + Saved List */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Compass className="h-3.5 w-3.5 text-blue-500" /> Record Custom Curiosity
            </div>
            <input
              value={customTitle}
              onChange={(e) => setCustomTitle(e.target.value)}
              placeholder="Word, concept, or invention..."
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-sm"
            />
            <input
              value={customCat}
              onChange={(e) => setCustomCat(e.target.value)}
              placeholder="Category"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-xs"
            />
            <textarea
              rows={2}
              value={customDetail}
              onChange={(e) => setCustomDetail(e.target.value)}
              placeholder="What makes it fascinating?"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-2 text-xs"
            />
            <button
              onClick={() => {
                if (!customTitle.trim()) return;
                setUniverse((prev) => ({
                  ...prev,
                  customCuriosities: [
                    { id: `cc-${Date.now()}`, category: customCat.trim() || 'Curiosity', title: customTitle.trim(), detail: customDetail.trim() },
                    ...prev.customCuriosities,
                  ],
                }));
                setCustomTitle('');
                setCustomDetail('');
              }}
              className="w-full rounded-xl bg-blue-600 py-2 text-xs font-semibold text-white"
            >
              Add to Curiosity Feed
            </button>
          </div>

          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Bookmark className="h-3.5 w-3.5 text-amber-500" /> Saved Discoveries ({universe.savedDiscoveries.length})
            </div>
            {universe.savedDiscoveries.length === 0 ? (
              <p className="text-xs opacity-65">Click “Save” on any card to build your curiosity collection.</p>
            ) : (
              universe.savedDiscoveries.map((sd) => (
                <div key={sd.id} className="flex items-center justify-between rounded-xl bg-slate-500/10 px-3 py-2 text-xs">
                  <span className="font-semibold">{sd.title}</span>
                  <button
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        savedDiscoveries: prev.savedDiscoveries.map((x) =>
                          x.id === sd.id ? { ...x, favorite: !x.favorite } : x
                        ),
                      }))
                    }
                    className={sd.favorite ? 'text-rose-500' : 'opacity-50'}
                  >
                    <Heart className="h-3.5 w-3.5 fill-current" />
                  </button>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Discovery Grid */}
        <div className="lg:col-span-2 grid gap-3.5 sm:grid-cols-2">
          {filtered.map((item) => {
            const saved = isSaved(item.title);
            return (
              <div key={item.id} className="flex flex-col justify-between rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wide text-blue-500">{item.category}</div>
                  <h3 className="mt-1 text-sm font-bold">{item.title}</h3>
                  <p className="mt-1.5 text-xs leading-relaxed opacity-80">{item.detail}</p>
                </div>
                <button
                  onClick={() => toggleSaveDiscovery(item)}
                  className={`mt-3 w-full rounded-xl py-1.5 text-xs font-semibold ${
                    saved ? 'bg-emerald-500/20 text-emerald-600 dark:text-emerald-300' : 'bg-slate-500/15 hover:bg-slate-500/25'
                  }`}
                >
                  {saved ? 'Saved in Archive ✓' : 'Save Discovery'}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

const WEEKDAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

export const RoutinesView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [selectedId, setSelectedId] = useState(universe.routines[0]?.id || '');
  const [activeTimerStepId, setActiveTimerStepId] = useState<string | null>(null);
  const [secondsLeft, setSecondsLeft] = useState(0);

  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<PersonalRoutine['kind']>('Morning');
  const [stepTitle, setStepTitle] = useState('');
  const [stepMinutes, setStepMinutes] = useState('5');

  const todayIso = new Date().toISOString().slice(0, 10);
  const active = universe.routines.find((r) => r.id === selectedId) || universe.routines[0] || null;

  useEffect(() => {
    if (!activeTimerStepId || secondsLeft <= 0) return;
    const t = window.setInterval(() => setSecondsLeft((s) => Math.max(0, s - 1)), 1000);
    return () => window.clearInterval(t);
  }, [activeTimerStepId, secondsLeft]);

  const updateActive = (fn: (r: PersonalRoutine) => PersonalRoutine) => {
    if (!active) return;
    setUniverse((prev) => ({
      ...prev,
      routines: prev.routines.map((r) => (r.id === active.id ? fn(r) : r)),
    }));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Habits & Routines</h1>
          <p className="text-sm opacity-75">
            Step-by-step morning, evening, and wellness rituals with live step timers, rest-day rules, and 14-day consistency metrics.
          </p>
        </div>

        <div className="flex gap-2">
          <input
            value={newTitle}
            onChange={(e) => setNewTitle(e.target.value)}
            placeholder="New routine name"
            className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-sm"
          />
          <select
            value={newKind}
            onChange={(e) => setNewKind(e.target.value as PersonalRoutine['kind'])}
            className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-2.5 py-2 text-xs"
          >
            <option value="Morning">Morning</option>
            <option value="Evening">Evening</option>
            <option value="Deep Study">Deep Study</option>
            <option value="Wellness">Wellness</option>
            <option value="Custom">Custom</option>
          </select>
          <button
            onClick={() => {
              if (!newTitle.trim()) return;
              const next: PersonalRoutine = {
                id: `rt-${Date.now()}`,
                title: newTitle.trim(),
                kind: newKind,
                reminderTime: '08:00',
                restWeekdays: [],
                steps: [{ id: `rs-${Date.now()}`, title: 'Initial anchor habit', minutes: 5 }],
                completionsByDate: {},
                notes: '',
              };
              setUniverse((prev) => ({ ...prev, routines: [next, ...prev.routines] }));
              setSelectedId(next.id);
              setNewTitle('');
            }}
            className="rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white"
          >
            Create
          </button>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="space-y-3">
          {universe.routines.map((rt) => {
            const streak = computeRoutineStreak(rt, todayIso);
            const pct = computeRoutineConsistencyPct(rt, todayIso, 14);
            return (
              <button
                key={rt.id}
                onClick={() => setSelectedId(rt.id)}
                className={`w-full rounded-2xl border p-4 text-left backdrop-blur-xl transition ${
                  active?.id === rt.id ? 'border-blue-500 bg-blue-500/10' : 'border-slate-500/20 bg-[var(--omnia-card)]'
                }`}
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-blue-500">
                    {rt.kind} · {rt.reminderTime}
                  </span>
                  <span className="flex items-center gap-1 font-bold text-amber-500">
                    <Flame className="h-3.5 w-3.5" /> {streak}d streak
                  </span>
                </div>
                <div className="mt-1 text-sm font-bold">{rt.title}</div>
                <div className="mt-2 flex items-center justify-between text-xs opacity-75">
                  <span>{rt.steps.length} steps</span>
                  <span>14d Consistency: {pct}%</span>
                </div>
              </button>
            );
          })}
        </div>

        {active && (
          <div className="lg:col-span-2 rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold">{active.title}</h2>
                <p className="text-xs opacity-75">
                  Streak: {computeRoutineStreak(active, todayIso)} days · 14-day consistency:{' '}
                  {computeRoutineConsistencyPct(active, todayIso, 14)}%
                </p>
              </div>
              <button
                onClick={() =>
                  setUniverse((prev) => ({ ...prev, routines: prev.routines.filter((r) => r.id !== active.id) }))
                }
                className="rounded-lg p-1.5 opacity-60 hover:bg-rose-500/15 hover:text-rose-500"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>

            {activeTimerStepId && (
              <div className="flex items-center justify-between rounded-xl border border-blue-500/35 bg-blue-500/10 px-4 py-3">
                <span className="text-xs font-bold">
                  Active Step Timer: {active.steps.find((s) => s.id === activeTimerStepId)?.title}
                </span>
                <span className="font-mono text-base font-bold text-blue-500">
                  {Math.floor(secondsLeft / 60)}:{String(secondsLeft % 60).padStart(2, '0')}
                </span>
              </div>
            )}

            {/* Step Checklist */}
            <div className="space-y-2">
              {active.steps.map((st, idx) => {
                const doneIds = active.completionsByDate[todayIso] ?? [];
                const isDone = doneIds.includes(st.id);
                return (
                  <div
                    key={st.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-slate-500/15 bg-slate-500/5 px-3.5 py-2.5"
                  >
                    <button
                      onClick={() =>
                        updateActive((r) => {
                          const cur = r.completionsByDate[todayIso] ?? [];
                          const next = cur.includes(st.id) ? cur.filter((x) => x !== st.id) : [...cur, st.id];
                          return { ...r, completionsByDate: { ...r.completionsByDate, [todayIso]: next } };
                        })
                      }
                      className="flex flex-1 items-center gap-3 text-left"
                    >
                      <span
                        className={`flex h-5 w-5 items-center justify-center rounded-md border ${
                          isDone ? 'border-emerald-500 bg-emerald-500 text-white' : 'border-slate-400'
                        }`}
                      >
                        {isDone && <Check className="h-3.5 w-3.5" />}
                      </span>
                      <span className={`text-sm font-medium ${isDone ? 'line-through opacity-55' : ''}`}>
                        {idx + 1}. {st.title}
                      </span>
                    </button>

                    <div className="flex items-center gap-2 text-xs">
                      <span className="opacity-70">{st.minutes}m</span>
                      <button
                        onClick={() => {
                          setActiveTimerStepId(st.id);
                          setSecondsLeft(st.minutes * 60);
                        }}
                        className="rounded-lg bg-blue-600/15 px-2 py-1 font-semibold text-blue-500 hover:bg-blue-600/25"
                      >
                        <Play className="inline h-3 w-3" /> Start
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Add Step */}
            <div className="flex gap-2">
              <input
                value={stepTitle}
                onChange={(e) => setStepTitle(e.target.value)}
                placeholder="Add routine step..."
                className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-sm"
              />
              <input
                type="number"
                value={stepMinutes}
                onChange={(e) => setStepMinutes(e.target.value)}
                className="w-16 rounded-xl border border-slate-500/25 bg-transparent px-2 py-1.5 text-sm"
              />
              <button
                onClick={() => {
                  if (!stepTitle.trim()) return;
                  updateActive((r) => ({
                    ...r,
                    steps: [...r.steps, { id: `rs-${Date.now()}`, title: stepTitle.trim(), minutes: Math.max(1, Number(stepMinutes) || 5) }],
                  }));
                  setStepTitle('');
                }}
                className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white"
              >
                <Plus className="inline h-3.5 w-3.5" /> Add Step
              </button>
            </div>

            {/* Rest Day Weekdays */}
            <div className="border-t border-slate-500/15 pt-3">
              <div className="mb-1.5 text-xs font-semibold opacity-75">
                Rest Days (Preserve streak without breaking consistency)
              </div>
              <div className="flex flex-wrap gap-1.5">
                {WEEKDAY_NAMES.map((name, wd) => {
                  const isRest = active.restWeekdays.includes(wd);
                  return (
                    <button
                      key={name}
                      onClick={() =>
                        updateActive((r) => ({
                          ...r,
                          restWeekdays: isRest ? r.restWeekdays.filter((x) => x !== wd) : [...r.restWeekdays, wd],
                        }))
                      }
                      className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                        isRest ? 'bg-amber-500/20 text-amber-600 dark:text-amber-300' : 'bg-slate-500/10'
                      }`}
                    >
                      {name}
                    </button>
                  );
                })}
              </div>
            </div>

            <textarea
              rows={2}
              value={active.notes}
              onChange={(e) => updateActive((r) => ({ ...r, notes: e.target.value }))}
              placeholder="Routine intention & notes..."
              className="w-full rounded-xl border border-slate-500/25 bg-transparent p-3 text-xs"
            />
          </div>
        )}
      </div>
    </div>
  );
};
