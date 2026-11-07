# Campus Connect demo release audit — 7 November 2026

Target: Expo SDK 58, Android APK version 1.0.0 / build 6. This is a demo release with fixed signup code `123456`; it does not send an SMS or verify ownership of a phone number. Google login was not added.

## Verified coverage

- Browser checks against the live backend: 20 student routes (including club/place/notice details), 15 admin routes and 6 club-head routes. No captured JavaScript errors, failed page API requests or horizontal document overflow in the final runs. These are web previews of the mobile screens, not a physical Android or iPhone test.
- Empty-form validation: polls, Lost & Found, Campus Voice, team posts, change-password and admin notice/place/FAQ forms. Team selector choices, student-to-admin route protection and network error/retry recovery were checked.
- Live disposable-account workflows: anonymous poll/voting/report/moderation; private feedback/admin reply; Lost & Found claim/accept/report/close; team request/consent/contact exchange/notification/moderation/close; unpublished admin place/FAQ writes; club-head notice create/edit/delete and approval of a fixture club edit; image upload/read with cross-student folder access denied.
- Real demo signup/code rejection/account creation/profile availability/proof replay and cleanup passed before the broad audit.
- Android production bundle export and admin production web export passed. The exported production admin SPA was served locally and opened in isolated headless Chromium; its login screen loaded without JavaScript/console errors.
- TypeScript, lint, pure self-checks, full offline SQL/RLS checks, SMS handler isolation, push worker authorization/retry/receipt checks and teammate presentation checks were run. Real AI checks passed for language, small talk, follow-ups, unknown facts, distress and prompt injection, using synthetic facts.
- Shared-loader regression tests reproduce and prevent out-of-order overwrites, updates after unmount and an initial spinner that remains running after a failed newer reload. Existing content survives background reload failures.

Browser tests use an isolated headless Chromium shell with background Google services disabled, restricted request destinations, and disposable session injection. Real passwords are not entered into browser login fields; credential login/account creation were exercised through the backend API.

## Fixed during this audit

1. A late request could overwrite the current tab's data. Requests are now ordered and invalidated on loader changes/unmount.
2. The OTP screen could keep claiming to send after a failed send. It now describes preparation/failure accurately and identifies demo signup explicitly.
3. Password recovery claimed a real SMS would be sent during demo mode. The copy now explains the real-verification requirement.
4. Native-only OTP layout direction produced a web style error. The native direction setting is now excluded on web.
5. Lost & Found displayed “Photo (optional) (optional)”. The duplicate label was removed.

## Data protection

Existing clubs, club contacts/admin links/logins, notices, places, FAQ cards, app settings and profiles were hashed before testing. Original records are verified independently of test fixtures. Test writes are restricted to recorded disposable UUIDs and an unpublished test club; cleanup removes those accounts, records and synthetic uploaded image.

Cleanup completed and absence of every recorded fixture was verified. Original record integrity hashes are unchanged. Disposable passwords, tokens and browser session snapshots were removed from local test evidence.

## Remaining external/device checks

- FCM credentials and Android `google-services.json` are absent. Push backend and post-account notification permission are implemented, but real phone push delivery is **not ready or tested** until Firebase configuration and a new device build are completed.
- No Android phone/emulator was connected. Physical keyboard behavior, camera/gallery integration, installation/upgrade and native notification permission/delivery still require a device test. No iOS/APNs build or device test was performed.
- Fixed-code password recovery is intentionally disabled. Existing password login works; demo signup does not authenticate ownership of a phone number.
- This audit does not establish that every possible device/input/network condition is error-free. The landing website's APK download link remains a separate release/distribution item.

Evidence is held in ignored `private/audit` JSON reports/screenshots and command logs; credentials and tokens are excluded from the EAS upload. Final APK build status must be confirmed separately before calling the APK available.
