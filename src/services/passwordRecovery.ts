import { supabase } from '@/lib/supabase';

type RecoveryResult = { challengeId: string; maskedPhone: string; resendAvailableAt: number; resetToken?: string };
export async function passwordRecovery(body: Record<string, string>): Promise<RecoveryResult> {
  const { data, error } = await supabase.functions.invoke('password-recovery', { body });
  if (error) {
    const detail = await error.context?.json?.().catch(() => null);
    throw new Error(detail?.error ?? 'Could not reach password recovery. Please try again.');
  }
  if (data?.error) throw new Error(data.error);
  return data;
}
