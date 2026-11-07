import { emailToLoginId, normalizeRegNo } from '@/features/auth/validation';
import { secureStorage } from '@/lib/secureStorage';

// "Have you logged in with this ID before?" is stored on the phone, keyed by the login ID.
// It is read before the password check, so the answer is ready before Home can open.
let returning = false;

const seenKey = (loginId: string) => `login.seen.${normalizeRegNo(loginId)}`;

export async function readSeen(loginId: string): Promise<boolean> {
  return !!(await secureStorage.getItem(seenKey(loginId)));
}

/** Remember the answer for the Home screen. Cleared again if the password is wrong. */
export function setReturning(seen: boolean) {
  returning = seen;
}

/** Read by Home on the frame it opens; it stays true until Home has shown it once. */
export function takeReturning(): boolean {
  return returning;
}

export function clearReturning() {
  returning = false;
}

/** First successful login with an ID: record it so the next login is a returning one. */
export async function markLoginSeen(loginId: string) {
  if (!(await readSeen(loginId))) await secureStorage.setItem(seenKey(loginId), '1');
}

/** The login ID behind a signed-in session (registration number, club ID or the team username). */
export const loginIdForSession = (email: string | undefined) => (email ? emailToLoginId(email) : '');
