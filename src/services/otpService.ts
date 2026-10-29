// OTP proves only that the person holds the phone. It never makes anyone a "verified student".
// No imports on purpose: scripts/selfcheck.ts runs this file with plain Node.

export const OTP_LIMITS = {
  codeLength: 6,
  expiryMs: 5 * 60 * 1000,
  maxSendsPerHour: 3,
  maxWrongAttempts: 5,
  resendDelayMs: 30 * 1000,
} as const;

export type OtpErrorCode =
  | 'too_many_sends'
  | 'resend_too_soon'
  | 'no_code'
  | 'expired'
  | 'too_many_attempts'
  | 'wrong_code'
  | 'not_configured';

export class OtpError extends Error {
  code: OtpErrorCode;
  constructor(code: OtpErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

export interface OtpService {
  /** True when a fixed test code is accepted. The OTP screen shows a notice. */
  readonly isTestMode: boolean;
  send(phone: string): Promise<{ resendAvailableAt: number }>;
  verify(phone: string, code: string): Promise<void>;
}

type State = { sends: number[]; expiresAt: number; wrong: number };

/**
 * Pilot implementation: accepts 123456. Limits are enforced here, in memory, so the
 * UX matches what a real provider will do. Client-side limits are NOT a security
 * control; a real provider must enforce them on the server.
 */
export class DevOtpService implements OtpService {
  readonly isTestMode = true;
  static readonly TEST_CODE = '123456';
  private state = new Map<string, State>();

  private now: () => number;
  constructor(now: () => number = Date.now) {
    this.now = now;
  }

  async send(phone: string) {
    const t = this.now();
    const s = this.state.get(phone) ?? { sends: [], expiresAt: 0, wrong: 0 };
    s.sends = s.sends.filter((x) => t - x < 60 * 60 * 1000);
    const last = s.sends.at(-1);
    if (last !== undefined && t - last < OTP_LIMITS.resendDelayMs) {
      throw new OtpError('resend_too_soon', 'Please wait a few seconds before asking for a new code.');
    }
    if (s.sends.length >= OTP_LIMITS.maxSendsPerHour) {
      throw new OtpError('too_many_sends', 'Too many codes requested. Try again in an hour.');
    }
    s.sends.push(t);
    s.expiresAt = t + OTP_LIMITS.expiryMs;
    s.wrong = 0;
    this.state.set(phone, s);
    return { resendAvailableAt: t + OTP_LIMITS.resendDelayMs };
  }

  async verify(phone: string, code: string) {
    const s = this.state.get(phone);
    if (!s || !s.expiresAt) throw new OtpError('no_code', 'Request a code first.');
    if (s.wrong >= OTP_LIMITS.maxWrongAttempts) {
      throw new OtpError('too_many_attempts', 'Too many wrong attempts. Request a new code.');
    }
    if (this.now() > s.expiresAt) throw new OtpError('expired', 'This code has expired. Request a new code.');
    if (code !== DevOtpService.TEST_CODE) {
      s.wrong += 1;
      const left = OTP_LIMITS.maxWrongAttempts - s.wrong;
      throw new OtpError(
        left > 0 ? 'wrong_code' : 'too_many_attempts',
        left > 0 ? `That code is not correct. ${left} ${left === 1 ? 'attempt' : 'attempts'} left.` : 'Too many wrong attempts. Request a new code.',
      );
    }
    s.expiresAt = 0; // single use
  }
}

/**
 * Real SMS — not implemented. Indian SMS needs DLT registration (sender ID + template)
 * or a gateway (e.g. MSG91, Twilio Verify). Plan: a Supabase Edge Function that generates
 * the code, stores a hash with expiry, sends via the gateway, and enforces every limit in
 * OTP_LIMITS server-side. This class would then just call that function.
 */
export class SmsOtpService implements OtpService {
  readonly isTestMode = false;
  async send(): Promise<{ resendAvailableAt: number }> {
    throw new OtpError('not_configured', 'SMS codes are not available yet.');
  }
  async verify(): Promise<void> {
    throw new OtpError('not_configured', 'SMS codes are not available yet.');
  }
}

export const otpService: OtpService = new DevOtpService();
