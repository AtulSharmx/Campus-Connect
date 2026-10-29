// Run: npm run check   (plain Node, no test framework)
import assert from 'node:assert/strict';

import { DevOtpService, OTP_LIMITS } from '../src/services/otpService.ts';
import {
  maskPhone, normalizePhone, normalizeRegNo, passwordStrength, regNoToEmail, validatePhone, validateRegNo,
} from '../src/features/auth/validation.ts';

// validation
assert.equal(normalizeRegNo(' 23bca 001 '), '23BCA001');
assert.equal(validateRegNo('23BCA001'), null);
assert.notEqual(validateRegNo('23_BCA'), null);
assert.equal(regNoToEmail('sgt/23/001'), 'sgt_23_001@students.campusconnect.invalid');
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

console.log('selfcheck ok');
