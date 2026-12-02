import React, { useCallback, useEffect, useState } from 'react';
import { Copy, Disc3, ExternalLink, LogOut, Music2, RefreshCw } from 'lucide-react';

interface SpotifyStatus {
  configured: boolean;
  connected: boolean;
  redirectUri: string;
  clientIdLength?: number;
  reason?: string | null;
}

interface SpotifyData {
  profile: {
    id: string;
    display_name?: string;
    email?: string;
    product?: string;
    images?: Array<{ url: string }>;
  };
  playlists: Array<{
    id: string;
    name: string;
    tracks?: { total: number };
    images?: Array<{ url: string }>;
    external_urls?: { spotify?: string };
  }>;
  currentlyPlaying?: {
    is_playing?: boolean;
    item?: {
      name: string;
      artists?: Array<{ name: string }>;
      album?: { name: string; images?: Array<{ url: string }> };
      external_urls?: { spotify?: string };
    };
  } | null;
}

export const SpotifyView: React.FC = () => {
  const [status, setStatus] = useState<SpotifyStatus | null>(null);
  const [data, setData] = useState<SpotifyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [copiedUri, setCopiedUri] = useState<string | null>(null);

  const devCallback = 'https://ais-dev-fw7zistm2kuqlx6jyobdxq-95940407210.asia-east1.run.app/auth/spotify/callback';
  const sharedCallback = 'https://ais-pre-fw7zistm2kuqlx6jyobdxq-95940407210.asia-east1.run.app/auth/spotify/callback';

  const loadSpotify = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const stResp = await fetch('/api/spotify/status', { credentials: 'include' });
      const st = (await stResp.json()) as SpotifyStatus;
      setStatus(st);
      if (st.connected) {
        const dataResp = await fetch('/api/spotify/data', { credentials: 'include' });
        if (dataResp.ok) {
          setData((await dataResp.json()) as SpotifyData);
        } else {
          setData(null);
        }
      } else {
        setData(null);
      }
    } catch {
      setError('Unable to reach the Spotify connection server.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadSpotify();
  }, [loadSpotify]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.data?.type === 'SPOTIFY_AUTH_SUCCESS') {
        loadSpotify();
      } else if (event.data?.type === 'SPOTIFY_AUTH_ERROR') {
        setError(event.data.error || 'Spotify authorization did not complete.');
      }
    };
    window.addEventListener('message', onMessage);
    return () => window.removeEventListener('message', onMessage);
  }, [loadSpotify]);

  const handleConnect = async () => {
    setError(null);
    try {
      const resp = await fetch('/api/spotify/auth-url', { credentials: 'include' });
      const json = (await resp.json()) as { url?: string; error?: string };
      if (!resp.ok || !json.url) {
        setError(json.error || 'Spotify OAuth is not configured on the server yet.');
        return;
      }
      const w = 520;
      const h = 680;
      const left = window.screenX + Math.max(0, (window.outerWidth - w) / 2);
      const top = window.screenY + Math.max(0, (window.outerHeight - h) / 2);
      window.open(
        json.url,
        'cadence-spotify-oauth',
        `width=${w},height=${h},left=${left},top=${top},resizable=yes,scrollbars=yes`
      );
    } catch {
      setError('Failed to start Spotify authorization.');
    }
  };

  const handleDisconnect = async () => {
    await fetch('/api/spotify/disconnect', { method: 'POST', credentials: 'include' });
    setData(null);
    loadSpotify();
  };

  const copyUri = (uri: string) => {
    navigator.clipboard?.writeText(uri);
    setCopiedUri(uri);
    window.setTimeout(() => setCopiedUri(null), 1800);
  };

  return (
    <div className="space-y-5 max-w-5xl">
      <section className="glass-panel p-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center shrink-0">
            <Music2 className="w-6 h-6" />
          </div>
          <div>
            <h2 className="font-display text-lg font-semibold">Spotify Study Integration</h2>
            <p className="text-xs text-[var(--cadence-text-muted)]">
              Connect your real Spotify account to view your focus playlists and active playback inside Cadence.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          {status?.connected && data ? (
            <>
              <button
                type="button"
                onClick={loadSpotify}
                className="px-3 py-2 rounded-lg border border-[var(--cadence-border)] text-xs font-medium inline-flex items-center gap-1.5 hover:bg-[var(--cadence-surface-muted)]"
              >
                <RefreshCw className="w-3.5 h-3.5" /> Refresh
              </button>
              <button
                type="button"
                onClick={handleDisconnect}
                className="px-3.5 py-2 rounded-lg border border-red-500/30 text-red-500 text-xs font-medium inline-flex items-center gap-1.5 hover:bg-red-500/10"
              >
                <LogOut className="w-3.5 h-3.5" /> Disconnect
              </button>
            </>
          ) : (
            <button
              type="button"
              onClick={handleConnect}
              disabled={loading || !status?.configured}
              className="px-4 py-2 rounded-lg bg-[#1DB954] text-black text-xs font-semibold hover:opacity-90 disabled:opacity-45"
            >
              Connect with Spotify
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="glass-panel p-4 border-red-500/40 text-xs text-red-500">{error}</div>
      )}

      {!loading && status && !status.configured && (
        <section className="glass-panel p-5 space-y-3 text-xs">
          <h3 className="font-display text-sm font-bold">Spotify OAuth Setup Required</h3>
          {status.reason && (
            <div className="p-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-amber-800 dark:text-amber-300 font-bold">
              {status.reason}
            </div>
          )}
          <p className="text-[var(--cadence-text-muted)] leading-relaxed">
            Create an app in the Spotify Developer Dashboard (<code className="font-mono-tabular">developer.spotify.com/dashboard</code>), copy its 32-character{' '}
            <strong className="font-bold text-[var(--cadence-text)]">Client ID</strong> and{' '}
            <strong className="font-bold text-[var(--cadence-text)]">Client Secret</strong> into the AI Studio Secrets panel as{' '}
            <code className="font-mono-tabular">SPOTIFY_CLIENT_ID</code> and{' '}
            <code className="font-mono-tabular">SPOTIFY_CLIENT_SECRET</code> (without quotes), and add both Redirect URIs below to your Spotify App settings:
          </p>
          <div className="space-y-2">
            {[devCallback, sharedCallback].map((uri) => (
              <div
                key={uri}
                className="flex items-center justify-between gap-2 p-2.5 rounded-lg bg-[var(--cadence-surface-muted)] border border-[var(--cadence-border)]"
              >
                <code className="font-mono-tabular text-[11px] truncate">{uri}</code>
                <button
                  type="button"
                  onClick={() => copyUri(uri)}
                  className="px-2 py-1 rounded border border-[var(--cadence-border)] text-[11px] shrink-0 inline-flex items-center gap-1"
                >
                  <Copy className="w-3 h-3" /> {copiedUri === uri ? 'Copied' : 'Copy'}
                </button>
              </div>
            ))}
          </div>
        </section>
      )}

      {data && (
        <div className="space-y-5">
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="glass-panel p-5 flex items-center gap-4">
              {data.profile.images?.[0]?.url ? (
                <img
                  src={data.profile.images[0].url}
                  alt={data.profile.display_name || 'Spotify avatar'}
                  referrerPolicy="no-referrer"
                  className="w-14 h-14 rounded-full object-cover"
                />
              ) : (
                <div className="w-14 h-14 rounded-full bg-[var(--cadence-surface-muted)] flex items-center justify-center font-semibold">
                  {(data.profile.display_name || 'S')[0]}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">
                  {data.profile.display_name || data.profile.id}
                </div>
                <div className="text-xs text-[var(--cadence-text-muted)] truncate">
                  {data.profile.email || 'Connected Spotify Account'}
                  {data.profile.product ? ` · ${data.profile.product}` : ''}
                </div>
              </div>
            </div>

            <div className="glass-panel p-5 flex items-center gap-4">
              <Disc3 className="w-10 h-10 text-[#1DB954] shrink-0" />
              <div className="min-w-0 flex-1">
                <div className="text-[11px] text-[var(--cadence-text-muted)]">
                  Currently Playing on Spotify
                </div>
                {data.currentlyPlaying?.item ? (
                  <>
                    <div className="text-sm font-semibold truncate">
                      {data.currentlyPlaying.item.name}
                    </div>
                    <div className="text-xs text-[var(--cadence-text-muted)] truncate">
                      {data.currentlyPlaying.item.artists?.map((a) => a.name).join(', ')}
                    </div>
                  </>
                ) : (
                  <div className="text-xs text-[var(--cadence-text-muted)] mt-0.5">
                    No active Spotify playback detected. Start a track in Spotify and click Refresh.
                  </div>
                )}
              </div>
            </div>
          </section>

          <section className="glass-panel p-5 space-y-4">
            <h3 className="font-display text-sm font-semibold">
              Your Spotify Playlists ({data.playlists.length})
            </h3>
            {data.playlists.length === 0 ? (
              <p className="text-xs text-[var(--cadence-text-muted)] py-6 text-center">
                No playlists found on this Spotify account.
              </p>
            ) : (
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {data.playlists.map((pl) => (
                  <div
                    key={pl.id}
                    className="p-3 rounded-xl border border-[var(--cadence-border)] bg-[var(--cadence-surface-muted)]/50 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      {pl.images?.[0]?.url ? (
                        <img
                          src={pl.images[0].url}
                          alt={pl.name}
                          referrerPolicy="no-referrer"
                          className="w-11 h-11 rounded-lg object-cover shrink-0"
                        />
                      ) : (
                        <div className="w-11 h-11 rounded-lg bg-[var(--cadence-surface-solid)] flex items-center justify-center shrink-0">
                          <Music2 className="w-4 h-4" />
                        </div>
                      )}
                      <div className="min-w-0">
                        <div className="text-xs font-semibold truncate">{pl.name}</div>
                        <div className="font-mono-tabular text-[11px] text-[var(--cadence-text-muted)]">
                          {pl.tracks?.total ?? 0} tracks
                        </div>
                      </div>
                    </div>
                    {pl.external_urls?.spotify && (
                      <a
                        href={pl.external_urls.spotify}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Open ${pl.name} in Spotify`}
                        className="p-1.5 rounded-lg border border-[var(--cadence-border)] hover:bg-[var(--cadence-surface-solid)] shrink-0"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}
    </div>
  );
};
