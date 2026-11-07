import { createClient } from 'npm:@supabase/supabase-js@2';

type Job = { id: string; device_id: string; user_id: string; token: string; title: string; body: string; kind: string; reference_id: string; attempts: number };
const respond = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

// Only the database webhook/cron holds this random worker key. Never expose it to a client.
export async function dispatch(req: Request): Promise<Response> {
  const secret = Deno.env.get('PUSH_WORKER_KEY');
  if (!secret || secret.length < 32 || req.headers.get('x-push-key') !== secret) return respond({ error: 'Unauthorized' }, 401);
  if (req.method !== 'POST') return respond({ error: 'Use POST' }, 405);
  const db = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, { auth: { persistSession: false } });
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json' };
  if (Deno.env.get('EXPO_PUSH_ACCESS_TOKEN')) headers.Authorization = `Bearer ${Deno.env.get('EXPO_PUSH_ACCESS_TOKEN')}`;
  const expo = async (path: string, body: unknown) => {
    const r = await fetch('https://exp.host/--/api/v2/push/' + path, { method: 'POST', headers, body: JSON.stringify(body), signal: AbortSignal.timeout(20000) });
    if (!r.ok) throw new Error(`ExpoHttp${r.status}`);
    return r.json();
  };
  let submitted = 0;
  try {
    for (let batch = 0; batch < 3; batch++) {
      const { data, error } = await db.rpc('claim_push_jobs');
      if (error) throw new Error('Queue unavailable');
      const jobs = (data ?? []) as Job[];
      if (!jobs.length) break;
      let tickets;
      try {
        const response = await expo('send', jobs.map(j => ({ to: j.token, title: j.title, body: j.body,
          sound: 'default', priority: 'high', ttl: 3600, channelId: 'campus-updates',
          data: { kind: j.kind, id: j.reference_id, userId: j.user_id, deliveryId: j.id } })));
        if (!Array.isArray(response.data) || response.data.length !== jobs.length) throw new Error('InvalidExpoTickets');
        tickets = response.data;
      } catch {
        for (const j of jobs) await db.from('push_outbox').update({ status: 'queued', available_at: new Date(Date.now() + Math.min(900000, 30000 * 2 ** j.attempts)).toISOString(), last_error: 'Provider unavailable' }).eq('id', j.id).eq('attempts', j.attempts);
        break;
      }
      for (let i = 0; i < jobs.length; i++) {
        const j = jobs[i], t = tickets[i];
        if (t.status === 'ok' && typeof t.id === 'string') {
          await db.from('push_outbox').update({ status: 'ticketed', ticket_id: t.id, receipt_at: new Date(Date.now() + 15 * 60000).toISOString(), last_error: null }).eq('id', j.id).eq('attempts', j.attempts);
          submitted++;
        } else {
          const code = t.details?.error;
          if (code === 'DeviceNotRegistered') await db.from('push_devices').update({ enabled: false }).eq('id', j.device_id).eq('user_id', j.user_id);
          const retry = code === 'MessageRateExceeded';
          await db.from('push_outbox').update({ status: retry ? 'queued' : 'failed', available_at: new Date(Date.now() + 60000).toISOString(), last_error: ['DeviceNotRegistered', 'MessageRateExceeded', 'MessageTooBig', 'InvalidCredentials', 'MismatchSenderId'].includes(code) ? code : 'Provider rejected notification' }).eq('id', j.id).eq('attempts', j.attempts);
        }
      }
    }
    const { data: pending } = await db.from('push_outbox').select('id,device_id,user_id,ticket_id,created_at').eq('status', 'ticketed').lte('receipt_at', new Date().toISOString()).limit(100);
    if (pending?.length) {
      const result = await expo('getReceipts', { ids: pending.map(j => j.ticket_id) });
      for (const j of pending) {
        const receipt = result.data?.[j.ticket_id];
        if (!receipt) {
          await db.from('push_outbox').update(Date.now() - Date.parse(j.created_at) > 23 * 3600000 ? { status: 'failed', last_error: 'Receipt unavailable' } : { receipt_at: new Date(Date.now() + 15 * 60000).toISOString() }).eq('id', j.id);
          continue;
        }
        const code = receipt.details?.error;
        if (code === 'DeviceNotRegistered') await db.from('push_devices').update({ enabled: false }).eq('id', j.device_id).eq('user_id', j.user_id);
        await db.from('push_outbox').update({ status: receipt.status === 'ok' ? 'provider_accepted' : 'failed', last_error: receipt.status === 'ok' ? null : (['DeviceNotRegistered', 'InvalidCredentials', 'MismatchSenderId', 'MessageTooBig'].includes(code) ? code : 'Push provider delivery failed') }).eq('id', j.id);
      }
    }
    return respond({ submitted }); // Tickets/receipts do not establish handset delivery.
  } catch { return respond({ error: 'Push dispatch unavailable' }, 503); }
}

Deno.serve(dispatch);
