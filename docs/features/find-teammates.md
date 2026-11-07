# Find teammates

Approved flow: logged-in students publish partner/team-member requirements directly, up to two active posts. Others send an interest message; owners accept or decline. Only accepted participants exchange explicitly chosen contact details. Signup phone and registration number are never projected. Owners edit, complete/reopen or delete; posts expire automatically after seven days or event day end (India time), whichever is sooner. Reports go to the existing team admin shell; admins hide/show or dismiss reports, with no routine approval queue.

Implementation: four private RLS tables with authenticated security-definer RPCs for posts, requests, contact exchange and reports. Profile locks serialize active-post/request limits; post locks serialize accept/capacity and edit/close actions. Request contact is stored separately and returned only after acceptance. Request withdrawal revokes subsequent contact reads; previously copied contacts cannot be recalled. Admin moderation excludes contacts. Public text rejects phone/email-like content and the poster's registration number. First name, course and year accompany posts/requests.

App: Home entry; list/search and My posts; create/edit form; detail with interest/owner request controls; incoming/outgoing requests; in-app bell notifications; admin reports page; updated privacy copy. No new bottom tab or full chat. No APK build until Atul explicitly requests it.

Validation: SQL/RLS regression for ownership, limits, expiry, capacity, consent, contact isolation/revocation, report moderation and cascading delete; lint/typecheck; focused live test with disposable accounts and cleanup before reporting completion.

Backend migration 0020_find_teammates deployed to ubrabvsbvtkwktegbvhd as remote version 20261107060020. SQL/RLS regression, TypeScript, lint and Android code bundle export passed. This export is a code compilation check, not an APK build. Focused live participant/moderation checks are recorded in private/rollout/live-teammates-results.json after disposable fixture cleanup. Native phone visual/keyboard validation is still a separate review.

Live verification completed: all five participant/moderation groups passed, including concurrent acceptance at a one-slot team; all disposable posts and all three test accounts were removed.


## Phone screenshot follow-up

The short selector's sheet max-height was relative to an unbounded KeyboardAvoidingView, while the backdrop consumed remaining layout space. This could shrink/clip options and reveal the underlying form. SelectField now has a full-screen modal root, absolute backdrop, window-bounded sheet, safe bottom inset, shrinking container and scrolling option list. Opening/closing dismisses the underlying keyboard. The ten-item People needed selector skips irrelevant search. Search remains available for course/building and other long lists.

Closed posts retained numerical capacity, so manually completed posts incorrectly advertised open slots. Shared presentation now displays availability only while open, and suppresses the future closing label when closed. Tests cover manual completion with spare capacity, full teams, partial capacity, expiry boundary, hidden and reopened posts. Detail shows one navigation heading and a closed-aware empty requests message. Multiline fields now have visible writing space rather than single-line height. Native Android/iOS visual and keyboard confirmation remains pending a refreshed phone review; screenshots alone do not confirm the changed render.
