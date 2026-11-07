// Pure functions only (no imports) so scripts/selfcheck.ts can run them with plain Node.

export const SYNTHETIC_EMAIL_DOMAIN = 'students.campusconnect.invalid';

// The shared team (admin) account logs in on the website with this username instead of a
// registration number. Its password is set in the Supabase dashboard and is never in the code.
export const TEAM_USERNAME = 'SGT@CC';
export const TEAM_EMAIL = 'team@admin.campusconnect.invalid';

// Each club has one login, like alankar@club, made by scripts/club-accounts.ts and handed to the
// president. "@" never appears in a registration number, so the two cannot collide.
// IDs are shown and written in lower case everywhere. Login still accepts any case.
export const CLUB_EMAIL_DOMAIN = 'clubs.campusconnect.invalid';
export const isClubLogin = (id: string) => /^[a-z0-9-]{2,30}@club$/i.test(id);
export const isClubEmail = (email: string | undefined) => !!email?.endsWith(`@${CLUB_EMAIL_DOMAIN}`);
export const clubLoginId = (clubName: string) =>
  `${clubName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 24)}@club`;
export const clubLoginToEmail = (id: string) => `${normalizeRegNo(id).slice(0, -5).toLowerCase()}@${CLUB_EMAIL_DOMAIN}`;
export const clubEmailToLogin = (email: string) => `${email.split('@')[0].toLowerCase()}@club`;

/** The login ID behind the internal email (used after a session is restored). */
export function emailToLoginId(email: string): string {
  if (email === TEAM_EMAIL) return TEAM_USERNAME;
  if (isClubEmail(email)) return clubEmailToLogin(email);
  // Registration numbers are stored in lower case with "/" replaced by "_".
  return email.split('@')[0].replace(/_/g, '/').toUpperCase();
}

export function normalizeRegNo(input: string): string {
  return input.replace(/\s+/g, '').toUpperCase();
}

export function validateRegNo(regNo: string): string | null {
  if (!regNo) return 'Enter your registration number.';
  if (regNo.startsWith('CLUB-')) return 'Enter your own registration number.';
  if (!/^[A-Z0-9][A-Z0-9/-]{3,29}$/.test(regNo)) {
    return 'Use letters and numbers only (hyphen and slash are allowed).';
  }
  return null;
}

// Supabase Auth needs an email; students never see this. "/" is not valid in an
// email local part, and "_" is not allowed in reg numbers, so the mapping is collision-free.
export function regNoToEmail(regNo: string): string {
  if (normalizeRegNo(regNo) === TEAM_USERNAME) return TEAM_EMAIL;
  if (isClubLogin(normalizeRegNo(regNo))) return clubLoginToEmail(regNo);
  return `${normalizeRegNo(regNo).toLowerCase().replace(/\//g, '_')}@${SYNTHETIC_EMAIL_DOMAIN}`;
}

export function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) return digits.slice(2);
  if (digits.length === 11 && digits.startsWith('0')) return digits.slice(1);
  return digits;
}

export function validatePhone(phone: string): string | null {
  if (!phone) return 'Enter your mobile number.';
  if (!/^[6-9]\d{9}$/.test(phone)) return 'Enter a valid 10-digit Indian mobile number.';
  return null;
}

export function maskPhone(phone: string): string {
  return `+91 ****** ${phone.slice(-4)}`;
}

export function validateName(name: string): string | null {
  const n = name.trim();
  if (n.length < 2) return 'Enter your full name.';
  if (n.length > 80) return 'Name is too long.';
  return null;
}

export type Strength = 'too_short' | 'weak' | 'fair' | 'strong';

export function passwordStrength(p: string): Strength {
  if (p.length < 8) return 'too_short';
  const classes = [/[a-z]/, /[A-Z]/, /\d/, /[^A-Za-z0-9]/].filter((r) => r.test(p)).length;
  if (classes >= 3 && p.length >= 10) return 'strong';
  if (classes >= 2) return 'fair';
  return 'weak';
}

export const strengthHint: Record<Strength, string> = {
  too_short: 'Use at least 8 characters.',
  weak: 'Weak. Add numbers, capital letters or symbols.',
  fair: 'Fair. A longer password is stronger.',
  strong: 'Strong password.',
};

export function validatePassword(p: string): string | null {
  return p.length < 8 ? 'Password must be at least 8 characters.' : null;
}

export function firstName(fullName: string): string {
  return fullName.trim().split(/\s+/)[0] ?? '';
}
