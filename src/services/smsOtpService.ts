import { supabase } from '@/lib/supabase';
import { OtpError, type OtpService } from './otpService';

type Proof = { _sms_challenge_id: string; _sms_token: string };
const challenges = new Map<string, string>();
const proofs = new Map<string, Proof>();
let demoMode = false;

async function invoke(body: Record<string, string>) {
  const { data, error } = await supabase.functions.invoke('sms-verification', { body });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new OtpError('not_configured', detail?.error ?? 'Could not reach SMS verification. Check your connection and try again.');
  }
  if (data?.error) throw new OtpError('wrong_code', data.error);
  return data;
}

export const otpService: OtpService = {
  get isTestMode() { return demoMode; },
  async send(phone) {
    proofs.delete(phone);
    const result = await invoke({ action: 'send', phone });
    demoMode = result?.mode === 'demo';
    if (!result?.challengeId || !Number.isFinite(result.resendAvailableAt)) throw new OtpError('no_code', 'Could not request a code. Please try again.');
    challenges.set(phone, result.challengeId);
    return { resendAvailableAt: result.resendAvailableAt };
  },
  async verify(phone, code) {
    if (proofs.has(phone)) return; // Retry a failed signup without spending another SMS.
    const challengeId = challenges.get(phone);
    if (!challengeId) throw new OtpError('no_code', 'Request a code first.');
    const result = await invoke({ action: 'verify', challengeId, code });
    if (typeof result?.verificationToken !== 'string' || result.verificationToken.length !== 72) throw new OtpError('wrong_code', 'Could not verify this code. Please try again.');
    proofs.set(phone, { _sms_challenge_id: challengeId, _sms_token: result.verificationToken });
  },
};

// The database atomically consumes this server-issued proof on auth user creation.
// Kept in memory only; never in storage, logs or the saved user metadata.
export function signupSmsProof(phone: string): Proof {
  const proof = proofs.get(phone);
  if (!proof) throw new OtpError('no_code', 'Verify the code sent to your mobile before signing up.');
  return proof;
}
export function clearSignupSms(phone: string) { challenges.delete(phone); proofs.delete(phone); }
