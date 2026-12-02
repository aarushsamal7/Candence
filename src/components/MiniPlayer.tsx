import React from 'react';
import {
  Maximize2,
  Minimize2,
  Pause,
  Play,
  Repeat,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { MUSIC_TRACKS } from '../data/seedData';

function formatSec(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

export const MiniPlayer: React.FC = () => {
  const {
    musicState,
    musicVolume,
    setMusicVolume,
    toggleMusicPlayPause,
    nextTrack,
    prevTrack,
    toggleShuffle,
    cycleRepeat,
    setMusicFullscreen,
    ambientLevels,
    ambientVolume,
    setAmbientVolume,
    stopAllAmbientSounds,
    setActiveNav,
  } = useApp();

  const currentTrack =
    MUSIC_TRACKS.find((t) => t.id === musicState.currentTrackId) ?? MUSIC_TRACKS[0];
  const activeAmbientCount = Object.values(ambientLevels).filter((v) => v > 0).length;

  return (
    <>
      <div className="sticky bottom-0 z-30 glass-panel rounded-none border-x-0 border-b-0 px-3 sm:px-4 lg:px-6 py-2 flex items-center justify-between gap-2 sm:gap-3">
        {/* Track Info */}
        <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 flex-1 sm:flex-initial">
          <img
            src={currentTrack.coverUrl}
            alt={currentTrack.title}
            referrerPolicy="no-referrer"
            className="w-8 h-8 sm:w-9 sm:h-9 rounded-lg object-cover shrink-0 border border-[var(--cadence-border)]"
          />
          <div className="min-w-0">
            <div className="text-xs font-medium truncate max-w-[140px] sm:max-w-[240px]">
              {currentTrack.title}
            </div>
            <div className="text-[11px] text-[var(--cadence-text-muted)] truncate hidden sm:block">
              {currentTrack.artist} · {currentTrack.category}
            </div>
          </div>
        </div>

        {/* Transport Controls */}
        <div className="flex items-center gap-1 sm:gap-2 shrink-0">
          <button
            type="button"
            onClick={toggleShuffle}
            aria-label="Toggle shuffle"
            className={`hidden sm:inline-flex p-1.5 rounded-lg transition-colors ${
              musicState.shuffle
                ? 'text-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                : 'text-[var(--cadence-text-muted)] hover:text-[var(--cadence-text)]'
            }`}
          >
            <Shuffle className="w-3.5 h-3.5" />
          </button>
          <button
            type="button"
            onClick={prevTrack}
            aria-label="Previous track"
            className="hidden sm:inline-flex p-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
          >
            <SkipBack className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={toggleMusicPlayPause}
            aria-label={musicState.playing ? 'Pause music' : 'Play music'}
            className="w-8 h-8 rounded-full bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] flex items-center justify-center hover:opacity-90"
          >
            {musicState.playing ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
          </button>
          <button
            type="button"
            onClick={nextTrack}
            aria-label="Next track"
            className="p-1.5 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
          >
            <SkipForward className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={cycleRepeat}
            aria-label={`Repeat mode: ${musicState.repeat}`}
            className={`hidden sm:inline-flex p-1.5 rounded-lg transition-colors text-[11px] font-mono-tabular ${
              musicState.repeat !== 'off'
                ? 'text-[var(--cadence-accent)] bg-[var(--cadence-accent-soft)]'
                : 'text-[var(--cadence-text-muted)]'
            }`}
          >
            <Repeat className="w-3.5 h-3.5 inline" />
            {musicState.repeat === 'one' ? '1' : ''}
          </button>
          <span className="hidden sm:inline font-mono-tabular text-[11px] text-[var(--cadence-text-muted)] ml-1">
            {formatSec(musicState.progressSec)} / {formatSec(currentTrack.durationSec)}
          </span>
          <button
            type="button"
            onClick={() => setMusicFullscreen(true)}
            aria-label="Open full-screen music player"
            className="md:hidden p-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Independent Volumes + Ambient status + Expand */}
        <div className="hidden md:flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Volume2 className="w-3.5 h-3.5 text-[var(--cadence-text-muted)]" />
            <label htmlFor="mini-music-vol" className="text-[11px] text-[var(--cadence-text-muted)]">
              Music
            </label>
            <input
              id="mini-music-vol"
              type="range"
              min={0}
              max={100}
              value={musicVolume}
              onChange={(e) => setMusicVolume(Number(e.target.value))}
              className="w-16 accent-[var(--cadence-accent)]"
            />
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setActiveNav('sounds')}
              className="text-[11px] text-[var(--cadence-text-muted)] hover:text-[var(--cadence-text)] whitespace-nowrap shrink-0"
            >
              Ambient ({activeAmbientCount})
            </button>
            <input
              aria-label="Ambient master volume"
              type="range"
              min={0}
              max={100}
              value={ambientVolume}
              onChange={(e) => setAmbientVolume(Number(e.target.value))}
              className="w-16 accent-[var(--cadence-accent)]"
            />
            {activeAmbientCount > 0 && (
              <button
                type="button"
                onClick={stopAllAmbientSounds}
                aria-label="Stop all ambient sounds"
                className="p-1 rounded hover:bg-[var(--cadence-surface-muted)] text-[var(--cadence-text-muted)]"
              >
                <X className="w-3 h-3" />
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setMusicFullscreen(true)}
            aria-label="Open full-screen music player"
            className="p-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
          >
            <Maximize2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>

      {/* Fullscreen Music Player Modal */}
      {musicState.fullscreenOpen && (
        <div className="fixed inset-0 z-50 bg-[var(--cadence-bg)]/95 backdrop-blur-2xl flex flex-col items-center justify-center p-6">
          <button
            type="button"
            onClick={() => setMusicFullscreen(false)}
            aria-label="Close full-screen player"
            className="absolute top-6 right-6 p-2.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-muted)]"
          >
            <Minimize2 className="w-5 h-5" />
          </button>
          <div className="max-w-md w-full text-center space-y-6">
            <img
              src={currentTrack.coverUrl}
              alt={currentTrack.title}
              referrerPolicy="no-referrer"
              className="w-64 h-64 mx-auto rounded-2xl object-cover shadow-2xl border border-[var(--cadence-border)]"
            />
            <div>
              <h2 className="font-display text-2xl font-bold">{currentTrack.title}</h2>
              <p className="text-sm text-[var(--cadence-text-muted)] mt-1">
                {currentTrack.artist} · {currentTrack.category}
              </p>
            </div>
            <div className="space-y-1.5">
              <div className="w-full h-1.5 rounded-full bg-[var(--cadence-surface-muted)] overflow-hidden">
                <div
                  className="h-full bg-[var(--cadence-accent)] transition-all"
                  style={{
                    width: `${Math.min(100, (musicState.progressSec / currentTrack.durationSec) * 100)}%`,
                  }}
                />
              </div>
              <div className="flex justify-between font-mono-tabular text-xs text-[var(--cadence-text-muted)]">
                <span>{formatSec(musicState.progressSec)}</span>
                <span>{formatSec(currentTrack.durationSec)}</span>
              </div>
            </div>
            <div className="flex items-center justify-center gap-5">
              <button
                type="button"
                onClick={toggleShuffle}
                aria-label="Shuffle"
                className={`p-2 rounded-lg ${musicState.shuffle ? 'text-[var(--cadence-accent)]' : ''}`}
              >
                <Shuffle className="w-5 h-5" />
              </button>
              <button
                type="button"
                onClick={prevTrack}
                aria-label="Previous track"
                className="p-2 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
              >
                <SkipBack className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={toggleMusicPlayPause}
                aria-label={musicState.playing ? 'Pause' : 'Play'}
                className="w-14 h-14 rounded-full bg-[var(--cadence-accent)] text-[var(--cadence-accent-fg)] flex items-center justify-center"
              >
                {musicState.playing ? <Pause className="w-6 h-6" /> : <Play className="w-6 h-6 ml-0.5" />}
              </button>
              <button
                type="button"
                onClick={nextTrack}
                aria-label="Next track"
                className="p-2 rounded-lg hover:bg-[var(--cadence-surface-muted)]"
              >
                <SkipForward className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={cycleRepeat}
                aria-label="Cycle repeat"
                className={`p-2 rounded-lg ${musicState.repeat !== 'off' ? 'text-[var(--cadence-accent)]' : ''}`}
              >
                <Repeat className="w-5 h-5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
