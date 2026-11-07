// Run: npm run check   (plain Node, no test framework)
import assert from 'node:assert/strict';

import { DevOtpService, OTP_LIMITS } from '../src/services/otpService.ts';
import {
  clubEmailToLogin, clubLoginId, emailToLoginId, isClubEmail, isClubLogin,
  maskPhone, normalizePhone, normalizeRegNo, passwordStrength, regNoToEmail, validatePhone, validateRegNo,
} from '../src/features/auth/validation.ts';
import { addDays, greeting, relativeDay, shortDate, timeAgo, todayIST } from '../src/lib/dates.ts';
import { PROGRAMMES, yearLabel, yearOptionsFor } from '../src/features/auth/options.ts';
import { detectLang, isDistress, isGreeting, isSmallTalk, personalize, pickOne, REPLIES, scrub, stripName } from '../src/features/ask/askText.ts';
import { cleanHistory, isDistress as serverDistress, pickTone, scrub as serverScrub, TONES } from '../supabase/functions/ask/prompts.ts';
import { closesLabel, percent, validatePoll } from '../src/features/polls/pollRules.ts';
import { isHolidayNotice, noticeDateRange, noticeTitle } from '../src/features/notices/presentation.ts';
import { placeGroup, placeMatches } from '../src/features/places/directory.ts';

assert.equal(placeGroup({ category: 'Food', directions_note: 'Just outside Gate 1.' }), 'Nearby');
assert.equal(placeGroup({ category: 'Food', directions_note: 'Outside the building, beside parking.' }), 'Food');
assert.equal(placeGroup({ category: 'Nearby', directions_note: null }), 'Nearby');
const tea = { name: 'Tea stall', category: 'Food', block: null, floor: null, room: null, directions_note: 'Beside the parking in front of A Block.' };
assert.ok(placeMatches(tea, 'chai parking'));
assert.ok(placeMatches(tea, 'A Block'));
assert.ok(!placeMatches(tea, 'room 201'));
const cr = { ...tea, name: 'Chocolate Room (CR)', directions_note: 'College cafeteria beside the small football ground.' };
assert.ok(placeMatches(cr, 'CR'));
assert.ok(!placeMatches({ ...tea, name: 'Office', directions_note: 'Across the road.' }, 'CR'));

// Dated holidays are announcements, not events students RSVP to.
assert.ok(isHolidayNotice('Holiday: Guru Nanak Jayanti, Tuesday 24 November'));
assert.ok(!isHolidayNotice('Diwali celebration'));
assert.equal(noticeTitle('Holiday: Guru Nanak Jayanti, Tuesday 24 November'), 'Guru Nanak Jayanti holiday');
assert.equal(noticeTitle('Diwali'), 'Diwali');
assert.equal(noticeDateRange('SGT Synergy 2026: 18 to 20 November', '2026-11-18'), '18–20 November');
assert.equal(noticeDateRange('18 to 20 November', '2026-10-18'), null);
assert.equal(noticeDateRange('18 to 32 November', '2026-11-18'), null);
assert.equal(noticeDateRange('30 to 2 November', '2026-11-30'), null);
assert.equal(noticeDateRange('Workshop 18 November', '2026-11-18'), null);

// validation
assert.equal(normalizeRegNo(' 23bca 001 '), '23BCA001');
assert.equal(validateRegNo('23BCA001'), null);
assert.notEqual(validateRegNo('23_BCA'), null);
assert.equal(regNoToEmail('sgt/23/001'), 'sgt_23_001@students.campusconnect.invalid');
assert.equal(regNoToEmail(' sgt@cc '), 'team@admin.campusconnect.invalid', 'team username');
assert.notEqual(validateRegNo('SGT@CC'), null, 'sign up cannot use the team username');
assert.equal(clubLoginId('Film Talkies'), 'film-talkies@club');
assert.equal(clubLoginId('  The Majesty! '), 'the-majesty@club');
assert.equal(regNoToEmail(' film-talkies@club '), 'film-talkies@clubs.campusconnect.invalid', 'club login');
assert.ok(isClubLogin(normalizeRegNo('alankar@club')) && !isClubLogin('ALANKAR@CC'));
assert.ok(isClubEmail('alankar@clubs.campusconnect.invalid') && !isClubEmail('alankar@students.campusconnect.invalid'));
assert.equal(clubEmailToLogin('film-talkies@clubs.campusconnect.invalid'), 'film-talkies@club');
assert.equal(emailToLoginId('team@admin.campusconnect.invalid'), 'SGT@CC');
assert.equal(emailToLoginId('film-talkies@clubs.campusconnect.invalid'), 'film-talkies@club');
assert.equal(emailToLoginId('sgt_23_001@students.campusconnect.invalid'), 'SGT/23/001');
assert.notEqual(validateRegNo('ALANKAR@CLUB'), null, 'sign up cannot use a club login');
assert.notEqual(validateRegNo('CLUB-1234'), null, 'CLUB- reg numbers are reserved');
assert.equal(normalizePhone('+91 98765 43210'), '9876543210');
assert.equal(validatePhone('9876543210'), null);
assert.notEqual(validatePhone('1234567890'), null);
assert.equal(maskPhone('9876543210'), '+91 ****** 3210');
assert.equal(passwordStrength('short'), 'too_short');
assert.equal(passwordStrength('Abcdef12!x'), 'strong');

// OTP limits
let t = 0;
const otp = new DevOtpService(() => t);
const phone = '9876543210';
const rejects = (p: Promise<unknown>, code: string) => assert.rejects(p, (e: { code: string }) => e.code === code);

await rejects(otp.verify(phone, '123456'), 'no_code');
await otp.send(phone);
await rejects(otp.send(phone), 'resend_too_soon');
for (let i = 0; i < OTP_LIMITS.maxWrongAttempts - 1; i++) await rejects(otp.verify(phone, '000000'), 'wrong_code');
await rejects(otp.verify(phone, '000000'), 'too_many_attempts');
await rejects(otp.verify(phone, '123456'), 'too_many_attempts');

t += OTP_LIMITS.resendDelayMs;
await otp.send(phone);
t += OTP_LIMITS.expiryMs + 1;
await rejects(otp.verify(phone, '123456'), 'expired');

t += OTP_LIMITS.resendDelayMs;
await otp.send(phone); // 3rd send this hour
await otp.verify(phone, '123456');
await rejects(otp.verify(phone, '123456'), 'no_code'); // single use
t += OTP_LIMITS.resendDelayMs;
await rejects(otp.send(phone), 'too_many_sends');
t += 60 * 60 * 1000;
await otp.send(phone);

// dates (India time)
assert.equal(todayIST(new Date('2026-11-01T20:00:00Z')), '2026-11-02'); // 1:30 am IST next day
assert.equal(addDays('2026-12-30', 3), '2027-01-02');
assert.equal(shortDate('2026-10-30'), '30 Oct');
assert.equal(relativeDay('2026-11-02', '2026-11-02'), 'Today');
assert.equal(relativeDay('2026-11-03', '2026-11-02'), 'Tomorrow');
assert.equal(relativeDay('2026-11-07', '2026-11-02'), 'Sat, 7 Nov');
assert.equal(greeting(new Date('2026-11-02T03:00:00Z')), 'Good morning'); // 8:30 am IST
assert.equal(greeting(new Date('2026-11-02T14:00:00Z')), 'Good evening'); // 7:30 pm IST

// course-aware years
assert.deepEqual(yearOptionsFor(null), []);
assert.equal(yearOptionsFor('BCA').length, 4);
assert.equal(yearOptionsFor('LLB (Hons.)').length, 3);
assert.deepEqual(yearOptionsFor('MBBS').map((o) => o.label), ['1st year', '2nd year', '3rd year', 'Final year', 'Internship']);
assert.equal(yearLabel('BAMS', 2), '2nd Professional');
assert.equal(yearLabel('Unknown course', 3), '3rd year');
// Every option must fit the database: year 1..6, course name up to 60 characters.
for (const p of PROGRAMMES) {
  assert.ok(p.name.length <= 60, p.name);
  assert.ok(yearOptionsFor(p.name).every((o) => o.value >= 1 && o.value <= 6), p.name);
}

// Ask Me language and scrubbing
assert.equal(detectLang('Where is the library?'), 'en');
assert.equal(detectLang('library kahan hai'), 'hinglish');
assert.equal(detectLang('canteen kab khulti hai bhai'), 'hinglish');
assert.equal(detectLang('लाइब्रेरी कहाँ है?'), 'hi');
assert.equal(scrub('call me 98765 43210 or a.b@x.com, reg SGT/23/001  please'), 'call me [removed] or [removed] reg [removed] please');
assert.equal(scrub('where is block c'), 'where is block c');
for (const g of ['hi', 'Hii!', 'hello bhai', 'namaste', 'Good morning', 'नमस्ते']) assert.ok(isGreeting(g), g);
for (const q of ['hi where is library', 'library kahan hai', 'history class']) assert.ok(!isGreeting(q), q);

// Greeting by India time (UTC+5:30)
assert.equal(greeting(new Date('2026-11-03T02:30:00Z')), 'Good morning'); // 8:00
assert.equal(greeting(new Date('2026-11-03T08:30:00Z')), 'Good afternoon'); // 14:00
assert.equal(greeting(new Date('2026-11-03T13:30:00Z')), 'Good evening'); // 19:00
assert.equal(greeting(new Date('2026-11-03T17:30:00Z')), 'Good night'); // 23:00
assert.equal(greeting(new Date('2026-11-02T21:00:00Z')), 'Good night'); // 2:30

// Notifications time label
const at = Date.parse('2026-11-03T10:00:00Z');
assert.equal(timeAgo('2026-11-03T09:59:40Z', at), 'Just now');
assert.equal(timeAgo('2026-11-03T09:15:00Z', at), '45 min ago');
assert.equal(timeAgo('2026-11-03T05:00:00Z', at), '5 h ago');
assert.equal(timeAgo('2026-11-01T10:00:00Z', at), '2 d ago');
assert.equal(timeAgo('2026-10-20T10:00:00Z', at), '20 Oct');

// Ask Me variety and privacy helpers
assert.equal(personalize('Hey {name}! Kya scene?', 'Atul'), 'Hey Atul! Kya scene?');
assert.equal(personalize('Hey {name}! Kya scene?', ''), 'Hey! Kya scene?');
assert.equal(pickOne(['a', 'b', 'c'], 0.99), 'c');
for (const l of ['en', 'hi', 'hinglish'] as const) assert.ok(REPLIES[l].greetings.length >= 5 && REPLIES[l].dontKnow.length >= 3, l);
assert.equal(new Set(Array.from({ length: 60 }, (_, i) => pickTone(i))).size, TONES.length, 'every tone gets used');
const hist = cleanHistory([...Array.from({ length: 9 }, (_, i) => ({ role: 'user', text: `q${i}` })), { role: 'admin', text: 'x' }, { role: 'bot', text: 'call 98765 43210' }]);
assert.equal(hist.length, 6, 'at most 6 turns');
assert.equal(hist.at(-1)?.text, 'call [removed]', 'history is scrubbed');
assert.ok(hist.every((t) => t.role === 'user' || t.role === 'bot'), 'unknown roles dropped');
assert.deepEqual(cleanHistory('nope'), []);
assert.equal(personalize('{name}, kya scene?', ''), 'kya scene?', 'no dangling comma');
for (const f of [scrub, serverScrub]) {
  for (const n of ['call 98765.43210', '(98765) 43210', '+91-(98765)-43210', '९८७६५४३२१०']) assert.ok(!/\d{5}|[९८७६५४३२१०]{5}/.test(f(n)), `phone leak: ${n} -> ${f(n)}`);
}
assert.equal(stripName('hi I am Atul Sharma, exam hall kahan', 'Atul Sharma'), 'hi I am [name] [name], exam hall kahan');
assert.equal(stripName('atul here', 'Atul'), '[name] here');
assert.equal(stripName('Anatul library', 'Atul'), 'Anatul library', 'whole words only');
for (const t of ['bahut stress ho raha hai', 'koi ragging kar raha hai', 'I feel unsafe', 'मुझे डर लग रहा है']) assert.ok(isDistress(t) && serverDistress(t), t);
for (const t of ['library kahan hai', 'where is the canteen']) assert.ok(!isDistress(t) && !serverDistress(t), t);
for (const t of ['thanks bro', 'kaise ho', 'ok', 'chutiya h kya']) assert.ok(isSmallTalk(t), t);
assert.ok(!isSmallTalk('ok where is the library office'), 'questions are not small talk');
assert.equal(detectLang('library kab khulta h'), 'hinglish', 'texting forms');

// Polls
assert.deepEqual(validatePoll('Best snack?', ['Samosa', 'Maggi', '']), {});
assert.ok(validatePoll('Hi', ['A', 'B']).question);
assert.ok(validatePoll('Best snack?', ['Samosa', ' ']).options);
assert.equal(validatePoll('Best snack?', ['Yes', ' YES ']).options, 'Two answers are the same.');
const now = Date.parse('2026-11-03T10:00:00Z');
assert.equal(closesLabel('2026-11-03T09:00:00Z', now), 'Closed');
assert.equal(closesLabel('2026-11-03T15:00:00Z', now), 'Closes in 5 hours');
assert.equal(closesLabel('2026-11-06T10:00:00Z', now), 'Closes in 3 days');
assert.equal(percent(1, 3), 33);
assert.equal(percent(0, 0), 0);

console.log('selfcheck ok');
