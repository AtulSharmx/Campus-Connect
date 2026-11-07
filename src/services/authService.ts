import { normalizeRegNo, regNoToEmail } from '@/features/auth/validation';
import { readSeen, setReturning } from '@/features/auth/welcomeBack';
import { supabase } from '@/lib/supabase';
import { clearSignupSms, signupSmsProof } from './smsOtpService';

export type SignupDetails = {
  fullName: string;
  regNo: string;
  course: string;
  year: number;
  blockPlaceId: string | null;
  phone: string;
  password: string;
};

// Held in memory only between the signup form and the OTP screen. Never persisted.
let pendingSignup: SignupDetails | null = null;
export const setPendingSignup = (d: SignupDetails | null) => { pendingSignup = d; };
export const getPendingSignup = () => pendingSignup;

export type AuthErrorCode = 'exists' | 'credentials' | 'network' | 'rate_limit' | 'unknown';

export class AuthError extends Error {
  code: AuthErrorCode;
  constructor(code: AuthErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

// Supabase / Postgres messages are not shown to students; map them to plain English.
function toAuthError(message: string): AuthError {
  const m = message.toLowerCase();
  if (m.includes('already registered') || m.includes('duplicate key') || m.includes('already exists')) {
    return new AuthError('exists', 'An account with this registration number already exists.');
  }
  if (m.includes('invalid login credentials')) return new AuthError('credentials', 'Login ID or password is incorrect.');
  if (m.includes('network') || m.includes('fetch')) {
    return new AuthError('network', 'Could not reach the server. Check your internet connection and try again.');
  }
  if (m.includes('rate limit') || m.includes('too many')) return new AuthError('rate_limit', 'Too many attempts. Please wait a minute and try again.');
  return new AuthError('unknown', 'Something went wrong. Please try again.');
}

export async function signUp(d: SignupDetails): Promise<{ signedIn: boolean }> {
  const { data, error } = await supabase.auth.signUp({
    email: regNoToEmail(d.regNo),
    password: d.password,
    options: {
      data: {
        ...signupSmsProof(d.phone),
        full_name: d.fullName.trim(),
        reg_no: d.regNo,
        course: d.course,
        year: d.year,
        block_place_id: d.blockPlaceId ?? '',
        phone: d.phone,
      },
    },
  });
  if (error) throw toAuthError(error.message);
  clearSignupSms(d.phone);
  // With "Confirm email" turned on in Supabase no session is returned (see README).
  return { signedIn: !!data.session };
}

export async function signIn(regNo: string, password: string) {
  const loginId = normalizeRegNo(regNo);
  // Read before the password check, but only Home can see it, and only after a successful login.
  const seen = await readSeen(loginId).catch(() => false);
  setReturning(seen);
  const { data, error } = await supabase.auth.signInWithPassword({ email: regNoToEmail(regNo), password });
  if (error) {
    setReturning(false);
    throw toAuthError(error.message);
  }
  // Home records the first completed visit, so a club that stops at setup does not count yet.
  return data.user;
}

export async function signOut() {
  // Best effort: do not trap an offline user on the logout screen.
  const { disablePhonePush } = await import('./pushNotifications');
  await Promise.race([disablePhonePush().catch(() => undefined), new Promise(resolve => setTimeout(resolve, 5000))]);
  // Local only: the team shares one account, so one member logging out must not log out the rest.
  await supabase.auth.signOut({ scope: 'local' });
}

export async function changePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw toAuthError(error.message);
}

/** First login of a club account: the president's details and a new password replace the team's one. */
// Safe to retry: a password already set on an earlier try, or a profile already made, counts as done.
// The password goes first so the team's temporary one never stays valid on a working club account.
export async function setupClubAccount(d: { fullName: string; course: string; year: number; phone: string; password: string }) {
  const pw = await supabase.auth.updateUser({ password: d.password });
  if (pw.error && !/same_password|different from the old/i.test(pw.error.message)) throw toAuthError(pw.error.message);
  const { error } = await supabase.rpc('setup_club_account', {
    p_full_name: d.fullName.trim(), p_course: d.course, p_year: d.year, p_phone: d.phone,
  });
  if (error && !/already set up/i.test(error.message)) throw toAuthError(error.message);
}

/** Name, course and year are the only fields a student can change (database column grants). */
export async function updateProfile(id: string, fields: { full_name: string; course: string; year: number }) {
  const { error } = await supabase.from('profiles').update(fields).eq('id', id);
  if (error) throw new Error(error.message);
}

/** Published places for the optional block picker on signup (readable without login). */
export async function listSignupBlocks() {
  const { data } = await supabase
    .from('places')
    .select('id, name, block')
    .eq('is_published', true)
    .eq('category', 'Blocks')
    .order('name');
  if (!data) return [];
  return ['A', 'B', 'C', 'D', 'E'].flatMap((block) => {
    const place = data.find((p) => p.block?.trim().toUpperCase() === block);
    return place ? [{ ...place, name: `Block ${block}` }] : [];
  });
}
