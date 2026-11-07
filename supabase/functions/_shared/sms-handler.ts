import { createClient } from 'npm:@supabase/supabase-js@2';

type Purpose = 'signup' | 'recovery';
const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type', 'Access-Control-Allow-Methods': 'POST, OPTIONS' };
const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });
const hash = async (s: string) => Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(s))), n => n.toString(16).padStart(2, '0')).join('');
const indianPhone = (s: string) => {
  const digits = s.replace(/\D/g, '');
  return /^91[6-9]\d{9}$/.test(digits) ? '+' + digits : /^[6-9]\d{9}$/.test(digits) ? '+91' + digits : null;
};

// Keep the trial closed to an explicit group, with legacy single-phone support.
function testPhones(): Set<string> | null {
  const configured = Deno.env.get('SMS_TEST_PHONES') ?? Deno.env.get('TWILIO_TEST_PHONES') ?? Deno.env.get('TWILIO_TEST_PHONE') ?? '';
  const entries = configured.split(/[\s,;]+/).filter(Boolean);
  const phones = entries.map(indianPhone);
  if (!phones.length || phones.some(phone => !phone)) return null;
  const unique = new Set(phones as string[]);
  return unique.size <= 5 ? unique : null;
}

// No automatic retries: sends can cost credit even if their response is lost.
async function twilio(path: string, body: Record<string, string>) {
  const r = await fetch(`https://verify.twilio.com/v2/Services/${Deno.env.get('TWILIO_VERIFY_SERVICE_SID')}/${path}`, {
    method: 'POST', headers: { Authorization: 'Basic ' + btoa(`${Deno.env.get('TWILIO_ACCOUNT_SID')}:${Deno.env.get('TWILIO_AUTH_TOKEN')}`), 'Content-Type': 'application/x-www-form-urlencoded' },
    body: new URLSearchParams(body), signal: AbortSignal.timeout(20000),
  });
  const data = await r.json();
  if (!r.ok) {
    const code = Number(data.code);
    const message = code === 21608 ? 'Verify this test number in the Twilio console first.' : code === 60200 ? 'Check the mobile number and request a new code.' : code === 60202 ? 'Too many attempts. Request another code.' : code === 20404 ? 'This code has expired. Request a new code.' : code === 60203 || r.status === 429 ? 'Too many codes. Please try again later.' : 'SMS verification is unavailable. Please try again later.';
    throw new Error(message);
  }
  return data;
}

export async function handleSms(req: Request, purpose: Purpose): Promise<Response> {
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });
  if (req.method !== 'POST') return json({ error: 'Use POST.' }, 405);
  const provider = Deno.env.get('SMS_PROVIDER') ?? 'twilio';
  const demo = provider === 'demo' && Deno.env.get('DEMO_SIGNUP_ENABLED') === 'true';
  if (demo && purpose !== 'signup') return json({ error: 'Password reset requires real verification and is unavailable in demo mode. Existing users can still log in.' }, 503);
  if (provider !== 'twilio' && !demo) return json({ error: 'SMS signup is paused while we update verification. Existing users can still log in.' }, 503);
  const allowed = testPhones();
  if (!demo && (!allowed || !Deno.env.get('TWILIO_ACCOUNT_SID') || !Deno.env.get('TWILIO_AUTH_TOKEN') || !Deno.env.get('TWILIO_VERIFY_SERVICE_SID'))) return json({ error: 'SMS verification is not configured yet.' }, 503);
  const permits = (phone: string) => demo || !!allowed?.has(phone);
  try {
    const raw = await req.text();
    if (raw.length > 4096) return json({ error: 'Request is too large.' }, 413);
    const body = JSON.parse(raw);
    const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
    const table = db.from('sms_challenges');
    if (body.action === 'send') {
      let phone: string | null = null, user: string | null = null, reg: string | null = null;
      if (purpose === 'signup') phone = indianPhone(String(body.phone ?? ''));
      else {
        reg = String(body.regNo ?? '').replace(/\s/g, '').toUpperCase();
        if (!/^[A-Z0-9][A-Z0-9/-]{3,29}$/.test(reg) || reg.startsWith('CLUB-')) return json({ error: 'Enter your student registration number.' }, 400);
        const { data, error } = await db.from('profiles').select('id,phone,role').eq('reg_no', reg).maybeSingle();
        if (error) throw new Error('Could not look up password recovery. Try again.');
        if (!data || data.role !== 'student') return json({ error: 'Recovery is not available for this registration number.' }, 400);
        phone = indianPhone(data.phone); user = data.id;
      }
      // Every tester must also be a verified recipient in the Twilio trial console.
      if (!phone) return json({ error: 'Enter a valid Indian mobile number.' }, 400);
      if (!permits(phone)) return json({ error: 'SMS testing is available only for the configured test mobile numbers. Ask the app owner to add your number.' }, 403);
      if (demo) {
        const { data: id, error } = await db.rpc('reserve_demo_signup_challenge', { p_phone: phone });
        if (error) return json({ error: error.code === 'P0001' ? error.message : 'Could not request a demo code.' }, error.code === 'P0001' ? 429 : 500);
        return json({ challengeId: id, mode: 'demo', maskedPhone: '+91 ****** ' + phone.slice(-4), resendAvailableAt: Date.now() + 30000 });
      }
      const { data: id, error } = await db.rpc('reserve_sms_challenge', { p_phone: phone, p_purpose: purpose, p_user: user, p_reg: reg });
      if (error) return json({ error: error.code === 'P0001' ? error.message : 'Could not request a code. Please try again.' }, error.code === 'P0001' ? 429 : 500);
      try {
        const result = await twilio('Verifications', { To: phone, Channel: 'sms' });
        if (result.status !== 'pending' || !/^VE[0-9a-f]{32}$/i.test(result.sid ?? '')) throw new Error('Could not send a verification code.');
        const providerSid = result.sid;
        const { error: saveError, data: saved } = await table.update({ provider_sid: providerSid }).eq('id', id).eq('consumed', false).select('id').maybeSingle();
        if (saveError || !saved) throw new Error('Could not save this verification. Request another code.');
      } catch (e) {
        await table.update({ consumed: true }).eq('id', id);
        throw e;
      }
      return json({ challengeId: id, maskedPhone: '+91 ****** ' + phone.slice(-4), resendAvailableAt: Date.now() + 30000 });
    }
    if (!['verify', 'reset'].includes(body.action) || !/^[0-9a-f-]{36}$/i.test(String(body.challengeId ?? ''))) return json({ error: 'Invalid verification request.' }, 400);
    const { data: row, error } = await table.select('*').eq('id', body.challengeId).eq('purpose', purpose).maybeSingle();
    if (error) throw new Error('Could not read this verification. Try again.');
    if (!row || row.consumed || !permits(row.phone) || (row.sms_provider ?? 'twilio') !== provider || Date.parse(row.expires_at) <= Date.now()) return json({ error: 'This code has expired or was already used. Request a new code.' }, 400);
    if (body.action === 'verify') {
      if (!/^\d{6}$/.test(String(body.code ?? '')) || !row.provider_sid) return json({ error: 'Enter the 6-digit code sent to your mobile.' }, 400);
      if (row.attempts >= 5 || row.token_hash) return json({ error: 'Request a new code to continue.' }, 400);
      const { data: attempt, error: ae } = await table.update({ attempts: row.attempts + 1 }).eq('id', row.id).eq('attempts', row.attempts).is('token_hash', null).eq('consumed', false).select('id').maybeSingle();
      if (ae || !attempt) return json({ error: 'Another verification is in progress. Try again.' }, 409);
      if (demo) {
        if (body.code !== '123456') return json({ error: 'Incorrect demo code. Enter 123456.' }, 400);
      } else {
        const result = await twilio('VerificationCheck', { VerificationSid: row.provider_sid, Code: String(body.code) });
        if (result.status !== 'approved') return json({ error: 'Incorrect OTP. Please try again.' }, 400);
      }
      const token = crypto.randomUUID() + crypto.randomUUID();
      const { data: saved, error: se } = await table.update({ token_hash: await hash(token) }).eq('id', row.id).eq('attempts', row.attempts + 1).is('token_hash', null).eq('consumed', false).select('id').maybeSingle();
      if (se || !saved) return json({ error: 'Verification changed. Request another code.' }, 409);
      return json(purpose === 'signup' ? { challengeId: row.id, verificationToken: token } : { resetToken: token });
    }
    if (purpose !== 'recovery') return json({ error: 'Invalid verification action.' }, 400);
    if (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128) return json({ error: 'Use a password between 8 and 128 characters.' }, 400);
    if (typeof body.resetToken !== 'string' || !row.token_hash || await hash(body.resetToken) !== row.token_hash) return json({ error: 'Verify your OTP first.' }, 403);
    const { data: profile } = await db.from('profiles').select('role,phone,reg_no').eq('id', row.user_id).maybeSingle();
    if (!profile || profile.role !== 'student' || indianPhone(profile.phone) !== row.phone || profile.reg_no !== row.reg_no) return json({ error: 'This recovery is no longer valid.' }, 403);
    const { data: used, error: ue } = await table.update({ consumed: true }).eq('id', row.id).eq('consumed', false).eq('token_hash', row.token_hash).select('id').maybeSingle();
    if (ue || !used) return json({ error: 'This recovery has already been used.' }, 409);
    const { error: resetError } = await db.auth.admin.updateUserById(row.user_id, { password: body.password });
    if (resetError) return json({ error: 'Password was not changed. Request another code and try again.' }, 500);
    return json({ success: true });
  } catch (e) {
    // Do not expose provider responses, destinations, credentials or database errors.
    const safe = e instanceof Error && /^(Verify this test|Check the mobile|Too many|This code has expired|SMS verification is unavailable|Could not (look up|request|send|save|read)|Verification changed)/.test(e.message);
    return json({ error: safe ? e.message : 'Could not complete SMS verification. Please try again.' }, 400);
  }
}
