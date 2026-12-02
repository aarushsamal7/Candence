import 'dotenv/config';
import express, { Request, Response } from 'express';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  diagnoseSpotifyCredentials,
  normalizeOAuthCredential,
} from './src/utils/spotifyValidation.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;

function parseCookies(header: string | undefined): Record<string, string> {
  if (!header) return {};
  const out: Record<string, string> = {};
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const val = part.slice(idx + 1).trim();
    if (key) {
      try {
        out[key] = decodeURIComponent(val);
      } catch {
        out[key] = val;
      }
    }
  }
  return out;
}

function getAppBaseUrl(req: Request): string {
  const envUrl = process.env.APP_URL?.trim();
  if (envUrl && envUrl !== 'MY_APP_URL') {
    return envUrl.replace(/\/+$/, '');
  }
  const proto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
  const host = (req.headers['x-forwarded-host'] as string) || req.get('host') || `localhost:${PORT}`;
  return `${proto}://${host}`.replace(/\/+$/, '');
}

function setCrossSiteCookie(res: Response, name: string, value: string, maxAgeMs: number) {
  res.cookie(name, value, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    maxAge: maxAgeMs,
    path: '/',
  });
}

function clearCrossSiteCookie(res: Response, name: string) {
  res.clearCookie(name, {
    httpOnly: true,
    secure: true,
    sameSite: 'none',
    path: '/',
  });
}

async function refreshSpotifyToken(refreshToken: string, clientId: string, clientSecret: string) {
  const body = new URLSearchParams({
    grant_type: 'refresh_token',
    refresh_token: refreshToken,
  });
  const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');
  const resp = await fetch('https://accounts.spotify.com/api/token', {
    method: 'POST',
    headers: {
      Authorization: `Basic ${basic}`,
      'Content-Type': 'application/x-www-form-urlencoded',
    },
    body: body.toString(),
  });
  if (!resp.ok) return null;
  return (await resp.json()) as {
    access_token: string;
    expires_in: number;
    refresh_token?: string;
  };
}

async function startServer() {
  const app = express();
  app.use(express.json());

  // Spotify OAuth Status
  app.get('/api/spotify/status', (req, res) => {
    const diag = diagnoseSpotifyCredentials(
      process.env.SPOTIFY_CLIENT_ID,
      process.env.SPOTIFY_CLIENT_SECRET
    );
    const cookies = parseCookies(req.headers.cookie);
    const connected = Boolean(cookies.spotify_access || cookies.spotify_refresh);
    res.json({
      configured: diag.configured,
      connected,
      clientIdLength: diag.clientIdLength,
      reason: diag.reason,
      redirectUri: `${getAppBaseUrl(req)}/auth/spotify/callback`,
    });
  });

  // Spotify OAuth Auth URL
  app.get('/api/spotify/auth-url', (req, res) => {
    const diag = diagnoseSpotifyCredentials(
      process.env.SPOTIFY_CLIENT_ID,
      process.env.SPOTIFY_CLIENT_SECRET
    );
    if (!diag.configured) {
      res.status(400).json({ error: diag.reason || 'Spotify OAuth credentials are invalid.' });
      return;
    }
    const clientId = normalizeOAuthCredential(process.env.SPOTIFY_CLIENT_ID);

    const baseUrl = getAppBaseUrl(req);
    const redirectUri = `${baseUrl}/auth/spotify/callback`;
    const state = crypto.randomBytes(16).toString('hex');
    setCrossSiteCookie(res, 'spotify_oauth_state', state, 10 * 60 * 1000);

    const scopes = [
      'user-read-private',
      'user-read-email',
      'playlist-read-private',
      'user-read-playback-state',
      'user-read-currently-playing',
    ].join(' ');

    const params = new URLSearchParams({
      response_type: 'code',
      client_id: clientId,
      scope: scopes,
      redirect_uri: redirectUri,
      state,
      show_dialog: 'true',
    });

    res.json({
      url: `https://accounts.spotify.com/authorize?${params.toString()}`,
      redirectUri,
    });
  });

  // Spotify OAuth Callback (handle optional trailing slash)
  app.get(['/auth/spotify/callback', '/auth/spotify/callback/'], async (req, res) => {
    const code = typeof req.query.code === 'string' ? req.query.code : '';
    const state = typeof req.query.state === 'string' ? req.query.state : '';
    const oauthError = typeof req.query.error === 'string' ? req.query.error : '';

    const renderPopupResult = (payload: { type: string; error?: string }) => {
      const safeJson = JSON.stringify(payload);
      res.setHeader('Content-Type', 'text/html; charset=utf-8');
      res.send(`<!doctype html>
<html>
  <head><title>Spotify Connection</title></head>
  <body style="font-family: system-ui, sans-serif; display:flex; align-items:center; justify-content:center; height:100vh; margin:0; background:#0b0f19; color:#f8fafc;">
    <div style="text-align:center; max-width:340px; padding:24px;">
      <p style="font-size:14px;">${
        payload.type === 'SPOTIFY_AUTH_SUCCESS'
          ? 'Spotify connected. Returning to Cadence...'
          : 'Could not complete Spotify sign-in. You may close this window.'
      }</p>
      <script>
        try {
          if (window.opener) {
            window.opener.postMessage(${safeJson}, '*');
          }
        } catch (e) {}
        setTimeout(function() { window.close(); }, 300);
      </script>
    </div>
  </body>
</html>`);
    };

    if (oauthError) {
      renderPopupResult({ type: 'SPOTIFY_AUTH_ERROR', error: oauthError });
      return;
    }

    const cookies = parseCookies(req.headers.cookie);
    if (!code || !state || cookies.spotify_oauth_state !== state) {
      renderPopupResult({ type: 'SPOTIFY_AUTH_ERROR', error: 'Invalid or expired OAuth state.' });
      return;
    }

    const clientId = normalizeOAuthCredential(process.env.SPOTIFY_CLIENT_ID);
    const clientSecret = normalizeOAuthCredential(process.env.SPOTIFY_CLIENT_SECRET);
    if (!clientId || !clientSecret) {
      renderPopupResult({ type: 'SPOTIFY_AUTH_ERROR', error: 'Spotify credentials missing on server.' });
      return;
    }

    const redirectUri = `${getAppBaseUrl(req)}/auth/spotify/callback`;
    const basic = Buffer.from(`${clientId}:${clientSecret}`).toString('base64');

    try {
      const tokenResp = await fetch('https://accounts.spotify.com/api/token', {
        method: 'POST',
        headers: {
          Authorization: `Basic ${basic}`,
          'Content-Type': 'application/x-www-form-urlencoded',
        },
        body: new URLSearchParams({
          grant_type: 'authorization_code',
          code,
          redirect_uri: redirectUri,
        }).toString(),
      });

      if (!tokenResp.ok) {
        renderPopupResult({ type: 'SPOTIFY_AUTH_ERROR', error: 'Token exchange failed.' });
        return;
      }

      const tokenData = (await tokenResp.json()) as {
        access_token: string;
        refresh_token?: string;
        expires_in: number;
      };

      setCrossSiteCookie(res, 'spotify_access', tokenData.access_token, tokenData.expires_in * 1000);
      if (tokenData.refresh_token) {
        setCrossSiteCookie(res, 'spotify_refresh', tokenData.refresh_token, 30 * 24 * 3600 * 1000);
      }
      clearCrossSiteCookie(res, 'spotify_oauth_state');

      renderPopupResult({ type: 'SPOTIFY_AUTH_SUCCESS' });
    } catch {
      renderPopupResult({ type: 'SPOTIFY_AUTH_ERROR', error: 'Network error exchanging Spotify token.' });
    }
  });

  // Spotify Profile + Playlists + Current Track Proxy
  app.get('/api/spotify/data', async (req, res) => {
    const cookies = parseCookies(req.headers.cookie);
    let accessToken = cookies.spotify_access;
    const refreshToken = cookies.spotify_refresh;
    const clientId = normalizeOAuthCredential(process.env.SPOTIFY_CLIENT_ID);
    const clientSecret = normalizeOAuthCredential(process.env.SPOTIFY_CLIENT_SECRET);

    if (!accessToken && refreshToken && clientId && clientSecret) {
      const refreshed = await refreshSpotifyToken(refreshToken, clientId, clientSecret);
      if (refreshed) {
        accessToken = refreshed.access_token;
        setCrossSiteCookie(res, 'spotify_access', refreshed.access_token, refreshed.expires_in * 1000);
        if (refreshed.refresh_token) {
          setCrossSiteCookie(res, 'spotify_refresh', refreshed.refresh_token, 30 * 24 * 3600 * 1000);
        }
      }
    }

    if (!accessToken) {
      res.status(401).json({ error: 'Not connected to Spotify' });
      return;
    }

    const fetchWithToken = async (url: string, token: string) =>
      fetch(url, { headers: { Authorization: `Bearer ${token}` } });

    try {
      let meResp = await fetchWithToken('https://api.spotify.com/v1/me', accessToken);
      if (meResp.status === 401 && refreshToken && clientId && clientSecret) {
        const refreshed = await refreshSpotifyToken(refreshToken, clientId, clientSecret);
        if (refreshed) {
          accessToken = refreshed.access_token;
          setCrossSiteCookie(res, 'spotify_access', refreshed.access_token, refreshed.expires_in * 1000);
          meResp = await fetchWithToken('https://api.spotify.com/v1/me', accessToken);
        }
      }

      if (!meResp.ok) {
        res.status(meResp.status).json({ error: 'Failed to load Spotify profile.' });
        return;
      }

      const [me, playlistsResp, currentResp] = await Promise.all([
        meResp.json(),
        fetchWithToken('https://api.spotify.com/v1/me/playlists?limit=12', accessToken),
        fetchWithToken('https://api.spotify.com/v1/me/player/currently-playing', accessToken),
      ]);

      const playlistsData = playlistsResp.ok ? await playlistsResp.json() : { items: [] };
      let currentlyPlaying = null;
      if (currentResp.status === 200) {
        currentlyPlaying = await currentResp.json();
      }

      res.json({
        profile: me,
        playlists: playlistsData.items ?? [],
        currentlyPlaying,
      });
    } catch {
      res.status(500).json({ error: 'Spotify API request failed.' });
    }
  });

  app.post('/api/spotify/disconnect', (_req, res) => {
    clearCrossSiteCookie(res, 'spotify_access');
    clearCrossSiteCookie(res, 'spotify_refresh');
    clearCrossSiteCookie(res, 'spotify_oauth_state');
    res.json({ disconnected: true });
  });

  // Vite middleware in dev, static dist/ in production
  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/') || req.path.startsWith('/auth/')) {
        next();
        return;
      }
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build not found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Cadence server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
