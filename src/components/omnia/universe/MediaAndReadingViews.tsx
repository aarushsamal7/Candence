import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  Bookmark,
  Clock,
  Download,
  ExternalLink,
  Film,
  Heart,
  Highlighter,
  ListMusic,
  Play,
  Plus,
  Quote,
  Search,
  Star,
  Trash2,
  Upload,
} from 'lucide-react';
import { useUniverse } from '../../../context/OmniaUniverseContext';
import { MediaLibraryItem, ReadingBook } from '../../../types/omniaUniverse';
import { computeReadingStats } from '../../../utils/omniaUniverse';
import { getMediaBlob } from '../../../utils/universeVault';

function formatTimestamp(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  const m = Math.floor(s / 60);
  const rem = s % 60;
  return `${String(m).padStart(2, '0')}:${String(rem).padStart(2, '0')}`;
}

export const MediaLibraryView: React.FC = () => {
  const { universe, setUniverse, saveBlobToVaultStorage } = useUniverse();
  const [selectedId, setSelectedId] = useState(universe.mediaItems[0]?.id || '');
  const [kindFilter, setKindFilter] = useState<'ALL' | MediaLibraryItem['kind']>('ALL');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [onlyWatchLater, setOnlyWatchLater] = useState(false);
  const [mediaBlobUrl, setMediaBlobUrl] = useState<string | null>(null);
  const [tsText, setTsText] = useState('');
  const [newPlaylistName, setNewPlaylistName] = useState('');
  const [newTitle, setNewTitle] = useState('');
  const [newKind, setNewKind] = useState<MediaLibraryItem['kind']>('Educational Video');
  const [newCategory, setNewCategory] = useState('Science');
  const [newCreator, setNewCreator] = useState('');

  const mediaRef = useRef<HTMLVideoElement | HTMLAudioElement | null>(null);
  const [currentSec, setCurrentSec] = useState(0);

  const visibleItems = useMemo(() => {
    return universe.mediaItems
      .filter((m) => (kindFilter === 'ALL' ? true : m.kind === kindFilter))
      .filter((m) => (onlyFavorites ? m.favorite : true))
      .filter((m) => (onlyWatchLater ? m.watchLater : true));
  }, [universe.mediaItems, kindFilter, onlyFavorites, onlyWatchLater]);

  const active = universe.mediaItems.find((m) => m.id === selectedId) || visibleItems[0] || null;

  useEffect(() => {
    let url: string | null = null;
    setMediaBlobUrl(null);
    if (!active?.blobId) return;
    (async () => {
      const blob = await getMediaBlob(active.blobId!);
      if (blob) {
        url = URL.createObjectURL(blob);
        setMediaBlobUrl(url);
      }
    })();
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [active?.id, active?.blobId]);

  const recommendations = useMemo(() => {
    if (!active) return [];
    return universe.mediaItems.filter(
      (m) => m.id !== active.id && (m.category === active.category || m.kind === active.kind)
    );
  }, [universe.mediaItems, active]);

  const handleUploadMedia = async (files: FileList | null) => {
    if (!files || !files[0]) return;
    const f = files[0];
    const blobId = `media-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    await saveBlobToVaultStorage(blobId, f);
    const isAudio = f.type.startsWith('audio/');
    const item: MediaLibraryItem = {
      id: `med-${Date.now()}`,
      title: f.name.replace(/\.[^.]+$/, ''),
      kind: isAudio ? 'Audio / Podcast' : 'Personal Video',
      category: isAudio ? 'Audio' : 'Personal Clips',
      creatorOrDirector: 'Local Upload',
      description: `Uploaded locally (${Math.max(1, Math.round(f.size / 1024))} KB)`,
      artworkColor: isAudio ? '#6d28d9' : '#0284c7',
      blobId,
      durationSeconds: 300,
      progressSeconds: 0,
      rating: 5,
      favorite: false,
      watchLater: false,
      watchedCount: 0,
      timestampNotes: [],
    };
    setUniverse((prev) => ({ ...prev, mediaItems: [item, ...prev.mediaItems] }));
    setSelectedId(item.id);
  };

  const addCatalogEntry = () => {
    if (!newTitle.trim()) return;
    const item: MediaLibraryItem = {
      id: `med-${Date.now()}`,
      title: newTitle.trim(),
      kind: newKind,
      category: newCategory.trim() || 'General',
      creatorOrDirector: newCreator.trim() || 'Personal Library',
      description: '',
      artworkColor: '#0f766e',
      durationSeconds: 1800,
      progressSeconds: 0,
      rating: 4,
      favorite: false,
      watchLater: true,
      watchedCount: 0,
      timestampNotes: [],
    };
    setUniverse((prev) => ({ ...prev, mediaItems: [item, ...prev.mediaItems] }));
    setSelectedId(item.id);
    setNewTitle('');
    setNewCreator('');
  };

  const seekTo = (sec: number) => {
    if (mediaRef.current) {
      mediaRef.current.currentTime = sec;
    }
    setCurrentSec(sec);
    if (active) {
      setUniverse((prev) => ({
        ...prev,
        mediaItems: prev.mediaItems.map((m) => (m.id === active.id ? { ...m, progressSeconds: Math.round(sec) } : m)),
      }));
    }
  };

  const addTimestampNote = () => {
    if (!active || !tsText.trim()) return;
    const sec = mediaRef.current ? Math.round(mediaRef.current.currentTime) : Math.round(currentSec);
    setUniverse((prev) => ({
      ...prev,
      mediaItems: prev.mediaItems.map((m) =>
        m.id === active.id
          ? { ...m, timestampNotes: [...m.timestampNotes, { id: `tn-${Date.now()}`, seconds: sec, text: tsText.trim() }] }
          : m
      ),
    }));
    setTsText('');
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personal Media Library</h1>
          <p className="text-sm opacity-75">
            Personal videos, saved lectures, podcasts, audiobooks, watchlists, custom playlists, and timestamp-linked notes.
          </p>
        </div>

        <label className="flex cursor-pointer items-center gap-2 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700">
          <Upload className="h-3.5 w-3.5" /> Upload Local Video / Audio
          <input type="file" accept="video/*,audio/*" className="hidden" onChange={(e) => handleUploadMedia(e.target.files)} />
        </label>
      </div>

      {/* Filters & Quick Catalog Add */}
      <div className="flex flex-wrap items-center gap-2">
        <select
          value={kindFilter}
          onChange={(e) => setKindFilter(e.target.value as 'ALL' | MediaLibraryItem['kind'])}
          className="rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
        >
          <option value="ALL">All Media ({universe.mediaItems.length})</option>
          <option value="Personal Video">Personal Videos</option>
          <option value="Educational Video">Educational Videos</option>
          <option value="Audio / Podcast">Audio & Podcasts</option>
          <option value="Audiobook">Audiobooks</option>
          <option value="Film / Series Watchlist">Film & Series Watchlist</option>
        </select>
        <button
          onClick={() => setOnlyFavorites((v) => !v)}
          className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold ${
            onlyFavorites ? 'bg-rose-600 text-white' : 'border border-slate-500/20 bg-[var(--omnia-card)]'
          }`}
        >
          <Heart className="h-3.5 w-3.5" /> Favorites
        </button>
        <button
          onClick={() => setOnlyWatchLater((v) => !v)}
          className={`flex items-center gap-1 rounded-xl px-3 py-2 text-xs font-semibold ${
            onlyWatchLater ? 'bg-amber-600 text-white' : 'border border-slate-500/20 bg-[var(--omnia-card)]'
          }`}
        >
          <Clock className="h-3.5 w-3.5" /> Watch Later
        </button>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left column: library & playlists */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider opacity-70">Add Watchlist / Media Entry</div>
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Title"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={newKind}
                onChange={(e) => setNewKind(e.target.value as MediaLibraryItem['kind'])}
                className="rounded-xl border border-slate-500/25 bg-[var(--omnia-card)] px-2 py-1.5 text-xs"
              >
                <option value="Educational Video">Educational Video</option>
                <option value="Personal Video">Personal Video</option>
                <option value="Audio / Podcast">Audio / Podcast</option>
                <option value="Audiobook">Audiobook</option>
                <option value="Film / Series Watchlist">Film / Series</option>
              </select>
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="Category"
                className="rounded-xl border border-slate-500/25 bg-transparent px-2.5 py-1.5 text-xs"
              />
            </div>
            <div className="flex gap-2">
              <input
                value={newCreator}
                onChange={(e) => setNewCreator(e.target.value)}
                placeholder="Creator / Speaker"
                className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-2.5 py-1.5 text-xs"
              />
              <button
                onClick={addCatalogEntry}
                className="rounded-xl bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
              >
                Add
              </button>
            </div>
          </div>

          <div className="space-y-2">
            {visibleItems.map((item) => (
              <button
                key={item.id}
                onClick={() => {
                  setSelectedId(item.id);
                  setCurrentSec(item.progressSeconds);
                }}
                className={`w-full rounded-2xl border p-3.5 text-left backdrop-blur-xl transition ${
                  active?.id === item.id ? 'border-blue-500 bg-blue-500/10' : 'border-slate-500/20 bg-[var(--omnia-card)]'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold">
                  <span className="text-blue-500">{item.kind}</span>
                  <span>{item.watchedCount} plays</span>
                </div>
                <div className="mt-0.5 text-sm font-bold">{item.title}</div>
                <div className="text-xs opacity-70">{item.creatorOrDirector} · {item.category}</div>
              </button>
            ))}
          </div>

          {/* Playlists */}
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <ListMusic className="h-3.5 w-3.5 text-indigo-500" /> Custom Playlists
            </div>
            {universe.mediaPlaylists.map((pl) => (
              <div key={pl.id} className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-2.5 text-xs">
                <div className="font-bold">{pl.name}</div>
                <div className="opacity-70">{pl.itemIds.length} items</div>
              </div>
            ))}
            <div className="flex gap-1.5">
              <input
                value={newPlaylistName}
                onChange={(e) => setNewPlaylistName(e.target.value)}
                placeholder="New playlist name"
                className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
              />
              <button
                onClick={() => {
                  if (!newPlaylistName.trim()) return;
                  setUniverse((prev) => ({
                    ...prev,
                    mediaPlaylists: [
                      ...prev.mediaPlaylists,
                      { id: `mpl-${Date.now()}`, name: newPlaylistName.trim(), description: '', itemIds: active ? [active.id] : [] },
                    ],
                  }));
                  setNewPlaylistName('');
                }}
                className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white"
              >
                Create
              </button>
            </div>
          </div>
        </div>

        {/* Player & Timestamp Notes */}
        {active && (
          <div className="lg:col-span-2 space-y-4 rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-5 backdrop-blur-xl">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-semibold text-blue-500">
                  {active.kind} · {active.category}
                </div>
                <h2 className="text-xl font-bold">{active.title}</h2>
                <p className="text-xs opacity-75">
                  {active.creatorOrDirector} · Progress {formatTimestamp(active.progressSeconds)} /{' '}
                  {formatTimestamp(active.durationSeconds)}
                </p>
              </div>

              <div className="flex flex-wrap gap-1.5">
                <button
                  onClick={() =>
                    setUniverse((prev) => ({
                      ...prev,
                      mediaItems: prev.mediaItems.map((m) => (m.id === active.id ? { ...m, favorite: !m.favorite } : m)),
                    }))
                  }
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    active.favorite ? 'bg-rose-500 text-white' : 'bg-slate-500/15'
                  }`}
                >
                  Favorite
                </button>
                <button
                  onClick={() =>
                    setUniverse((prev) => ({
                      ...prev,
                      mediaItems: prev.mediaItems.map((m) => (m.id === active.id ? { ...m, watchLater: !m.watchLater } : m)),
                    }))
                  }
                  className={`rounded-lg px-2.5 py-1 text-xs font-semibold ${
                    active.watchLater ? 'bg-amber-500 text-white' : 'bg-slate-500/15'
                  }`}
                >
                  Watch Later
                </button>
                <button
                  onClick={() =>
                    setUniverse((prev) => ({
                      ...prev,
                      mediaItems: prev.mediaItems.map((m) =>
                        m.id === active.id
                          ? { ...m, watchedCount: m.watchedCount + 1, lastPlayedAt: new Date().toISOString() }
                          : m
                      ),
                    }))
                  }
                  className="rounded-lg bg-emerald-600 px-2.5 py-1 text-xs font-semibold text-white"
                >
                  <Play className="mr-1 inline h-3 w-3" /> Log Play
                </button>
              </div>
            </div>

            {/* Real Player or Interactive Scrubber */}
            {mediaBlobUrl ? (
              active.kind === 'Audio / Podcast' || active.kind === 'Audiobook' ? (
                <audio
                  ref={mediaRef as React.RefObject<HTMLAudioElement>}
                  src={mediaBlobUrl}
                  controls
                  onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
                  className="w-full"
                />
              ) : (
                <video
                  ref={mediaRef as React.RefObject<HTMLVideoElement>}
                  src={mediaBlobUrl}
                  controls
                  onTimeUpdate={(e) => setCurrentSec(e.currentTarget.currentTime)}
                  className="max-h-72 w-full rounded-xl bg-black"
                />
              )
            ) : (
              <div className="rounded-2xl border border-slate-500/20 bg-slate-900/75 p-5 text-white">
                <div className="flex items-center justify-between text-xs opacity-80">
                  <span className="flex items-center gap-1.5">
                    <Film className="h-4 w-4 text-sky-400" /> Reference Track Scrubber (Upload a local file above for inline playback)
                  </span>
                  <span>{formatTimestamp(currentSec)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={Math.max(60, active.durationSeconds)}
                  value={currentSec}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="mt-3 w-full"
                />
              </div>
            )}

            {/* Rating & Description */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <div className="flex items-center gap-1">
                <span className="opacity-70">Your Rating:</span>
                {[1, 2, 3, 4, 5].map((r) => (
                  <button
                    key={r}
                    onClick={() =>
                      setUniverse((prev) => ({
                        ...prev,
                        mediaItems: prev.mediaItems.map((m) => (m.id === active.id ? { ...m, rating: r } : m)),
                      }))
                    }
                    className={r <= active.rating ? 'text-amber-400' : 'opacity-30'}
                  >
                    <Star className="h-4 w-4 fill-current" />
                  </button>
                ))}
              </div>
              <span className="opacity-65">{active.description}</span>
            </div>

            {/* Timestamped Notes */}
            <div className="rounded-xl border border-slate-500/15 bg-slate-500/5 p-4 space-y-3">
              <div className="text-xs font-bold">Timestamp-Linked Notes (Click any timecode to jump)</div>
              <div className="flex gap-2">
                <input
                  value={tsText}
                  onChange={(e) => setTsText(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && addTimestampNote()}
                  placeholder={`Note at ${formatTimestamp(currentSec)}...`}
                  className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-sm"
                />
                <button
                  onClick={addTimestampNote}
                  className="rounded-xl bg-blue-600 px-3.5 py-1.5 text-xs font-semibold text-white"
                >
                  Pin @ {formatTimestamp(currentSec)}
                </button>
              </div>
              <div className="space-y-1.5">
                {active.timestampNotes.map((tn) => (
                  <div key={tn.id} className="flex items-start gap-2.5 text-xs">
                    <button
                      onClick={() => seekTo(tn.seconds)}
                      className="rounded-md bg-blue-600/20 px-2 py-0.5 font-mono font-bold text-blue-500 hover:bg-blue-600/30"
                    >
                      {formatTimestamp(tn.seconds)}
                    </button>
                    <span className="flex-1 pt-0.5">{tn.text}</span>
                  </div>
                ))}
              </div>
            </div>

            {recommendations.length > 0 && (
              <div className="border-t border-slate-500/15 pt-3">
                <div className="mb-2 text-xs font-bold opacity-75">Related in Your Library</div>
                <div className="flex flex-wrap gap-2">
                  {recommendations.map((rec) => (
                    <button
                      key={rec.id}
                      onClick={() => setSelectedId(rec.id)}
                      className="rounded-xl border border-slate-500/20 px-3 py-1.5 text-xs font-semibold hover:border-blue-500"
                    >
                      {rec.title}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export const ReadingRoomView: React.FC = () => {
  const { universe, setUniverse, saveBlobToVaultStorage } = useUniverse();
  const [selectedId, setSelectedId] = useState(universe.books[0]?.id || '');
  const [readerTheme, setReaderTheme] = useState<'paper' | 'sepia' | 'night' | 'glass'>('paper');
  const [fontSize, setFontSize] = useState(16);
  const [pdfUrl, setPdfUrl] = useState<string | null>(null);

  const [highlightPassage, setHighlightPassage] = useState('');
  const [highlightNote, setHighlightNote] = useState('');
  const [chapterName, setChapterName] = useState('');
  const [chapterText, setChapterText] = useState('');
  const [quoteText, setQuoteText] = useState('');
  const [dictWord, setDictWord] = useState('');

  const [newTitle, setNewTitle] = useState('');
  const [newAuthor, setNewAuthor] = useState('');
  const [newPages, setNewPages] = useState('220');

  const stats = useMemo(() => computeReadingStats(universe.books), [universe.books]);
  const activeBook = universe.books.find((b) => b.id === selectedId) || universe.books[0] || null;

  useEffect(() => {
    let url: string | null = null;
    setPdfUrl(null);
    if (!activeBook?.blobId) return;
    (async () => {
      const blob = await getMediaBlob(activeBook.blobId!);
      if (blob && activeBook.mimeType === 'application/pdf') {
        url = URL.createObjectURL(blob);
        setPdfUrl(url);
      }
    })();
    return () => {
      if (url) URL.revokeObjectURL(url);
    };
  }, [activeBook?.id, activeBook?.blobId, activeBook?.mimeType]);

  const updateBook = (fn: (b: ReadingBook) => ReadingBook) => {
    if (!activeBook) return;
    setUniverse((prev) => ({
      ...prev,
      books: prev.books.map((b) => (b.id === activeBook.id ? fn(b) : b)),
    }));
  };

  const handleBookFileUpload = async (files: FileList | null) => {
    if (!files || !files[0]) return;
    const f = files[0];
    const isPdf = f.type === 'application/pdf' || f.name.toLowerCase().endsWith('.pdf');
    let textContent = '';
    let blobId: string | undefined;

    if (isPdf) {
      blobId = `book-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      await saveBlobToVaultStorage(blobId, f);
    } else {
      textContent = await f.text();
    }

    const book: ReadingBook = {
      id: `bk-${Date.now()}`,
      title: f.name.replace(/\.[^.]+$/, ''),
      author: 'Uploaded Edition',
      category: isPdf ? 'PDF E-Book' : 'Text Anthology',
      coverColor: '#1e40af',
      totalPages: isPdf ? 100 : Math.max(10, Math.ceil(textContent.length / 1800)),
      currentPage: 1,
      bookmarks: [],
      highlights: [],
      chapterNotes: [],
      quotes: [],
      review: '',
      rating: 5,
      textContent,
      blobId,
      mimeType: f.type || (isPdf ? 'application/pdf' : 'text/plain'),
    };
    setUniverse((prev) => ({ ...prev, books: [book, ...prev.books] }));
    setSelectedId(book.id);
  };

  const exportNotes = () => {
    if (!activeBook) return;
    const payload = {
      title: activeBook.title,
      author: activeBook.author,
      progress: `${activeBook.currentPage}/${activeBook.totalPages}`,
      bookmarks: activeBook.bookmarks,
      highlights: activeBook.highlights,
      chapterNotes: activeBook.chapterNotes,
      quotes: activeBook.quotes,
      review: activeBook.review,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `${activeBook.title.replace(/\s+/g, '-').toLowerCase()}-notes.json`;
    a.click();
  };

  const readerSurfaceClass = (): string => {
    switch (readerTheme) {
      case 'sepia':
        return 'bg-[#f4ecd8] text-[#433422] border-[#d6c5a3]';
      case 'night':
        return 'bg-[#0f172a] text-[#e2e8f0] border-slate-700';
      case 'paper':
        return 'bg-[#fcfaf5] text-[#1e293b] border-stone-300';
      default:
        return 'bg-[var(--omnia-card)] border-slate-500/20 backdrop-blur-xl';
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Digital Reading Room</h1>
          <p className="text-sm opacity-75">
            Personal e-book & PDF reader with distraction-free themes, page bookmarks, highlights, chapter notes, and quotation bank.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <label className="flex cursor-pointer items-center gap-1.5 rounded-xl bg-blue-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-700">
            <Upload className="h-3.5 w-3.5" /> Import TXT / MD / PDF
            <input type="file" accept=".txt,.md,.pdf,application/pdf,text/plain" className="hidden" onChange={(e) => handleBookFileUpload(e.target.files)} />
          </label>
          <button
            onClick={exportNotes}
            className="flex items-center gap-1.5 rounded-xl border border-slate-500/20 bg-[var(--omnia-card)] px-3 py-2 text-xs font-semibold"
          >
            <Download className="h-3.5 w-3.5" /> Export Book Notes
          </button>
        </div>
      </div>

      {/* Reading Stats */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-3.5 backdrop-blur-xl">
          <div className="text-xs opacity-70">Books in Library</div>
          <div className="mt-1 text-xl font-bold">{stats.totalBooks}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-3.5 backdrop-blur-xl">
          <div className="text-xs opacity-70">Completed</div>
          <div className="mt-1 text-xl font-bold">{stats.completedBooks}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-3.5 backdrop-blur-xl">
          <div className="text-xs opacity-70">Total Pages Read</div>
          <div className="mt-1 text-xl font-bold">{stats.totalPagesRead}</div>
        </div>
        <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-3.5 backdrop-blur-xl">
          <div className="text-xs opacity-70">Saved Highlights</div>
          <div className="mt-1 text-xl font-bold">{stats.totalHighlights}</div>
        </div>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Bookshelf & Dictionary */}
        <div className="space-y-4">
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
            <div className="text-xs font-bold uppercase tracking-wider opacity-70">Add Book Manually</div>
            <input
              value={newTitle}
              onChange={(e) => setNewTitle(e.target.value)}
              placeholder="Book title"
              className="w-full rounded-xl border border-slate-500/25 bg-transparent px-3 py-1.5 text-sm"
            />
            <div className="flex gap-2">
              <input
                value={newAuthor}
                onChange={(e) => setNewAuthor(e.target.value)}
                placeholder="Author"
                className="flex-1 rounded-xl border border-slate-500/25 bg-transparent px-2.5 py-1.5 text-xs"
              />
              <input
                type="number"
                value={newPages}
                onChange={(e) => setNewPages(e.target.value)}
                placeholder="Pages"
                className="w-20 rounded-xl border border-slate-500/25 bg-transparent px-2.5 py-1.5 text-xs"
              />
            </div>
            <button
              onClick={() => {
                if (!newTitle.trim()) return;
                const b: ReadingBook = {
                  id: `bk-${Date.now()}`,
                  title: newTitle.trim(),
                  author: newAuthor.trim() || 'Unknown Author',
                  category: 'Reading List',
                  coverColor: '#2563eb',
                  totalPages: Math.max(1, Number(newPages) || 200),
                  currentPage: 1,
                  bookmarks: [],
                  highlights: [],
                  chapterNotes: [],
                  quotes: [],
                  review: '',
                  rating: 5,
                  textContent: 'Paste reading excerpts or notes here to annotate inside the Reading Room.',
                };
                setUniverse((prev) => ({ ...prev, books: [b, ...prev.books] }));
                setSelectedId(b.id);
                setNewTitle('');
                setNewAuthor('');
              }}
              className="w-full rounded-xl bg-blue-600 px-3 py-2 text-xs font-semibold text-white"
            >
              Add to Bookshelf
            </button>
          </div>

          <div className="space-y-2">
            {universe.books.map((bk) => {
              const pct = Math.min(100, Math.round((bk.currentPage / Math.max(1, bk.totalPages)) * 100));
              return (
                <button
                  key={bk.id}
                  onClick={() => setSelectedId(bk.id)}
                  className={`w-full rounded-2xl border p-3.5 text-left backdrop-blur-xl transition ${
                    activeBook?.id === bk.id ? 'border-blue-500 bg-blue-500/10' : 'border-slate-500/20 bg-[var(--omnia-card)]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-blue-500">{bk.category}</span>
                    <span>{pct}%</span>
                  </div>
                  <div className="mt-0.5 text-sm font-bold">{bk.title}</div>
                  <div className="text-xs opacity-70">
                    {bk.author} · p.{bk.currentPage}/{bk.totalPages}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Quick Dictionary Lookup */}
          <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2">
            <div className="flex items-center gap-1.5 text-xs font-bold">
              <Search className="h-3.5 w-3.5 text-blue-500" /> Quick Word / Etymology Lookup
            </div>
            <div className="flex gap-1.5">
              <input
                value={dictWord}
                onChange={(e) => setDictWord(e.target.value)}
                placeholder="Look up word on Wiktionary"
                className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2.5 py-1.5 text-xs"
              />
              <a
                href={`https://en.wiktionary.org/wiki/${encodeURIComponent(dictWord.trim() || 'serendipity')}`}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1 rounded-lg bg-slate-500/15 px-2.5 py-1.5 text-xs font-semibold hover:bg-slate-500/25"
              >
                Lookup <ExternalLink className="h-3 w-3" />
              </a>
            </div>
          </div>
        </div>

        {/* Active Book Reader + Annotations */}
        {activeBook && (
          <div className="lg:col-span-2 space-y-4">
            <div className={`rounded-2xl border p-5 transition-colors ${readerSurfaceClass()}`}>
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-current/15 pb-3">
                <div>
                  <h2 className="flex items-center gap-2 text-lg font-bold">
                    <BookOpen className="h-4 w-4" /> {activeBook.title}
                  </h2>
                  <p className="text-xs opacity-75">
                    {activeBook.author} · Page {activeBook.currentPage} of {activeBook.totalPages}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  {(['paper', 'sepia', 'night', 'glass'] as const).map((t) => (
                    <button
                      key={t}
                      onClick={() => setReaderTheme(t)}
                      className={`rounded-lg px-2.5 py-1 capitalize font-semibold ${
                        readerTheme === t ? 'bg-blue-600 text-white' : 'bg-slate-500/15'
                      }`}
                    >
                      {t}
                    </button>
                  ))}
                  <button
                    onClick={() => setFontSize((s) => Math.max(13, s - 1))}
                    className="rounded-lg bg-slate-500/15 px-2 py-1 font-bold"
                  >
                    A-
                  </button>
                  <button
                    onClick={() => setFontSize((s) => Math.min(24, s + 1))}
                    className="rounded-lg bg-slate-500/15 px-2 py-1 font-bold"
                  >
                    A+
                  </button>
                  <button
                    onClick={() =>
                      updateBook((b) => ({
                        ...b,
                        bookmarks: b.bookmarks.includes(b.currentPage)
                          ? b.bookmarks.filter((p) => p !== b.currentPage)
                          : [...b.bookmarks, b.currentPage].sort((x, y) => x - y),
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-amber-500/20 px-2.5 py-1 font-semibold text-amber-600 dark:text-amber-300"
                  >
                    <Bookmark className="h-3.5 w-3.5" />
                    {activeBook.bookmarks.includes(activeBook.currentPage) ? 'Bookmarked' : 'Bookmark Page'}
                  </button>
                </div>
              </div>

              {/* Page Slider */}
              <div className="my-3 flex items-center gap-3 text-xs">
                <span>Page</span>
                <input
                  type="range"
                  min={1}
                  max={Math.max(1, activeBook.totalPages)}
                  value={activeBook.currentPage}
                  onChange={(e) =>
                    updateBook((b) => ({ ...b, currentPage: Number(e.target.value), lastReadAt: new Date().toISOString() }))
                  }
                  className="flex-1"
                />
                <span className="font-mono font-bold">
                  {activeBook.currentPage}/{activeBook.totalPages}
                </span>
              </div>

              {activeBook.bookmarks.length > 0 && (
                <div className="mb-3 flex flex-wrap items-center gap-1.5 text-xs">
                  <span className="opacity-70">Bookmarks:</span>
                  {activeBook.bookmarks.map((pg) => (
                    <button
                      key={pg}
                      onClick={() => updateBook((b) => ({ ...b, currentPage: pg }))}
                      className="rounded-md bg-amber-500/15 px-2 py-0.5 font-semibold"
                    >
                      p.{pg}
                    </button>
                  ))}
                </div>
              )}

              {pdfUrl ? (
                <iframe src={pdfUrl} title={activeBook.title} className="h-96 w-full rounded-xl border border-slate-500/20 bg-white" />
              ) : (
                <div
                  className="max-h-80 overflow-y-auto whitespace-pre-wrap rounded-xl border border-current/10 p-4 leading-relaxed"
                  style={{ fontSize: `${fontSize}px` }}
                >
                  {activeBook.textContent}
                </div>
              )}
            </div>

            {/* Highlights, Chapter Notes & Quotes */}
            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Highlighter className="h-3.5 w-3.5 text-amber-500" /> Highlighted Passages
                </div>
                <div className="space-y-2">
                  {activeBook.highlights.map((hl) => (
                    <div key={hl.id} className="rounded-xl border border-amber-500/25 bg-amber-500/10 p-2.5 text-xs">
                      <div className="font-semibold">“{hl.passage}”</div>
                      {hl.note && <div className="mt-1 opacity-75">Note (p.{hl.page}): {hl.note}</div>}
                    </div>
                  ))}
                </div>
                <input
                  value={highlightPassage}
                  onChange={(e) => setHighlightPassage(e.target.value)}
                  placeholder="Paste highlighted sentence..."
                  className="w-full rounded-lg border border-slate-500/25 bg-transparent px-2.5 py-1.5 text-xs"
                />
                <div className="flex gap-1.5">
                  <input
                    value={highlightNote}
                    onChange={(e) => setHighlightNote(e.target.value)}
                    placeholder="Margin note"
                    className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2.5 py-1.5 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!highlightPassage.trim()) return;
                      updateBook((b) => ({
                        ...b,
                        highlights: [
                          ...b.highlights,
                          {
                            id: `bh-${Date.now()}`,
                            page: b.currentPage,
                            passage: highlightPassage.trim(),
                            note: highlightNote.trim(),
                            color: '#fef08a',
                          },
                        ],
                      }));
                      setHighlightPassage('');
                      setHighlightNote('');
                    }}
                    className="rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Highlight
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-500/20 bg-[var(--omnia-card)] p-4 backdrop-blur-xl space-y-2.5">
                <div className="flex items-center gap-1.5 text-xs font-bold">
                  <Quote className="h-3.5 w-3.5 text-blue-500" /> Chapter Notes & Favorite Quotations
                </div>
                <div className="space-y-1.5 text-xs">
                  {activeBook.chapterNotes.map((cn) => (
                    <div key={cn.id} className="rounded-lg bg-slate-500/10 p-2">
                      <strong>{cn.chapter}:</strong> {cn.text}
                    </div>
                  ))}
                  {activeBook.quotes.map((q, idx) => (
                    <div key={idx} className="italic opacity-85">
                      {q}
                    </div>
                  ))}
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <input
                    value={chapterName}
                    onChange={(e) => setChapterName(e.target.value)}
                    placeholder="Chapter"
                    className="rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <input
                    value={chapterText}
                    onChange={(e) => setChapterText(e.target.value)}
                    placeholder="Summary note"
                    className="rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                </div>
                <button
                  onClick={() => {
                    if (!chapterText.trim()) return;
                    updateBook((b) => ({
                      ...b,
                      chapterNotes: [
                        ...b.chapterNotes,
                        { id: `cn-${Date.now()}`, chapter: chapterName.trim() || 'Notes', text: chapterText.trim() },
                      ],
                    }));
                    setChapterName('');
                    setChapterText('');
                  }}
                  className="w-full rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                >
                  Save Chapter Note
                </button>
                <div className="flex gap-1.5 pt-1">
                  <input
                    value={quoteText}
                    onChange={(e) => setQuoteText(e.target.value)}
                    placeholder="Save favorite quotation..."
                    className="flex-1 rounded-lg border border-slate-500/25 bg-transparent px-2 py-1 text-xs"
                  />
                  <button
                    onClick={() => {
                      if (!quoteText.trim()) return;
                      updateBook((b) => ({ ...b, quotes: [...b.quotes, quoteText.trim()] }));
                      setQuoteText('');
                    }}
                    className="rounded-lg bg-slate-500/20 px-2.5 py-1 text-xs font-semibold"
                  >
                    <Plus className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
