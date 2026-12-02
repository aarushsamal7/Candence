import React, { useEffect, useMemo, useState } from 'react';
import {
  Heart,
  ListPlus,
  Moon,
  Pause,
  Play,
  Plus,
  Save,
  Trash2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { AMBIENT_SOUNDS, MUSIC_TRACKS } from '../data/seedData';
import { audioEngine } from '../audio/audioEngine';
import { MusicCategory, SoundCategory } from '../types';

const SOUND_CATEGORIES: Array<SoundCategory | 'All' | 'Favorites'> = [
  'All',
  'Favorites',
  'Rain',
  'Nature',
  'Environmental',
  'Noise',
  'Atmospheric',
];

const MUSIC_CATEGORIES: Array<MusicCategory | 'All'> = [
  'All',
  'Classical Music',
  'Piano Instrumentals',
  'Ambient Music',
  'Lo-fi Instrumentals',
  'Cinematic Instrumentals',
  'Acoustic Instrumentals',
  'Peaceful Music',
  'Relaxing Music',
  'Minimal Electronic',
  'Meditation Music',
  'Focus Music',
  'Orchestral Instrumentals',
  'Nature-Inspired Music',
];

export const SoundsView: React.FC = () => {
  const {
    activeWorkspace,
    ambientLevels,
    ambientVolume,
    setAmbientVolume,
    setSoundLevel,
    applySoundProfile,
    saveCustomSoundProfile,
    stopAllAmbientSounds,
    ambientSleepMinutes,
    setAmbientSleepTimer,
    toggleFavoriteSound,
  } = useApp();

  const [catFilter, setCatFilter] = useState<SoundCategory | 'All' | 'Favorites'>('All');
  const [search, setSearch] = useState('');
  const [mixName, setMixName] = useState('');
  const [bars, setBars] = useState<number[]>(() => Array.from({ length: 24 }, () => 10));

  const activeCount = Object.values(ambientLevels).filter((v) => v > 0).length;

  useEffect(() => {
    if (activeCount === 0) {
      setBars(Array.from({ length: 24 }, () => 10));
      return;
    }
    const id = window.setInterval(() => {
      setBars(audioEngine.getFrequencyBars(24));
    }, 140);
    return () => window.clearInterval(id);
  }, [activeCount]);

  const filteredSounds = useMemo(() => {
    return AMBIENT_SOUNDS.filter((s) => {
      if (catFilter === 'Favorites' && !activeWorkspace.favoriteSounds.includes(s.id)) return false;
      if (catFilter !== 'All' && catFilter !== 'Favorites' && s.category !== catFilter) return false;
      if (search.trim()) {
        const q = search.toLowerCase();
        return s.name.toLowerCase().includes(q) || s.description.toLowerCase().includes(q);
      }
      return true;
    });
  }, [catFilter, search, activeWorkspace.favoriteSounds]);

  return (
    <div className="space-y-5">
      {/* Active Mixer & Visualizer */}
      <div className="glass-panel p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-base font-semibold">Ambient Sound Mixer</h2>
            <p className="text-xs text-[var(--cadence-text-muted)]">
              Layer Rain, Nature, Environmental, Noise, and Atmospheric textures simultaneously.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-xs">
              <Volume2 className="w-4 h-4 text-[var(--cadence-text-muted)]" />
              <label htmlFor="ambient-master-slider">Master</label>
              <input
                id="ambient-master-slider"
                type="range"
                min={0}
                max={100}
                value={ambientVolume}
                onChange={(e) => setAmbientVolume(Number(e.target.value))}
                className="w-24 accent-[var(--cadence-accent)]"
              />
              <span className="font-mono-tabular w-8">{ambientVolume}%</span>
            </div>

            <div className="flex items-center gap-1.5 text-xs">
              <Moon className="w-3.5 h-3.5 text-[var(--cadence-text-muted)]" />
              <select
                aria-label="Sleep timer"
                value={ambientSleepMinutes ?? ''}
                onChange={(e) =>
                  setAmbientSleepTimer(e.target.value ? Number(e.target.value) : null)
                }
                className="px-2 py-1 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <option value="">Sleep Timer: Off</option>
                <option value="15">15 min</option>
                <option value="30">30 min</option>
                <option value="60">60 min</option>
                <option value="90">90 min</option>
              </select>
            </div>

            {activeCount > 0 && (
              <button
                type="button"
                onClick={stopAllAmbientSounds}
                className="flex items-center gap-1 px-3 py-1.5 rounded-lg border border-red-500/30 text-red-500 text-xs hover:bg-red-500/10"
              >
                <VolumeX className="w-3.5 h-3.5" /> Stop All
              </button>
            )}
          </div>
        </div>

        {/* Audio Visualizer Bars */}
        <div className="h-12 flex items-end gap-1 px-3 py-2 rounded-xl bg-[var(--cadence-surface-muted)]/60 border border-[var(--cadence-border)]">
          {bars.map((val, i) => (
            <div
              key={i}
              className="flex-1 rounded-sm bg-[var(--cadence-accent)] transition-all duration-150"
              style={{ height: `${Math.max(12, val)}%`, opacity: activeCount > 0 ? 0.85 : 0.2 }}
            />
          ))}
        </div>

        {/* Save Custom Mix */}
        {activeCount > 0 && (
          <div className="flex flex-wrap items-center gap-2 pt-1">
            <input
              type="text"
              value={mixName}
              onChange={(e) => setMixName(e.target.value)}
              placeholder="Name this custom sound mix..."
              className="flex-1 min-w-[200px] px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
            />
            <button
              type="button"
              onClick={() => {
                saveCustomSoundProfile(mixName, `${activeCount} layered sounds`);
                setMixName('');
              }}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
            >
              <Save className="w-3.5 h-3.5" /> Save Mix Profile
            </button>
          </div>
        )}
      </div>

      {/* Sound Profiles & Presets */}
      <div className="glass-panel p-4 space-y-2.5">
        <h3 className="text-xs font-semibold text-[var(--cadence-text-muted)]">
          Curated &amp; Saved Sound Profiles
        </h3>
        <div className="flex flex-wrap gap-2">
          {activeWorkspace.soundProfiles.map((prof) => (
            <button
              key={prof.id}
              type="button"
              onClick={() => applySoundProfile(prof)}
              className="px-3 py-1.5 rounded-lg border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/40 hover:bg-[var(--cadence-accent-soft)] text-xs font-medium transition-colors"
              title={prof.description}
            >
              {prof.name}
            </button>
          ))}
        </div>
      </div>

      {/* Category Filter + Search */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-1 overflow-x-auto pb-1">
          {SOUND_CATEGORIES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => setCatFilter(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
                catFilter === c
                  ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]'
                  : 'text-[var(--cadence-text-muted)] hover:bg-[var(--cadence-surface-muted)]'
              }`}
            >
              {c}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Filter sounds..."
          className="px-3 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        />
      </div>

      {/* Sound Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filteredSounds.map((sound) => {
          const level = ambientLevels[sound.id] ?? 0;
          const isFav = activeWorkspace.favoriteSounds.includes(sound.id);
          return (
            <div
              key={sound.id}
              className={`glass-panel p-4 space-y-2.5 transition-colors ${
                level > 0 ? 'border-[var(--cadence-accent)]' : ''
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="text-sm font-semibold">{sound.name}</div>
                  <div className="text-[11px] text-[var(--cadence-text-muted)]">
                    {sound.category} · {sound.description}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => toggleFavoriteSound(sound.id)}
                  aria-label={`Favorite ${sound.name}`}
                  className="p-1 rounded hover:bg-[var(--cadence-surface-muted)]"
                >
                  <Heart
                    className={`w-3.5 h-3.5 ${
                      isFav ? 'text-rose-500 fill-rose-500' : 'text-[var(--cadence-text-muted)]'
                    }`}
                  />
                </button>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => setSoundLevel(sound.id, level > 0 ? 0 : 55)}
                  aria-label={level > 0 ? `Stop ${sound.name}` : `Play ${sound.name}`}
                  className={`px-2.5 py-1 rounded-lg text-xs font-medium ${
                    level > 0
                      ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]'
                      : 'border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]'
                  }`}
                >
                  {level > 0 ? 'Active' : 'Play'}
                </button>
                <input
                  type="range"
                  aria-label={`${sound.name} volume`}
                  min={0}
                  max={100}
                  value={level}
                  onChange={(e) => setSoundLevel(sound.id, Number(e.target.value))}
                  className="flex-1 accent-[var(--cadence-accent)]"
                />
                <span className="font-mono-tabular text-xs w-8 text-right">{level}%</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const MusicView: React.FC = () => {
  const {
    activeWorkspace,
    musicState,
    playTrack,
    toggleMusicPlayPause,
    toggleFavoriteTrack,
    addTrackToPlaylist,
  } = useApp();

  const [catFilter, setCatFilter] = useState<MusicCategory | 'All'>('All');
  const [targetPlaylistId, setTargetPlaylistId] = useState<string>(
    activeWorkspace.playlists[0]?.id ?? ''
  );

  const filteredTracks = useMemo(() => {
    if (catFilter === 'All') return MUSIC_TRACKS;
    return MUSIC_TRACKS.filter((t) => t.category === catFilter);
  }, [catFilter]);

  return (
    <div className="space-y-5">
      <div className="glass-panel p-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-display text-base font-semibold">Focus Music Library</h2>
          <p className="text-xs text-[var(--cadence-text-muted)]">
            Generative polyphonic study instrumentals with independent volume and persistent mini-player.
          </p>
        </div>
        {activeWorkspace.playlists.length > 0 && (
          <div className="flex items-center gap-2 text-xs">
            <span className="text-[var(--cadence-text-muted)]">Add to playlist:</span>
            <select
              value={targetPlaylistId}
              onChange={(e) => setTargetPlaylistId(e.target.value)}
              className="px-2.5 py-1.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
            >
              {activeWorkspace.playlists.map((pl) => (
                <option key={pl.id} value={pl.id}>
                  {pl.name}
                </option>
              ))}
            </select>
          </div>
        )}
      </div>

      {/* 13 Music Categories */}
      <div className="flex items-center gap-1 overflow-x-auto pb-1">
        {MUSIC_CATEGORIES.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCatFilter(c)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap shrink-0 ${
              catFilter === c
                ? 'bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)]'
                : 'text-[var(--cadence-text-muted)] hover:bg-[var(--cadence-surface-muted)]'
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTracks.map((track) => {
          const isCurrent = musicState.currentTrackId === track.id;
          const isFav = activeWorkspace.favoriteTracks.includes(track.id);
          return (
            <div
              key={track.id}
              className={`glass-panel p-4 flex items-center gap-3.5 ${
                isCurrent ? 'border-[var(--cadence-accent)]' : ''
              }`}
            >
              <img
                src={track.coverUrl}
                alt={track.title}
                referrerPolicy="no-referrer"
                className="w-16 h-16 rounded-xl object-cover shrink-0 border border-[var(--cadence-border)]"
              />
              <div className="flex-1 min-w-0">
                <div className="text-sm font-semibold truncate">{track.title}</div>
                <div className="text-xs text-[var(--cadence-text-muted)] truncate">
                  {track.artist} · {track.category}
                </div>
                <div className="flex items-center gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() =>
                      isCurrent
                        ? toggleMusicPlayPause()
                        : playTrack(
                            track,
                            filteredTracks.map((x) => x.id)
                          )
                    }
                    className="px-2.5 py-1 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium flex items-center gap-1"
                  >
                    {isCurrent && musicState.playing ? (
                      <>
                        <Pause className="w-3 h-3" /> Pause
                      </>
                    ) : (
                      <>
                        <Play className="w-3 h-3" /> Play
                      </>
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => toggleFavoriteTrack(track.id)}
                    aria-label={`Favorite ${track.title}`}
                    className="p-1.5 rounded-lg border border-[var(--cadence-border)]"
                  >
                    <Heart className={`w-3.5 h-3.5 ${isFav ? 'text-rose-500 fill-rose-500' : ''}`} />
                  </button>
                  {targetPlaylistId && (
                    <button
                      type="button"
                      onClick={() => addTrackToPlaylist(targetPlaylistId, track.id)}
                      title="Add to selected playlist"
                      aria-label={`Add ${track.title} to playlist`}
                      className="p-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
                    >
                      <ListPlus className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const PlaylistsView: React.FC = () => {
  const {
    activeWorkspace,
    createPlaylist,
    renamePlaylist,
    deletePlaylist,
    removeTrackFromPlaylist,
    playTrack,
  } = useApp();

  const [newName, setNewName] = useState('');
  const [newDesc, setNewDesc] = useState('');

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createPlaylist(newName, newDesc);
    setNewName('');
    setNewDesc('');
  };

  return (
    <div className="space-y-5">
      <form onSubmit={handleCreate} className="glass-panel p-4 flex flex-wrap gap-2.5">
        <input
          type="text"
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New playlist name..."
          className="flex-1 min-w-[180px] px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        />
        <input
          type="text"
          value={newDesc}
          onChange={(e) => setNewDesc(e.target.value)}
          placeholder="Study mood or purpose..."
          className="flex-1 min-w-[200px] px-3 py-2 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)] text-xs"
        />
        <button
          type="submit"
          className="flex items-center gap-1 px-4 py-2 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
        >
          <Plus className="w-3.5 h-3.5" /> Create Playlist
        </button>
      </form>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {activeWorkspace.playlists.map((pl) => {
          const tracks = pl.trackIds
            .map((id) => MUSIC_TRACKS.find((t) => t.id === id))
            .filter((t): t is NonNullable<typeof t> => Boolean(t));
          return (
            <div key={pl.id} className="glass-panel p-5 space-y-3">
              <div className="flex items-start justify-between gap-2 pb-2 border-b border-[var(--cadence-border)]">
                <div className="flex-1 min-w-0">
                  <input
                    type="text"
                    value={pl.name}
                    onChange={(e) => renamePlaylist(pl.id, e.target.value)}
                    aria-label="Playlist name"
                    className="font-display text-base font-semibold bg-transparent focus:outline-none w-full"
                  />
                  <div className="text-xs text-[var(--cadence-text-muted)]">
                    {pl.description || `${tracks.length} tracks`}
                  </div>
                </div>
                <div className="flex items-center gap-1.5">
                  {tracks.length > 0 && (
                    <button
                      type="button"
                      onClick={() => playTrack(tracks[0], tracks.map((t) => t.id))}
                      className="px-3 py-1.5 rounded-lg bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] text-xs font-medium"
                    >
                      Play All
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => deletePlaylist(pl.id)}
                    aria-label={`Delete playlist ${pl.name}`}
                    className="p-1.5 rounded-lg text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {tracks.length === 0 ? (
                <p className="text-xs text-[var(--cadence-text-muted)] py-4">
                  No tracks yet. Add tracks from the Music library.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--cadence-border)] text-xs">
                  {tracks.map((tr) => (
                    <li key={tr.id} className="py-2 flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => playTrack(tr, tracks.map((t) => t.id))}
                        className="text-left font-medium hover:underline truncate"
                      >
                        {tr.title} · <span className="text-[var(--cadence-text-muted)]">{tr.artist}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTrackFromPlaylist(pl.id, tr.id)}
                        aria-label={`Remove ${tr.title}`}
                        className="text-[var(--cadence-text-muted)] hover:text-red-500"
                      >
                        Remove
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
