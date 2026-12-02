export function normalizeOAuthCredential(raw: string | undefined): string {
  if (!raw) return '';
  return raw.trim().replace(/^["']+|["']+$/g, '').trim();
}

export function isValidSpotifyHexCredential(raw: string | undefined): boolean {
  const cleaned = normalizeOAuthCredential(raw);
  return /^[a-f0-9]{32}$/i.test(cleaned);
}

export function diagnoseSpotifyCredentials(
  rawClientId: string | undefined,
  rawClientSecret: string | undefined
): {
  configured: boolean;
  clientIdLength: number;
  clientSecretLength: number;
  reason: string | null;
} {
  const clientId = normalizeOAuthCredential(rawClientId);
  const clientSecret = normalizeOAuthCredential(rawClientSecret);

  if (!clientId || clientId === 'MY_SPOTIFY_CLIENT_ID') {
    return {
      configured: false,
      clientIdLength: 0,
      clientSecretLength: clientSecret.length,
      reason: 'SPOTIFY_CLIENT_ID is not set in AI Studio Secrets.',
    };
  }
  if (!isValidSpotifyHexCredential(clientId)) {
    return {
      configured: false,
      clientIdLength: clientId.length,
      clientSecretLength: clientSecret.length,
      reason: `SPOTIFY_CLIENT_ID is invalid (${clientId.length} chars). Spotify App Client IDs must be 32 hexadecimal characters from developer.spotify.com/dashboard.`,
    };
  }
  if (!clientSecret || clientSecret === 'MY_SPOTIFY_CLIENT_SECRET') {
    return {
      configured: false,
      clientIdLength: clientId.length,
      clientSecretLength: 0,
      reason: 'SPOTIFY_CLIENT_SECRET is not set in AI Studio Secrets.',
    };
  }
  if (!isValidSpotifyHexCredential(clientSecret)) {
    return {
      configured: false,
      clientIdLength: clientId.length,
      clientSecretLength: clientSecret.length,
      reason: `SPOTIFY_CLIENT_SECRET is invalid (${clientSecret.length} chars). Spotify App Client Secrets must be 32 hexadecimal characters.`,
    };
  }
  return {
    configured: true,
    clientIdLength: clientId.length,
    clientSecretLength: clientSecret.length,
    reason: null,
  };
}
