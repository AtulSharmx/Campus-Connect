# Club notice rollout - 7 November 2026

Backend activated on project ubrabvsbvtkwktegbvhd. No APK build was started.

## Deployed

- Migration 0017_password_recovery (remote version 20261107060017).
- Migration 0018_club_notice_publishing (remote version 20261107060018).
- Migration 0019_immediate_club_notices (remote version 20261107060019), removing the initial delay.
- Ask Me Edge Function, version 13; existing JWT verification preserved.
- Password recovery Edge Function, version 1; signed-out endpoint with server-side test-account allowlist.

Existing migration history was inspected first. Pending migrations were applied atomically with SQL recorded in migration history. Migration 0019 subsequently replaced the creation RPC to publish immediately and released any remaining delayed approved club posts. No database reset or seed was run. A private backup of pre-rollout notices was saved.

## Resulting behavior

Club heads publish immediately without admin approval or a waiting period. They can edit or delete their own club posts after publication, including past events. Delete also removes RSVP rows. Club detail changes still use their separate review process. Posts & edits lists published posts with edit/delete actions and deletion confirmation. The countdown and interval were removed.

Future timestamps remain protected by read/RSVP rules, but normal club posting always uses the current server timestamp. Content edits cannot change the author, club, schedule, pinning or moderation state. Student feeds apply publication filtering even for head/admin viewers. The old-schema read retry exists only for staged rollout compatibility; posting never falls back to approval.

## Test data and recovery

The isolated OTP demo registration is CCOTPDEMO2026, with a fake mobile number and OTP 123456. Its random password is saved only in the ignored private/rollout directory. No real user's password is changed by live checks. Dummy recovery is enabled only for this dedicated student demo, never real students, club heads or admins. Real SMS delivery is not connected.

The live verification script creates a disposable club/head and test post, then removes them. Campus Voice and Lost & Found fixtures are also removed. See scripts/live-rollout-check.mjs. Never publish the private directory or token files.

## Verification

Local lint, typecheck, SQL/RLS suite and recovery-handler checks passed. Live flow checks passed and are recorded in private/rollout/live-results.json. Device UI/keyboard/safe-area validation is a separate phone check; no device result is claimed.

The earlier Alankar T Shirt test notice (43ee59bd-6871-45f6-8a42-73d447168e21) was backed up and deleted from live data. No other real notice was deleted.

APK build must wait for Atul's explicit go/move on after review.

Live checks passed:
- Dedicated student and club-head login; real accounts untouched
- 60-second server deadline, scheduled edit, cancellation and ownership protection
- Live OTP masking, resend cooldown, wrong code, reset, old-password denial and single-use token
- Live recovery expiry, five-attempt limit, hourly send cap and privileged-account denial
- Actual timed publication, student visibility, live edit, delete and RSVP cleanup
- Campus Voice submit, own history and sender privacy
- Lost & Found post, claim, owner acceptance and resolution
- Deployed Ask Me authenticated answers, Hinglish, respectful tone and model-identity question

Final cleanup verified: all original pre-rollout notices preserved, T Shirt remains absent, disposable club and head removed. The isolated OTP demo remains for review.

Immediate publishing update: local RLS regression confirms a new post is visible to students immediately without approval; UI now says Publish notice / Notice published and has no publication countdown. Focused live publish/edit/delete verification is recorded separately in private/rollout/live-immediate-notices.json.

Focused live immediate-publication checks passed: server publication time has zero delay, students can see the published post, edit/delete and RSVP cleanup work, and all disposable fixtures were removed.
