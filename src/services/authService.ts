import { regNoToEmail } from '@/features/auth/validation';
import { supabase } from '@/lib/supabase';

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
  if (m.includes('invalid login credentials')) return new AuthError('credentials', 'Registration number or password is incorrect.');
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
  // With "Confirm email" turned on in Supabase no session is returned (see README).
  return { signedIn: !!data.session };
}

export async function signIn(regNo: string, password: string) {
  const { error } = await supabase.auth.signInWithPassword({ email: regNoToEmail(regNo), password });
  if (error) throw toAuthError(error.message);
}

export async function signOut() {
  await supabase.auth.signOut();
}

export async function changePassword(newPassword: string) {
  const { error } = await supabase.auth.updateUser({ password: newPassword });
  if (error) throw toAuthError(error.message);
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
    .order('name');
  return data ?? [];
}
