# Phone notifications

The native app requests notification permission after authentication and profile setup, before revealing Home. Denial and network failures never prevent app access. Other permissions remain feature-specific. Expo Go and web do not register phone push tokens.

Approved university notices go to registered devices; club notices go only to followers. Team interest/request decisions notify the relevant participant. Private contact details never enter team notification payloads. Tap destinations are restricted to authenticated notice/team routes. Tokens are server-private and disabled on logout when the network is available; re-registering a shared device transfers it to the current account.

## Deployment

- Apply migration `0023_phone_push.sql` and deploy `push-dispatch` with JWT verification disabled. It authenticates with a random server-only `PUSH_WORKER_KEY` header instead.
- Store the same key and worker URL in Supabase Vault as `push_worker_key` and `push_worker_url`. Never put this key in Expo public variables.
- Enable pg_net and pg_cron. Inserts wake the worker after commit. A once-per-minute cron retries due jobs and checks Expo receipts, and makes no HTTP call when there is no due work.
- Tickets acknowledge queue acceptance; receipts acknowledge platform acceptance. Neither proves that a phone displayed a notification. Delivery can be delayed by connectivity, OS battery management or force-stop. Retries are bounded and may produce duplicates after ambiguous provider/network failures.

## Required before a working Android build

Firebase credentials were absent from EAS when checked on 2026-11-07. Register Android package `com.campusconnect.sgt` in Firebase, provide its `google-services.json` through the app's `android.googleServicesFile` setting, and configure an FCM v1 service account in EAS credentials. Keep service-account keys out of git and the APK. Rebuild the APK after configuration. iOS additionally needs Apple signing/APNs credentials and a physical-device test.

Test a new notice with the app foregrounded, backgrounded and closed, denied permissions, notification taps, follow/unfollow and account switching on a real device. Automated worker and SQL tests do not replace these checks.

## SMS status

The personal-SIM gateway has been removed. Explicit server demo signup accepts 123456 without sending an SMS, and records phone_verified=false. Real SMS mode never accepts the demo code. Fixed-code password recovery is disabled. Existing password login remains available. Manual six-box entry and paste remain; app-requested OTP autofill is disabled.

## Local checks

`npm run typecheck`, `npm run lint`, `npm run check:sql`, `node scripts/check-push-worker.mjs`, and `node scripts/check-real-sms.mjs`.
