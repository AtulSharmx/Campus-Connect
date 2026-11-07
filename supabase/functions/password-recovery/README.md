# SMS password recovery

The password-recovery function delegates to ../_shared/sms-handler.ts with purpose recovery. It uses Twilio Verify, not a dummy code. Recovery looks up the saved student profile phone; it cannot reset club/admin passwords. Deploy with JWT verification disabled because the user is signed out. Authentication is the single-use provider-verified challenge and reset token.

Required server secrets: TWILIO_ACCOUNT_SID, TWILIO_AUTH_TOKEN, TWILIO_VERIFY_SERVICE_SID, TWILIO_TEST_PHONE. The last variable is a fail-closed Indian test-number allowlist, not a sender number. Do not place secrets in EXPO_PUBLIC variables. Schema is migration 0021. Old RECOVERY_TEST_REG_NOS is no longer used. Test offline with node scripts/recovery-check.mjs and npm run check:sql. See docs/features/real-sms.md for rollout and limits.
