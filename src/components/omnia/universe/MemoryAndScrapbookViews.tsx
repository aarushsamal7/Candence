import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowDown,
  ArrowUp,
  Calendar,
  Copy,
  Download,
  Eye,
  EyeOff,
  FolderPlus,
  Grid,
  Heart,
  Image as ImageIcon,
  Layers,
  MapPin,
  Maximize2,
  Play,
  Plus,
  RotateCcw,
  Search,
  Sparkles,
  Sticker,
  Trash2,
  Upload,
  Users,
  X,
} from 'lucide-react';
import { useUniverse } from '../../../context/OmniaUniverseContext';
import {
  MemoryAlbum,
  MemoryCollectionKind,
  MemoryItem,
  ScrapbookElement,
  ScrapbookPage,
  ScrapbookProject,
} from '../../../types/omniaUniverse';
import { sha256Hex } from '../../../utils/omniaCrypto';
import { detectDuplicateMemories, findOnThisDayMemories, findThisMonthLastYearMemories } from '../../../utils/omniaUniverse';
import { getMediaBlob } from '../../../utils/universeVault';

const ALBUM_KINDS: MemoryCollectionKind[] = [
  'Yearly',
  'Monthly',
  'Event',
  'Birthday',
  'Holiday',
  'School Life',
  'Friendship',
  'Travel',
  'Family',
  'Achievement',
  'Custom',
];

export const MemoryLibraryView: React.FC = () => {
  const { universe, setUniverse, saveBlobToVaultStorage } = useUniverse();
  const [selectedAlbumId, setSelectedAlbumId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'grid' | 'timeline' | 'map' | 'collage' | 'trash'>('grid');
  const [searchQuery, setSearchQuery] = useState('');
  const [showHiddenAlbums, setShowHiddenAlbums] = useState(false);
  const [newAlbumTitle, setNewAlbumTitle] = useState('');
  const [newAlbumKind, setNewAlbumKind] = useState<MemoryCollectionKind>('Event');
  const [lightboxItem, setLightboxItem] = useState<MemoryItem | null>(null);
  const [slideshowPlaying, setSlideshowPlaying] = useState(false);
  const [blobUrls, setBlobUrls] = useState<Record<string, string>>({});
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const todayStr = new Date().toISOString().slice(0, 10);

  const activeItems = useMemo(() => universe.memoryItems.filter((i) => !i.deletedAt), [universe.memoryItems]);
  const trashedItems = useMemo(() => universe.memoryItems.filter((i) => Boolean(i.deletedAt)), [universe.memoryItems]);
  const onThisDay = useMemo(() => findOnThisDayMemories(activeItems, todayStr), [activeItems, todayStr]);
  const lastYearMonth = useMemo(() => findThisMonthLastYearMemories(activeItems, todayStr), [activeItems, todayStr]);
  const duplicateGroups = useMemo(() => detectDuplicateMemories(activeItems), [activeItems]);

  const visibleAlbums = useMemo(
    () => universe.memoryAlbums.filter((a) => (showHiddenAlbums ? true : !a.isHidden)),
    [universe.memoryAlbums, showHiddenAlbums]
  );

  const filteredItems = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const visibleAlbumIds = new Set(visibleAlbums.map((a) => a.id));
    return activeItems
      .filter((i) => visibleAlbumIds.has(i.albumId))
      .filter((i) => selectedAlbumId === 'all' || i.albumId === selectedAlbumId)
      .filter(
        (i) =>
          !q ||
          i.title.toLowerCase().includes(q) ||
          i.caption.toLowerCase().includes(q) ||
          i.location.toLowerCase().includes(q) ||
          i.people.some((p) => p.toLowerCase().includes(q)) ||
          i.tags.some((t) => t.toLowerCase().includes(q))
      )
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [activeItems, visibleAlbums, selectedAlbumId, searchQuery]);

  // Hydrate uploaded IndexedDB media blobs
  useEffect(() => {
    let cancelled = false;
    (async () => {
      for (const item of activeItems) {
        if (item.blobId && !blobUrls[item.id]) {
          const blob = await getMediaBlob(item.blobId);
          if (blob && !cancelled) {
            setBlobUrls((prev) => ({ ...prev, [item.id]: URL.createObjectURL(blob) }));
          }
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [activeItems, blobUrls]);

  // Slideshow timer inside Lightbox
  useEffect(() => {
    if (!slideshowPlaying || !lightboxItem || filteredItems.length <= 1) return;
    const id = window.setInterval(() => {
      setLightboxItem((curr) => {
        if (!curr) return curr;
        const idx = filteredItems.findIndex((i) => i.id === curr.id);
        return filteredItems[(idx + 1) % filteredItems.length];
      });
    }, 3000);
    return () => window.clearInterval(id);
  }, [slideshowPlaying, lightboxItem, filteredItems]);

  const getMediaSrc = (item: MemoryItem) => blobUrls[item.id] || item.previewDataUrl || '';

  const handleUploadMemories = async (files: FileList | null) => {
    if (!files) return;
    const targetAlbumId = selectedAlbumId === 'all' ? universe.memoryAlbums[0]?.id || 'alb-2026' : selectedAlbumId;
    const uploaded: MemoryItem[] = [];
    for (const f of Array.from(files)) {
      const id = `mem-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveBlobToVaultStorage(id, f);
      const buf = await f.arrayBuffer();
      const sig = await sha256Hex(buf);
      uploaded.push({
        id,
        albumId: targetAlbumId,
        title: f.name.replace(/\.[^.]+$/, ''),
        caption: '',
        description: '',
        mediaType: f.type.startsWith('video/') ? 'video' : 'image',
        mimeType: f.type || 'image/jpeg',
        sizeBytes: f.size,
        signatureHash: sig,
        date: todayStr,
        people: [],
        tags: [],
        location: '',
        favorite: false,
        annotationText: '',
        blobId: id,
        deletedAt: null,
      });
    }
    setUniverse((p) => ({ ...p, memoryItems: [...uploaded, ...p.memoryItems] }));
    setStatusMsg(`Added ${uploaded.length} memory item(s) to album.`);
  };

  const exportAlbumBundle = () => {
    const data = JSON.stringify(
      {
        albums: universe.memoryAlbums,
        items: filteredItems,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    );
    const blob = new Blob([data], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'omnia-memory-album-export.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
            <ImageIcon className="w-5 h-5 text-[var(--cadence-accent)]" />
            <span>Digital Memory Library</span>
          </h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Personal photo/video albums, On-This-Day highlights, duplicate detector, voluntary Memory Map, collages &amp; deleted recovery.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <button
            type="button"
            onClick={() => setShowHiddenAlbums((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1.5"
          >
            {showHiddenAlbums ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
            <span>{showHiddenAlbums ? 'Showing Hidden' : 'Hidden Albums'}</span>
          </button>
          <button
            type="button"
            onClick={exportAlbumBundle}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1.5"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export Album</span>
          </button>
          <label className="px-3.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium flex items-center gap-1.5 cursor-pointer">
            <Upload className="w-3.5 h-3.5" />
            <span>Upload Photo / Video</span>
            <input type="file" multiple accept="image/*,video/*" onChange={(e) => void handleUploadMemories(e.target.files)} className="sr-only" />
          </label>
        </div>
      </div>

      {statusMsg && (
        <div className="px-4 py-2 rounded-xl bg-[var(--cadence-accent-soft)] text-xs font-medium">{statusMsg}</div>
      )}

      {/* On-This-Day & Duplicate Banner */}
      {(onThisDay.length > 0 || duplicateGroups.length > 0 || lastYearMonth.length > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <div className="glass-panel p-4 space-y-1">
            <div className="font-semibold text-[var(--cadence-accent)] flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5" />
              <span>On This Day ({onThisDay.length})</span>
            </div>
            <p className="text-[var(--cadence-text-muted)]">
              {onThisDay[0] ? `${onThisDay[0].date}: ${onThisDay[0].title}` : 'No memories on this exact day in prior years.'}
            </p>
          </div>
          <div className="glass-panel p-4 space-y-1">
            <div className="font-semibold flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-500" />
              <span>This Month Last Year ({lastYearMonth.length})</span>
            </div>
            <p className="text-[var(--cadence-text-muted)]">
              {lastYearMonth[0] ? `${lastYearMonth[0].title} (${lastYearMonth[0].date})` : 'Yearly recap accumulates as you add dates.'}
            </p>
          </div>
          <div className="glass-panel p-4 space-y-1">
            <div className="font-semibold">Duplicate Media Check</div>
            <p className="text-[var(--cadence-text-muted)]">
              {duplicateGroups.length === 0
                ? '0 duplicate photo/video files detected.'
                : `${duplicateGroups.length} duplicate group(s) detected by SHA-256 signature.`}
            </p>
          </div>
        </div>
      )}

      {/* Albums + View Switcher */}
      <div className="glass-panel p-4 space-y-3 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedAlbumId('all')}
              className={`px-3 py-1.5 rounded-lg border ${
                selectedAlbumId === 'all' ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'border-[var(--cadence-border)]'
              }`}
            >
              All Albums ({activeItems.length})
            </button>
            {visibleAlbums.map((alb) => (
              <button
                key={alb.id}
                type="button"
                onClick={() => setSelectedAlbumId(alb.id)}
                className={`px-3 py-1.5 rounded-lg border ${
                  selectedAlbumId === alb.id ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'border-[var(--cadence-border)]'
                }`}
              >
                {alb.title} · {alb.kind}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-1">
            {(['grid', 'timeline', 'map', 'collage', 'trash'] as const).map((vm) => (
              <button
                key={vm}
                type="button"
                onClick={() => setViewMode(vm)}
                className={`px-2.5 py-1 rounded-lg capitalize border ${
                  viewMode === vm ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'border-[var(--cadence-border)]'
                }`}
              >
                {vm === 'trash' ? `Trash (${trashedItems.length})` : vm}
              </button>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[var(--cadence-border)]">
          <div className="relative flex-1 min-w-[200px]">
            <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-[var(--cadence-text-muted)]" />
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search people, tags, locations, captions..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            />
          </div>
          <input
            value={newAlbumTitle}
            onChange={(e) => setNewAlbumTitle(e.target.value)}
            placeholder="New album name..."
            className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          />
          <select
            value={newAlbumKind}
            onChange={(e) => setNewAlbumKind(e.target.value as MemoryCollectionKind)}
            className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            {ALBUM_KINDS.map((k) => (
              <option key={k} value={k}>
                {k}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              if (!newAlbumTitle.trim()) return;
              const alb: MemoryAlbum = {
                id: `alb-${Date.now()}`,
                title: newAlbumTitle.trim(),
                kind: newAlbumKind,
                year: todayStr.slice(0, 4),
                description: '',
                layout: 'grid',
                isPrivate: false,
                isHidden: false,
                lockedWithVault: false,
                sharingMode: 'private',
              };
              setUniverse((p) => ({ ...p, memoryAlbums: [...p.memoryAlbums, alb] }));
              setSelectedAlbumId(alb.id);
              setNewAlbumTitle('');
            }}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)] flex items-center gap-1"
          >
            <FolderPlus className="w-3.5 h-3.5" />
            <span>Create Album</span>
          </button>
        </div>
      </div>

      {/* Main Content Modes */}
      {viewMode === 'grid' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 text-xs">
          {filteredItems.map((item) => {
            const src = getMediaSrc(item);
            return (
              <div key={item.id} className="glass-panel overflow-hidden flex flex-col">
                <div className="relative h-48 bg-[var(--cadence-surface-muted)] group">
                  {item.mediaType === 'video' && src ? (
                    <video src={src} controls className="w-full h-full object-cover" />
                  ) : src ? (
                    <img src={src} alt={item.title} className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105" />
                  ) : null}
                  <button
                    type="button"
                    onClick={() => setLightboxItem(item)}
                    aria-label={`Inspect ${item.title}`}
                    className="absolute top-2 right-2 p-1.5 rounded-lg bg-black/55 text-white hover:bg-black/75"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                  </button>
                </div>

                <div className="p-3.5 space-y-2 flex-1 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <input
                        value={item.title}
                        onChange={(e) =>
                          setUniverse((p) => ({
                            ...p,
                            memoryItems: p.memoryItems.map((m) => (m.id === item.id ? { ...m, title: e.target.value } : m)),
                          }))
                        }
                        className="font-semibold text-sm bg-transparent focus:outline-none w-full"
                      />
                      <button
                        type="button"
                        onClick={() =>
                          setUniverse((p) => ({
                            ...p,
                            memoryItems: p.memoryItems.map((m) => (m.id === item.id ? { ...m, favorite: !m.favorite } : m)),
                          }))
                        }
                      >
                        <Heart className={`w-4 h-4 ${item.favorite ? 'text-rose-500 fill-rose-500' : 'opacity-50'}`} />
                      </button>
                    </div>
                    <input
                      value={item.caption}
                      onChange={(e) =>
                        setUniverse((p) => ({
                          ...p,
                          memoryItems: p.memoryItems.map((m) => (m.id === item.id ? { ...m, caption: e.target.value } : m)),
                        }))
                      }
                      placeholder="Add caption..."
                      className="w-full text-[11px] text-[var(--cadence-text-muted)] bg-transparent focus:outline-none mt-0.5"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[var(--cadence-border)] text-[11px] text-[var(--cadence-text-muted)]">
                    <span className="font-mono-tabular">{item.date}</span>
                    <span className="flex items-center gap-1 truncate max-w-32">
                      <MapPin className="w-3 h-3" />
                      {item.location || 'No location'}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        setUniverse((p) => ({
                          ...p,
                          memoryItems: p.memoryItems.map((m) =>
                            m.id === item.id ? { ...m, deletedAt: new Date().toISOString() } : m
                          ),
                        }))
                      }
                      aria-label={`Move ${item.title} to trash`}
                      className="text-rose-500 hover:underline"
                    >
                      Trash
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {viewMode === 'timeline' && (
        <div className="glass-panel p-5 space-y-4 text-xs">
          <h3 className="text-sm font-semibold">Chronological Memory Timeline</h3>
          <div className="space-y-3 border-l-2 border-[var(--cadence-accent)]/40 pl-4">
            {filteredItems.map((item) => (
              <div key={item.id} className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-mono-tabular text-[11px] text-[var(--cadence-accent)]">{item.date} · {item.location || 'Personal'}</div>
                  <div className="font-semibold text-sm">{item.title}</div>
                  <div className="text-[var(--cadence-text-muted)]">{item.caption || item.description}</div>
                </div>
                <button
                  type="button"
                  onClick={() => setLightboxItem(item)}
                  className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)]"
                >
                  View
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'map' && (
        <div className="glass-panel p-5 space-y-3 text-xs">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold">Voluntary Memory Map</h3>
            <span className="text-[var(--cadence-text-muted)]">Markers plotted strictly from user-entered coordinates.</span>
          </div>
          <svg viewBox="0 0 800 360" className="w-full h-72 rounded-xl bg-slate-900/80 border border-[var(--cadence-border)]">
            <rect x="0" y="0" width="800" height="360" fill="none" />
            {Array.from({ length: 7 }, (_, i) => (
              <line key={i} x1={0} y1={i * 60} x2={800} y2={i * 60} stroke="rgba(148,163,184,0.14)" />
            ))}
            {Array.from({ length: 9 }, (_, i) => (
              <line key={i} x1={i * 100} y1={0} x2={i * 100} y2={360} stroke="rgba(148,163,184,0.14)" />
            ))}
            {filteredItems
              .filter((m) => typeof m.lat === 'number' && typeof m.lon === 'number')
              .map((m) => {
                const cx = ((m.lon! + 180) / 360) * 800;
                const cy = ((90 - m.lat!) / 180) * 360;
                return (
                  <g key={m.id} onClick={() => setLightboxItem(m)} className="cursor-pointer">
                    <circle cx={cx} cy={cy} r={7} fill="#38bdf8" stroke="#ffffff" strokeWidth={2} />
                    <text x={cx + 10} y={cy + 4} fill="#f8fafc" fontSize="11">
                      {m.location || m.title}
                    </text>
                  </g>
                );
              })}
          </svg>
        </div>
      )}

      {viewMode === 'collage' && (
        <div className="glass-panel p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold">Automatic Album Collage Preview</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 p-3 rounded-2xl bg-[var(--cadence-surface-muted)]">
            {filteredItems.slice(0, 8).map((item, idx) => (
              <div key={item.id} className={`rounded-xl overflow-hidden border-4 border-white shadow ${idx === 0 ? 'md:col-span-2 md:row-span-2 h-64' : 'h-32'}`}>
                {getMediaSrc(item) && <img src={getMediaSrc(item)} alt={item.title} className="w-full h-full object-cover" />}
              </div>
            ))}
          </div>
        </div>
      )}

      {viewMode === 'trash' && (
        <div className="glass-panel p-5 space-y-3 text-xs">
          <h3 className="text-sm font-semibold">Recently Deleted Memories</h3>
          {trashedItems.map((item) => (
            <div key={item.id} className="p-3 rounded-xl bg-[var(--cadence-surface-muted)] flex items-center justify-between gap-2">
              <span>{item.title} ({item.date})</span>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() =>
                    setUniverse((p) => ({
                      ...p,
                      memoryItems: p.memoryItems.map((m) => (m.id === item.id ? { ...m, deletedAt: null } : m)),
                    }))
                  }
                  className="px-2.5 py-1 rounded bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] flex items-center gap-1"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>Restore</span>
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setUniverse((p) => ({ ...p, memoryItems: p.memoryItems.filter((m) => m.id !== item.id) }))
                  }
                  className="px-2.5 py-1 rounded border border-rose-500/40 text-rose-500"
                >
                  Delete Forever
                </button>
              </div>
            </div>
          ))}
          {trashedItems.length === 0 && <p className="text-[var(--cadence-text-muted)]">Trash bin is empty.</p>}
        </div>
      )}

      {/* Lightbox & Slideshow */}
      {lightboxItem && (
        <div className="fixed inset-0 z-50 bg-black/85 flex flex-col items-center justify-center p-4 text-white text-xs">
          <div className="w-full max-w-4xl flex items-center justify-between mb-3">
            <div>
              <div className="font-bold text-base">{lightboxItem.title}</div>
              <div className="text-slate-300">
                {lightboxItem.date} · {lightboxItem.location || 'Personal Archive'} {lightboxItem.annotationText ? `· "${lightboxItem.annotationText}"` : ''}
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setSlideshowPlaying((v) => !v)}
                className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25 flex items-center gap-1"
              >
                <Play className="w-3.5 h-3.5" />
                <span>{slideshowPlaying ? 'Pause Slideshow' : 'Play Slideshow'}</span>
              </button>
              {getMediaSrc(lightboxItem) && (
                <a
                  href={getMediaSrc(lightboxItem)}
                  download={`${lightboxItem.title}.png`}
                  className="px-3 py-1.5 rounded-lg bg-white/15 hover:bg-white/25"
                >
                  Download Original
                </a>
              )}
              <button
                type="button"
                onClick={() => {
                  setSlideshowPlaying(false);
                  setLightboxItem(null);
                }}
                className="p-1.5 rounded-lg bg-white/15 hover:bg-white/25"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
          {getMediaSrc(lightboxItem) && (
            <img src={getMediaSrc(lightboxItem)} alt={lightboxItem.title} className="max-h-[75vh] max-w-full rounded-xl object-contain" />
          )}
        </div>
      )}
    </div>
  );
};

const STICKER_PRESETS = ['✨ Memory', '🌿 Cozy Day', '✈️ Adventure', '🎂 Celebration', '📚 Study Win', '🏔️ Horizon'];

export const ScrapbookStudioView: React.FC = () => {
  const { universe, setUniverse } = useUniverse();
  const [activeBookId, setActiveBookId] = useState(universe.scrapbooks[0]?.id || 'sb-main');
  const [pageIdx, setPageIdx] = useState(0);
  const [selectedElId, setSelectedElId] = useState<string | null>(null);
  const [presentMode, setPresentMode] = useState(false);

  const book: ScrapbookProject =
    universe.scrapbooks.find((s) => s.id === activeBookId) || universe.scrapbooks[0];
  const page: ScrapbookPage = book.pages[Math.min(pageIdx, Math.max(0, book.pages.length - 1))] || book.pages[0];
  const selectedEl = page?.elements.find((el) => el.id === selectedElId) || null;

  const updateCurrentPage = (updater: (pg: ScrapbookPage) => ScrapbookPage) => {
    setUniverse((prev) => ({
      ...prev,
      scrapbooks: prev.scrapbooks.map((sb) =>
        sb.id !== book.id
          ? sb
          : {
              ...sb,
              updatedAt: new Date().toISOString(),
              pages: sb.pages.map((pg, idx) => (idx === pageIdx ? updater(pg) : pg)),
            }
      ),
    }));
  };

  const addElement = (el: Omit<ScrapbookElement, 'id' | 'zIndex'>) => {
    const maxZ = page.elements.reduce((m, e) => Math.max(m, e.zIndex), 0);
    const created: ScrapbookElement = {
      ...el,
      id: `sbe-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
      zIndex: maxZ + 1,
    };
    updateCurrentPage((pg) => ({ ...pg, elements: [...pg.elements, created] }));
    setSelectedElId(created.id);
  };

  const handlePhotoAdd = async (files: FileList | null) => {
    const file = files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        addElement({
          kind: 'photo',
          x: 90,
          y: 70,
          width: 210,
          height: 165,
          rotation: -2,
          content: reader.result,
          frameStyle: 'polaroid',
          color: '#ffffff',
          cropMode: 'cover',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const paperBg =
    page?.backgroundTexture === 'midnight-ink'
      ? 'bg-slate-900 text-slate-100'
      : page?.backgroundTexture === 'kraft'
        ? 'bg-amber-200/80 text-stone-900'
        : page?.backgroundTexture === 'linen'
          ? 'bg-stone-100 text-stone-900'
          : page?.backgroundTexture === 'grid-card'
            ? 'bg-white text-slate-900 diary-pattern-grid'
            : 'bg-amber-50 text-stone-900';

  return (
    <div className="space-y-5">
      <div className="glass-panel p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-xl font-bold tracking-tight flex items-center gap-2">
            <Layers className="w-5 h-5 text-[var(--cadence-accent)]" />
            <span>Digital Scrapbook Studio</span>
          </h2>
          <p className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
            Multi-page keepsake collages, Polaroid frames, washi tape, stickers, rotation, Z-order layers, and presentation mode.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 text-xs">
          <button
            type="button"
            onClick={() => setPresentMode((v) => !v)}
            className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1.5"
          >
            <Maximize2 className="w-3.5 h-3.5" />
            <span>{presentMode ? 'Exit Book Presentation' : 'Presentation Mode'}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="px-3.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] font-medium"
          >
            Export Printable Page / PDF
          </button>
        </div>
      </div>

      {/* Scrapbook Toolbar */}
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap items-center gap-1.5">
          <select
            value={book.id}
            onChange={(e) => {
              setActiveBookId(e.target.value);
              setPageIdx(0);
            }}
            className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] font-medium"
          >
            {universe.scrapbooks.map((sb) => (
              <option key={sb.id} value={sb.id}>
                {sb.title}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => {
              const newPg: ScrapbookPage = {
                id: `sbp-${Date.now()}`,
                title: `Page ${book.pages.length + 1}`,
                backgroundTexture: 'cream-paper',
                elements: [],
              };
              setUniverse((p) => ({
                ...p,
                scrapbooks: p.scrapbooks.map((s) => (s.id === book.id ? { ...s, pages: [...s.pages, newPg] } : s)),
              }));
              setPageIdx(book.pages.length);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)]"
          >
            + Page
          </button>
          <button
            type="button"
            onClick={() => {
              const copy: ScrapbookPage = {
                ...page,
                id: `sbp-${Date.now()}`,
                title: `${page.title} (Copy)`,
                elements: page.elements.map((el) => ({ ...el, id: `${el.id}-c-${Date.now()}` })),
              };
              setUniverse((p) => ({
                ...p,
                scrapbooks: p.scrapbooks.map((s) => (s.id === book.id ? { ...s, pages: [...s.pages, copy] } : s)),
              }));
              setPageIdx(book.pages.length);
            }}
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1"
          >
            <Copy className="w-3.5 h-3.5" />
            <span>Duplicate</span>
          </button>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <label className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] cursor-pointer flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" />
            <span>Photo</span>
            <input type="file" accept="image/*" onChange={(e) => void handlePhotoAdd(e.target.files)} className="sr-only" />
          </label>
          <button
            type="button"
            onClick={() =>
              addElement({
                kind: 'text',
                x: 240,
                y: 120,
                width: 200,
                height: 90,
                rotation: 0,
                content: 'Write a keepsake note...',
                frameStyle: 'rounded',
                color: '#fef08a',
                cropMode: 'cover',
              })
            }
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)]"
          >
            + Note Card
          </button>
          <button
            type="button"
            onClick={() =>
              addElement({
                kind: 'washi',
                x: 160,
                y: 45,
                width: 170,
                height: 26,
                rotation: -5,
                content: 'KEEP FOREVER',
                frameStyle: 'none',
                color: '#bae6fd',
                cropMode: 'cover',
              })
            }
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)]"
          >
            + Washi Tape
          </button>
          <button
            type="button"
            onClick={() =>
              addElement({
                kind: 'sticker',
                x: 320,
                y: 190,
                width: 130,
                height: 40,
                rotation: 6,
                content: STICKER_PRESETS[Math.floor(Math.random() * STICKER_PRESETS.length)],
                frameStyle: 'none',
                color: '#fde68a',
                cropMode: 'cover',
              })
            }
            className="px-2.5 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center gap-1"
          >
            <Sticker className="w-3.5 h-3.5" />
            <span>Sticker</span>
          </button>
          <select
            value={page?.backgroundTexture || 'cream-paper'}
            onChange={(e) =>
              updateCurrentPage((pg) => ({
                ...pg,
                backgroundTexture: e.target.value as ScrapbookPage['backgroundTexture'],
              }))
            }
            className="px-2 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
          >
            <option value="cream-paper">Cream Paper</option>
            <option value="linen">Warm Linen</option>
            <option value="kraft">Kraft Paper</option>
            <option value="grid-card">Grid Sheet</option>
            <option value="midnight-ink">Midnight Ink</option>
          </select>
        </div>
      </div>

      {/* Page Tabs */}
      <div className="flex flex-wrap gap-1.5 text-xs">
        {book.pages.map((pg, idx) => (
          <button
            key={pg.id}
            type="button"
            onClick={() => setPageIdx(idx)}
            className={`px-3 py-1.5 rounded-lg border ${
              idx === pageIdx ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] border-transparent' : 'glass-panel border-[var(--cadence-border)]'
            }`}
          >
            {idx + 1}. {pg.title}
          </button>
        ))}
      </div>

      {/* Interactive Canvas Stage + Inspector */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div
          className={`${presentMode ? 'lg:col-span-12' : 'lg:col-span-9'} rounded-2xl border border-[var(--cadence-border)] shadow-xl relative overflow-hidden min-h-[460px] ${paperBg}`}
        >
          {[...page.elements]
            .sort((a, b) => a.zIndex - b.zIndex)
            .map((el) => {
              const selected = el.id === selectedElId;
              const frameCls =
                el.frameStyle === 'polaroid'
                  ? 'p-2 pb-5 bg-white shadow-lg border border-stone-200'
                  : el.frameStyle === 'film'
                    ? 'p-1.5 bg-stone-900 border-2 border-stone-700'
                    : el.frameStyle === 'rounded'
                      ? 'rounded-xl shadow'
                      : '';
              return (
                <div
                  key={el.id}
                  onClick={() => setSelectedElId(el.id)}
                  style={{
                    position: 'absolute',
                    left: el.x,
                    top: el.y,
                    width: el.width,
                    height: el.height,
                    transform: `rotate(${el.rotation}deg)`,
                    zIndex: el.zIndex,
                  }}
                  className={`cursor-pointer select-none ${frameCls} ${selected ? 'ring-2 ring-sky-500' : ''}`}
                >
                  {el.kind === 'photo' && (
                    <img
                      src={el.content}
                      alt="Scrapbook element"
                      className={`w-full h-full ${el.cropMode === 'contain' ? 'object-contain' : 'object-cover'} rounded`}
                    />
                  )}
                  {el.kind === 'text' && (
                    <div
                      className="w-full h-full p-3 text-xs font-medium text-stone-900 rounded-xl shadow"
                      style={{ background: el.color }}
                    >
                      {el.content}
                    </div>
                  )}
                  {el.kind === 'washi' && (
                    <div
                      className="w-full h-full flex items-center justify-center text-[10px] font-bold tracking-widest text-stone-800 opacity-90 shadow-xs"
                      style={{ background: el.color }}
                    >
                      {el.content}
                    </div>
                  )}
                  {el.kind === 'sticker' && (
                    <div
                      className="w-full h-full px-3 rounded-full flex items-center justify-center text-xs font-bold text-stone-900 shadow"
                      style={{ background: el.color }}
                    >
                      {el.content}
                    </div>
                  )}
                  {el.kind === 'stamp' && (
                    <div
                      className="w-full h-full border-2 border-dashed flex items-center justify-center text-[11px] font-bold tracking-wider uppercase"
                      style={{ borderColor: el.color, color: el.color }}
                    >
                      {el.content}
                    </div>
                  )}
                </div>
              );
            })}
        </div>

        {!presentMode && (
          <div className="lg:col-span-3 glass-panel p-4 space-y-3 text-xs">
            <h3 className="text-sm font-semibold">Element Inspector</h3>
            {selectedEl ? (
              <div className="space-y-2.5">
                {selectedEl.kind !== 'photo' && (
                  <textarea
                    rows={3}
                    value={selectedEl.content}
                    onChange={(e) =>
                      updateCurrentPage((pg) => ({
                        ...pg,
                        elements: pg.elements.map((el) =>
                          el.id === selectedEl.id ? { ...el, content: e.target.value } : el
                        ),
                      }))
                    }
                    className="w-full p-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
                  />
                )}
                <div className="grid grid-cols-2 gap-2">
                  <label>
                    <span>X ({selectedEl.x})</span>
                    <input
                      type="range"
                      min={0}
                      max={620}
                      value={selectedEl.x}
                      onChange={(e) =>
                        updateCurrentPage((pg) => ({
                          ...pg,
                          elements: pg.elements.map((el) =>
                            el.id === selectedEl.id ? { ...el, x: Number(e.target.value) } : el
                          ),
                        }))
                      }
                      className="w-full"
                    />
                  </label>
                  <label>
                    <span>Y ({selectedEl.y})</span>
                    <input
                      type="range"
                      min={0}
                      max={380}
                      value={selectedEl.y}
                      onChange={(e) =>
                        updateCurrentPage((pg) => ({
                          ...pg,
                          elements: pg.elements.map((el) =>
                            el.id === selectedEl.id ? { ...el, y: Number(e.target.value) } : el
                          ),
                        }))
                      }
                      className="w-full"
                    />
                  </label>
                  <label>
                    <span>Width ({selectedEl.width})</span>
                    <input
                      type="range"
                      min={40}
                      max={380}
                      value={selectedEl.width}
                      onChange={(e) =>
                        updateCurrentPage((pg) => ({
                          ...pg,
                          elements: pg.elements.map((el) =>
                            el.id === selectedEl.id ? { ...el, width: Number(e.target.value) } : el
                          ),
                        }))
                      }
                      className="w-full"
                    />
                  </label>
                  <label>
                    <span>Rotate ({selectedEl.rotation}°)</span>
                    <input
                      type="range"
                      min={-30}
                      max={30}
                      value={selectedEl.rotation}
                      onChange={(e) =>
                        updateCurrentPage((pg) => ({
                          ...pg,
                          elements: pg.elements.map((el) =>
                            el.id === selectedEl.id ? { ...el, rotation: Number(e.target.value) } : el
                          ),
                        }))
                      }
                      className="w-full"
                    />
                  </label>
                </div>

                <div className="flex gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrentPage((pg) => ({
                        ...pg,
                        elements: pg.elements.map((el) =>
                          el.id === selectedEl.id ? { ...el, zIndex: el.zIndex + 1 } : el
                        ),
                      }))
                    }
                    className="flex-1 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center justify-center gap-1"
                  >
                    <ArrowUp className="w-3 h-3" /> Forward
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      updateCurrentPage((pg) => ({
                        ...pg,
                        elements: pg.elements.map((el) =>
                          el.id === selectedEl.id ? { ...el, zIndex: Math.max(1, el.zIndex - 1) } : el
                        ),
                      }))
                    }
                    className="flex-1 py-1.5 rounded-lg border border-[var(--cadence-border)] flex items-center justify-center gap-1"
                  >
                    <ArrowDown className="w-3 h-3" /> Back
                  </button>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    updateCurrentPage((pg) => ({
                      ...pg,
                      elements: pg.elements.filter((el) => el.id !== selectedEl.id),
                    }));
                    setSelectedElId(null);
                  }}
                  className="w-full py-1.5 rounded-lg text-rose-500 border border-rose-500/30 flex items-center justify-center gap-1"
                >
                  <Trash2 className="w-3.5 h-3.5" /> Remove Element
                </button>
              </div>
            ) : (
              <p className="text-[var(--cadence-text-muted)]">Click any element on the scrapbook page to reposition, resize, rotate, reorder layers, or edit text.</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
