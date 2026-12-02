export function formatFirebaseAuthError(err: unknown): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  const code = (err as { code?: string } | null)?.code || '';
  const combined = `${code} ${raw}`.toLowerCase();

  if (combined.includes('auth/popup-blocked')) {
    return 'Google sign-in popup was blocked by your browser. Please allow popups for this site and try again.';
  }
  if (combined.includes('auth/popup-closed-by-user')) {
    return 'Sign-in popup was closed before completing. Click "Sign In with Google" again to finish signing in.';
  }
  if (combined.includes('auth/cancelled-popup-request')) {
    return 'Another sign-in popup was already open. Please complete or close the existing popup and try again.';
  }
  if (combined.includes('auth/unauthorized-domain')) {
    return 'This app domain is not authorized for Google Sign-In in Firebase Authentication settings.';
  }
  if (combined.includes('auth/operation-not-supported-in-this-environment')) {
    return 'Browser storage or third-party cookies are restricted in this embedded frame. Open the app in a new tab or enable cookies, then try again.';
  }
  if (combined.includes('auth/network-request-failed')) {
    return 'Network error contacting Firebase Authentication. Check your internet connection and retry.';
  }
  if (combined.includes('auth/operation-not-allowed')) {
    return 'Google Sign-In provider is not enabled in the Firebase project.';
  }
  return raw || 'Unable to sign in with Google.';
}

export function formatFirestoreActionError(err: unknown, fallback = 'Firestore request failed.'): string {
  const raw = err instanceof Error ? err.message : String(err || '');
  let extracted = raw;

  try {
    const parsed = JSON.parse(raw) as { error?: string };
    if (parsed && typeof parsed.error === 'string' && parsed.error.trim()) {
      extracted = parsed.error;
    }
  } catch {
    // Not JSON-encoded FirestoreErrorInfo
  }

  const lower = extracted.toLowerCase();
  if (lower.includes('quota exceeded')) {
    return 'Firestore daily free-tier quota has been reached. Quota resets tomorrow.';
  }
  if (lower.includes('client is offline') || lower.includes('unavailable')) {
    return 'Unable to reach Cloud Firestore right now. Check your network connection and try again.';
  }
  if (lower.includes('permission_denied') || lower.includes('missing or insufficient permissions')) {
    return 'Permission denied by Firestore security rules. Make sure you are signed in with a verified Google account and are a member of this group.';
  }
  return extracted || fallback;
}

export function normalizeClockTime(raw: string | undefined, fallback = '16:00'): string {
  const trimmed = (raw || '').trim();
  const match = trimmed.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return fallback;
  const hh = Number(match[1]);
  const mm = Number(match[2]);
  if (Number.isNaN(hh) || Number.isNaN(mm) || hh < 0 || hh > 23 || mm < 0 || mm > 59) {
    return fallback;
  }
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function normalizeDateKey(raw: string | undefined, fallback: string): string {
  const trimmed = (raw || '').trim();
  return /^\d{4}-\d{2}-\d{2}$/.test(trimmed) ? trimmed : fallback;
}

export function normalizeInviteCode(raw: string): string {
  return raw.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
}

export function isValidInviteCodeFormat(code: string): boolean {
  return /^[A-Z0-9]{6,12}$/.test(code);
}
