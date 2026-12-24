const MESSAGES: Record<string, string> = {
  google_not_configured:
    'Google sign-in is not set up on this server yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET on the server, then try again.',
  google_cancelled: 'Google sign-in was cancelled. You can try again at any time.',
  google_state: 'Google sign-in expired before it finished. Please try again.',
  google_rate_limited: 'Too many sign-in attempts. Wait a few minutes and try again.',
  google_account_conflict: 'This email is already linked to a different Google account. Sign in with the Google account you used before.',
  google_failed: 'Google sign-in failed. Please try again.'
};

/** Convert a safe error code from the login URL into a short message. */
export function authErrorMessage(code: unknown): string | null {
  if (typeof code !== 'string' || !code) return null;
  return MESSAGES[code] ?? 'Sign-in failed. Please try again.';
}
