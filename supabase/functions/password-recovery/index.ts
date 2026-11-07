import { handleSms } from '../_shared/sms-handler.ts';
Deno.serve(req => handleSms(req, 'recovery'));
