# Campus Connect launch audit

Audited 5 Nov 2026 at commit `f3c3f8a`. A review pass only; nothing in the app was changed to produce it. Live numbers come from read-only SELECTs on Supabase project `ubrabvsbvtkwktegbvhd`. Website observations come from a real browser at `localhost:5500`; the site was not yet live on campusconnets.in when this was written. The app was judged from code; nothing was run on a phone.

## 1. Verdict

**Not ready to launch.** A real first-year cannot get in today. The website's Download buttons do nothing, because `APK_URL` is empty. If they get the APK another way, signup asks for an SMS code that is never sent, and the only code that works (`123456`) is never shown to them. If anything goes wrong after that, there is no contact anywhere: not in the app, not on the site. No club president can log in, because the club-accounts script has not been run, and the domain isn't serving anything yet. All five blockers are cheap: together they are about one working day, plus the in-person handover of club logins. Behind them, the product underneath is solid. The database enforces access properly, Ask Me answers from checked facts, and the admin site is complete. What students will see on day one is thin, though: 21 of 22 clubs say "Info coming", there are 4 notices (one a stub), 0 polls, and places with no floor or room. A first-year will judge the app on that. Fix the P0s, spend two or three days on the cheap P1s (contact, copy, data clean-up, Home order, Ask Me empty state), and then launch.

## 2. P0 launch blockers

1. [P0] [BLOCKS LAUNCH: yes] Signup asks for an SMS code that is never sent, and never shows the code that works
Evidence: `src/services/otpService.ts:106` uses `new DevOtpService()`. `send()` only writes to an in-memory Map (`:53-69`), and `verify()` accepts only `TEST_CODE = '123456'` (`:45`, `:78`). `app/(auth)/otp.tsx:34` still says "We sent a 6-digit code to +91 ****** 1234." The only hint is `otp.tsx:115`, "Pilot build: test OTP in use." `123456` appears in README/TESTING/scripts and nowhere a student can see it. The check runs only on the phone (`README.md:88-91`), so it protects nothing. Login has no OTP at all (`app/(auth)/login.tsx:36-44`).
Why it matters: a first-year fills in 8 fields, waits for an SMS that never comes, gets "That code is not correct. 4 attempts left." and gives up.
Fix: remove the OTP step and the phone field for launch. In `signup.tsx:52-53`, call `signUp(pending)` directly with a busy state, and move the "You already have an account" card from `otp.tsx:87-108` into signup. Delete `signup.tsx:96-105` (Mobile) and the phone field in `app/club-setup.tsx:87-96`. Add the migration `alter table public.profiles alter column phone drop not null;` and pass `null` for `p_phone`. Guard `maskPhone` at `app/profile.tsx:110`. Remove "mobile number" from `app/privacy.tsx:18,28,34,41` and `website/index.html:142,151`. Bring OTP back only as a server-side Edge Function (the plan is already in `otpService.ts:90-95`). Stopgap if there is no time: change `otp.tsx:115` to "Pilot build: no SMS is sent yet. Enter 123456 to continue." and `:34` to "Enter the pilot code below."
Effort: minutes (stopgap) / 2-3 hours (removal plus migration)

2. [P0] [BLOCKS LAUNCH: yes] There is no way to contact the team anywhere, and five screens tell people to contact them
Evidence: `src/lib/config.ts:5` `export const SUPPORT_CONTACT = '';`. `app/(auth)/forgot-password.tsx:19-23` says "Contact the Campus Connect team with your full name and registration number" and renders the contact only `{!!SUPPORT_CONTACT && …}`, so nothing shows. The same instruction, with no contact, is in `app/profile.tsx:114`, `app/privacy.tsx:52` (account deletion), `app/manage/index.tsx:29`, and `otp.tsx:105`. That last one, "You can reset it from the login screen.", is false, because reset is team-only. Me has no Help row (`app/(tabs)/me.tsx:64-81`). The website has no external link at all (web-observations: "No external links at all"). The footer is `website/index.html:177-180`.
Why it matters: a student who forgets their password in week one, or whose registration number someone else took, is locked out for good and has nobody to ask.
Fix: set `SUPPORT_CONTACT = 'Instagram DM @campusconnect.sgtu'` (check that the handle exists first), or use a WhatsApp number the team answers. On forgot-password, render it as a button "Message us on Instagram" → `Linking.openURL('https://instagram.com/campusconnect.sgtu')`. Add `<ListRow icon="help-circle" title="Contact the team" subtitle={SUPPORT_CONTACT} />` under About in `me.tsx`. Change `otp.tsx:105` to "Forgot your password, or someone else registered your number? Message the team: <contact>." Add `<a href="https://www.instagram.com/campusconnect.sgtu/">Instagram</a>` to the website footer.
Effort: 15 minutes

3. [P0] [BLOCKS LAUNCH: yes] Every Download button does nothing, and the QR code just reopens the page
Evidence: `website/main.js:5` `const APK_URL = '';`. `main.js:52-53` cancels the click on the only file button (`index.html:162`). The header (`:47`) and hero (`:60`) buttons only scroll to `#get`. The QR encodes the page itself (`main.js:62`). In the browser test, the bottom button did nothing.
Why it matters: a student from Instagram taps Download twice, nothing installs, and they decide the site is broken.
Fix: build a signed release APK (`npx eas-cli@latest build -p android --profile production`, with buildType apk). Host it outside git: a GitHub Release asset or a public Supabase Storage bucket. Set `APK_URL` to the full URL. If it is served cross-origin, the host must send `Content-Disposition: attachment`, because the `download` attribute is ignored across origins. Add a render.yaml header for `/*.apk`: `Content-Type: application/vnd.android.package-archive`. Then test on a real Android phone over mobile data.
Effort: about 1 hour once an APK exists (the APK size and Render file limits are unverified)

4. [P0] [BLOCKS LAUNCH: yes] campusconnets.in does not serve anything yet
Evidence: web-observations line 1: "production domain campusconnets.in is NOT live yet — DNS/Render not set up". `render.yaml:7-17` declares the site, but it has not been deployed. Canonical, og:url and og:image all point at `https://campusconnets.in/` (`index.html:11-13`), so share cards load no image today.
Why it matters: every standee, badge and Instagram bio link goes to a dead domain.
Fix: in Render, choose New > Blueprint and pick this repo. At BigRock, add the A/CNAME records Render shows for `campusconnets.in`, `www` and `admin`. Wait for TLS, then open both URLs on a phone over mobile data.
Effort: hours (DNS propagation can take up to a day)

5. [P0] [BLOCKS LAUNCH: yes] No club president can log in; the login screen tells them to use a club ID that doesn't exist
Evidence: live `club_admins` = 0, and the only roles in `profiles` are `admin` and `student`. Logins come only from `scripts/club-accounts.ts:1-6`, which needs `SUPABASE_SERVICE_ROLE_KEY` in `.env.admin.local`. The admin club page only displays "Not set up yet. The president logs in to the app with the club ID from the access sheet." (`app/admin/club/[id].tsx:170`). Meanwhile `login.tsx:66` shows every student "Club presidents: use your club ID, like ALANKAR@CLUB." Trying it gives "Login ID or password is incorrect."
Why it matters: the Alankar president follows the hint on launch day and is told the password is wrong.
Fix: run `npm run club:accounts`, then hand each president their row from `private/club-access.csv` in person, after checking their ID card. Write down who holds the service key and who runs `--reset ALANKAR@CLUB` when a president forgets. If the handover slips, remove the hint at `login.tsx:66` until it's done.
Effort: 1 hour (script) plus days of in-person handovers

## 3. P1 (next two weeks)

Sorted cheapest high-impact first.

[P1] [BLOCKS LAUNCH: no] A placeholder club notice is live, dated before the real Diwali
Evidence: live approved `announcements`: "Diwali", club scope (Alankar), event_date 2026-10-30, body "Diwali event by Alankar. More details coming." It was posted 2 Nov, after its own date. It sits next to "Holiday: Diwali, Sunday 8 November", and is 1 of only 4 notices.
Why it matters: students see two Diwali dates, and one is an unfinished stub.
Fix: delete it in admin > Notices, or replace it with the real date, time and place.
Effort: minutes

[P1] [BLOCKS LAUNCH: no] The website demo has a typing bar that looks real but does nothing
Evidence: `website/index.html:75-78` `.ask-bar` ("Ask anything..." plus a send button) is `aria-hidden`, has no handler, and is styled like an input (`styles.css:102-108`).
Why it matters: on desktop it is the most prominent thing above the fold. A visitor clicks it, nothing happens, and they decide the site is broken.
Fix: delete `.ask-bar` from `index.html:75-78` and `styles.css:102-108`. Keep "A student asks" and the figcaption.
Effort: minutes

[P1] [BLOCKS LAUNCH: no] Campus Voice promises anonymity "even from the team", but every message is stored with the sender's account
Evidence: `app/voice.tsx:63` and `website/index.html:115`: "Your name is never shown, not even to the team." `app/privacy.tsx:32`: "the team never sees who sent them." But `supabase/migrations/0012_voice_lostfound_going.sql:7` has `created_by uuid not null references public.profiles`, indexed at `:15` and used for the 5-a-day limit (`:81`). Only the admin RPC hides it (`:97-103`). Anyone with Supabase dashboard or service-key access can join it to a name.
Why it matters: a student who reports harassment under "Safety", trusting that line, can be identified by whoever runs the database. Faculty would hold the team to that promise.
Fix: in voice.tsx:63 and index.html:115, write "Your name is not shown on the team's screens. The message is saved with your account so you can follow its status." In privacy.tsx:32, write "Campus Voice messages go only to the team. The team's screens never show who sent them."
Effort: minutes

[P1] [BLOCKS LAUNCH: no] Ask Me gives two different bus times
Evidence: live `faq_cards`. The team card "When does the college bus leave?" says "The college bus leaves at 4:45 pm every day." The website card "What are the college bus timings?" says "leave at 4:40 pm, as per the website (students say about 4:45 pm)". "What are the college timings?" says "about 4:40 to 4:45 pm". The website demo says 4:40 (`website/main.js:9`).
Why it matters: a student told 4:45 misses a 4:40 bus once and stops trusting "Answers come only from information the team has checked".
Fix: unpublish the team card "When does the college bus leave?". Change "What are the college timings?" to "College runs from 9 am to 4:30 pm. The college bus leaves campus at 4:40 pm."
Effort: minutes

[P1] [BLOCKS LAUNCH: no] The club-login model changed, but the website, the Users page and the manage screen still describe the old one
Evidence: `website/index.html:127` "Club presidents get their club's tools inside their usual student account. No second app, no switching." `:130` "Ask the team to link you…". `:153` "Club presidents can ask the team to link their account." The real model is one login per club (`src/features/auth/validation.ts:10-16`, `scripts/club-accounts.ts:1-4`, `supabase/migrations/0013_club_accounts.sql:64-71`). The admin Users page still offers "Club head" (`app/admin/users.tsx:21`) and says "To link a club head to a club, open the club." (`users.tsx` description). The club page has no link control (`app/admin/club/[id].tsx:164-173`). A promoted student then lands on `app/manage/index.tsx:28-29`: "An admin links each club head to their club. Ask the Campus Connect team to link your account."
Why it matters: a president asks for "my account" to be linked, or the admin promotes them, and they end up at a dead end that tells them to ask the admin who just did it.
Fix: change `index.html:127` to "Each club gets one login, like ALANKAR@CLUB. The team gives it to the president in person." Change `:130` to "Get your club login. We check your ID card in person, then give you the club ID and a temporary password." End `:153` with "…ask the team for their club's login." Remove `club_head` from `ROLES` in `users.tsx:21`, and change the description to "Club logins are made by the club-accounts script, one per club." Change `manage/index.tsx:29` to "This account is not a club login. Club logins look like ALANKAR@CLUB."
Effort: minutes (20)

[P1] [BLOCKS LAUNCH: no] The admin dashboard says "All clear" while Campus Voice messages and reported Lost & Found posts are waiting
Evidence: `src/services/adminService.ts:50-51` computes `newFeedback` and `reportedLostFound`. `app/admin/index.tsx:36-40` builds "Needs attention" only from `pending`, `inbox` and `reportedPolls`, then renders "All clear. Nothing is waiting for the team right now." (`:74`).
Why it matters: the one admin opens the dashboard, reads "All clear", and misses a student's Safety message.
Fix: add these to `todo` in `admin/index.tsx`: `{ n: data.newFeedback, label: 'new Campus Voice messages', href: '/admin/voice', icon: 'message-square' as const }` and `{ n: data.reportedLostFound, label: 'reported Lost & Found posts', href: '/admin/lost-found', icon: 'flag' as const }`.
Effort: minutes

[P1] [BLOCKS LAUNCH: no] Home shows the same notices twice
Evidence: `src/services/homeService.ts:60-62` takes the newest notices for "Latest" without removing the ones already in `events` or `pinned`. With live data, Latest is Synergy, the Diwali holiday and Guru Nanak. Synergy already appears under "Important notices", and Diwali under "Today and this week".
Why it matters: 4 notices shown as 6 cards looks padded.
Fix: in `loadHome`, add `const shown = new Set([...events, ...pinned].map((n) => n.id));` and filter `recent` by `!shown.has(n.id)` before `.slice(0, LIMITS.latest)`.
Effort: minutes

[P1] [BLOCKS LAUNCH: no] Notices written by the team are labelled "University", with an award icon
Evidence: `source: n.scope === 'university' ? 'University' …` in `src/services/noticeService.ts:34,54` and `src/services/homeService.ts:47`. The tab is labelled "University" (`app/(tabs)/notices.tsx:20`). All 3 live university-scope notices were written by the team. One cites "Registrar notification SGTU/Acad./04/2026" (trust pass); whether that reference exists is unverified.
Why it matters: a screenshot reading "University: holiday on 24 Nov" gets forwarded. If it is wrong, the Registrar's office takes the calls, and the app looks like it forged an official notice.
Fix: change the label to `'Campus Connect team'` in those 3 places, and the tab label to "Campus". Replace the award icon in `NoticeCard.tsx` and `NotificationBell.tsx` with the app logo. End team-written notices with "Source: SGT University holiday list 2026, sgtuniversity.ac.in. Copied by Campus Connect."
Effort: minutes (20)

[P1] [BLOCKS LAUNCH: no] A student can name themselves "Dean Students Welfare" and post polls under that name
Evidence: `full_name` is free text that students can change (`supabase/migrations/0003_rls.sql:44` grants update on it; `validation.ts:58-62` checks only length). It shows on polls when "Show my name" is on (`src/features/polls/PollCard.tsx:41`), and the first name shows in Lost & Found.
Why it matters: a poll "from Dean Students Welfare" is on a faculty member's phone within a day.
Fix: add `check (full_name !~* '\m(sgt|university|dean|registrar|hod|official|admin|team|president|campus connect)\M')` to `profiles`, and the same regex in `validateName`.
Effort: minutes

[P1] [BLOCKS LAUNCH: no] Once the APK link is set, laptop visitors will download an APK they can't open
Evidence: `website/main.js:47-51` gives the APK href to every `[data-download]`, including the header and hero buttons on desktop.
Why it matters: a faculty member on a laptop gets a .apk file instead of the QR code meant for them.
Fix: wrap the href assignment in `if (/Android/i.test(navigator.userAgent))`, and keep `#get` everywhere else.
Effort: minutes

[P1] [BLOCKS LAUNCH: no] The website feature list promises things the data can't deliver yet
Evidence: `index.html:107` Polls "see what everyone thinks": 0 polls. `:103` "Block, floor and room for offices, labs…": of 36 places, 7 have a floor, 2 a room, and 2 opening hours. `:119` "which clubs are taking members": 1 club (Swarsidhhi, open all year). `:131` "then it reaches every student": there is no push (no `expo-notifications` in package.json).
Why it matters: a first-year installs for Polls and finds it empty, and then distrusts "Every answer has a source".
Fix: list Ask Me, Clubs, Find a place and Notices. Fold the rest into "Also: Lost & Found, Campus Voice and polls." Change `:103` to "Which block an office, lab or canteen is in, with directions and the official campus map." Change `:131` to "…then it shows up in every student's Notices." Delete "Today on campus" (`:119`).
Effort: minutes (20)

[P1] [BLOCKS LAUNCH: no] Signup asks for a block from a list of ATMs, gates and cafes, then never uses it; the phone hint is false
Evidence: `signup.tsx:93-95` fills "Block or building" from all 36 published places (`src/services/authService.ts:97-104`). They include "ATM", "Gate 1 (main gate)" and "Pizza Slice cafe", with doubled labels like "Library (E Block) (E)" from `signup.tsx:33`. `block_place_id` is written (`authService.ts:53`) and read nowhere in `app/`, `src/` or `supabase/functions`. The privacy list at `privacy.tsx:18` doesn't mention it. The phone hint "Used only for login codes" (`signup.tsx:104`) is false, because login uses no codes.
Why it matters: data collected without a stated purpose is exactly what a Dean or a careful student asks about, and "E Block washrooms" as a "block" makes the app look unfinished.
Fix: delete `signup.tsx:93-95`. The phone goes with P0 #1. Change the subtitle at `:60` to "Takes a minute. Your registration number and password are your login."
Effort: minutes (30)

[P1] [BLOCKS LAUNCH: no] Someone else can register your registration number, and there is no way back
Evidence: any 4-30 characters is a valid registration number (`validation.ts:24-31`), and OTP is client-only (P0 #1). The real owner then sees "Registration number X is already registered… Log in with your password instead." (`otp.tsx:94`). Reset is team-only, and the admin Users page shows no registration numbers (`app/admin/users.tsx:36`).
Why it matters: an ex-friend signs up as you first, and you can never use the app.
Fix: depends on P0 #2. Add to forgot-password: "Someone else registered your number? Message the team with your ID card. We'll remove that account and you can sign up." Write a one-page runbook: check the ID in person, then Supabase > Authentication > Users > search `<regno>@students.campusconnect.invalid` > delete (rows cascade from `profiles`).
Effort: minutes (30)

[P1] [BLOCKS LAUNCH: no] On phones, the Hinglish demo (the one thing that shows what the app does) is below the fold
Evidence: at 390x844 the Ask card starts at y≈690 (web-observations). The card is stacked under the copy at ≤960px.
Why it matters: most visitors arrive from Instagram on cheap Androids and never see "bus kitne baje jaati hai?".
Fix: at ≤720px, put one static line under the H1: "bus kitne baje jaati hai? → 4:40 pm, from campus." Cut the lede to the 2-line rewrite in section 5(b).
Effort: minutes (30)

[P1] [BLOCKS LAUNCH: no] On a 360x800 Android, Home's real content starts below the fold
Evidence: from style values in `app/(tabs)/index.tsx` (`:187-230`): header 48, hello card about 134, search 52, and a 6-tile grid of 356. "Today and this week" starts at about 670dp of about 700dp visible. Not checked on a device (unverified). Ask Me and Clubs tiles (`:42,45`) repeat tabs.
Why it matters: day one shows a greeting and six buttons, not the Diwali holiday or Synergy, so the app looks empty.
Fix: delete the hello card (`:75-85`) and put `${greeting()}, ${name}` in the header subtitle in place of "For SGT students" (`:67`). Drop the Ask Me and Clubs tiles. New order: search → Today and this week → Important → Students are asking → 4 tiles → Taking members → Latest.
Effort: hours (1)

[P1] [BLOCKS LAUNCH: no] 21 of 22 clubs show "Info coming", and no club page says how to join
Evidence: live: 21 clubs have `info_coming`, 0 have `register_url`, 21 have Instagram. The label is `info_coming: 'Info coming'` (`src/components/StatusDot.tsx:12`), shown on every row and detail page. All 22 have `show_president` = false, so the 6 stored president names never show (RLS `0003_rls.sql:61-65`). Yet 6 pages say "Confirmed by the club president".
Why it matters: a first-year who wants to join Turing sees "Info coming" and no name, and has no next step.
Fix: don't render the pill for `info_coming`. On the detail page, add a "How to join" card. For `open_all_year`: "{name} takes members all year. Message them on Instagram to join." Otherwise: "This club hasn't told us when it takes members yet. Ask them on Instagram, or follow to see their next notice first." Add a secondary button "Open Instagram". Data: in admin, turn on Show president for the 6 confirmed clubs (with their consent), and ask Alankar, Dastaan, Musicity, Rotaract and Shutterbugs "Can a first-year join now?".
Effort: hours (1 for code; the data depends on the presidents)

[P1] [BLOCKS LAUNCH: no] Find a place says "Location details coming" for 12 places that do have directions
Evidence: live: 36 places, 12 with no block, floor or room, and all 12 have a `directions_note` (Main canteen, ATM, Gate 1, Transport office…). `app/places/index.tsx:118` renders `placeAddress(item) || 'Location details coming'`. `app/place/[id].tsx:47-53` always draws three cells, with "Info coming" in each empty one. 29 places have no floor and 34 no room.
Why it matters: a student searching "ATM" is told details are coming, and most place pages show two or three grey "Info coming" boxes.
Fix: in `places/index.tsx:118`, fall back to `item.directions_note?.split('.')[0]` before the placeholder. In `place/[id].tsx`, render only the cells that have values, and lead with "How to get there" when the grid is empty. In `placeService.ts:35-37`, print `${p.block} Block`, not a bare letter.
Effort: hours (1)

[P1] [BLOCKS LAUNCH: no] Ask Me opens as a blank chat; the 8 checked questions hide behind an unlabelled icon
Evidence: the empty state is only the logo, "Ask me anything about campus" and a 12px `textFaint` line (`app/(tabs)/ask.tsx:115-121`). Most asked is an icon-only `trending-up` button (`:95-106`). 8 published most-asked cards exist. The server returns `followups` (`askService.ts:28`), but `ask.tsx` never renders them.
Why it matters: a new student facing an empty box types "hi" or leaves, and never sees the answers the team checked.
Fix: replace the empty state with the heading "Ask about campus", the line "Places, timings, fees, exams, clubs. English, Hindi or Hinglish is fine.", and `loadMostAsked()` as tappable chips under "Students often ask", calling `send(q)`. Render up to 3 `reply.followups` chips under each answer.
Effort: hours (1)

[P1] [BLOCKS LAUNCH: no] Ask Me can show an AI reply that no checked fact backs
Evidence: `supabase/functions/ask/index.ts:137` turns an "answer" with no facts (`top.length === 0`) into `chat`, but `:145` still sends `reply.reply` to the student. The reply is written at temperature 0.8 (`:134`) with a random tone (`:132`). The only guard is the prompt. No FAQ or place names any HOD. Only 2 places have a room number.
Why it matters: "CSE HOD cabin kahan hai?" gets a friendly, confident reply that can send a first-year to the wrong office. Whether the model actually invents one is unverified.
Fix: after `:137`, add `if (!smallTalk && type === 'chat' && reply.type === 'answer') return json({ kind: 'fallback' });`. Reject replies containing digits not in the facts: `const src = facts.map((f) => f.title + ' ' + f.text).join(' '); if ((reply.reply.match(/\d+/g) ?? []).some((n) => !src.includes(n))) return json({ kind: 'fallback' });`. Lower the temperature to 0.4. Add HOD and room cases to `scripts/askai-check.ts`.
Effort: hours (1)

[P1] [BLOCKS LAUNCH: no] Bell can mark a newly approved club notice as already read
Evidence: `src/features/notifications/NotificationBell.tsx:44` compares `n.created_at > seenAt`. `announcements` has no approval time column. A notice created Monday and approved Thursday is older than a Wednesday "seen" mark, so it never gets a dot.
Why it matters: with no push, the dot is the only nudge, and followers miss exactly the club events that waited in the queue.
Fix: add `approved_at timestamptz`. Set it in `reviewNotice` (`adminService.ts`) and when the admin publishes, then compare and sort by `coalesce(approved_at, created_at)`.
Effort: hours (1)

[P1] [BLOCKS LAUNCH: no] Three throwaway accounts can hide any poll or Lost & Found post; 38 can use up the day's AI answers
Evidence: signup is unlimited (P0 #1). 3 unreviewed reports hide a poll (`supabase/migrations/0007_polls.sql:151-152`). 3 reports hide a Lost & Found post (`0012_voice_lostfound_going.sql:207`). The AI cap is 40 per student and 1500 a day in total (`0016_pin_storage_host.sql:3,9`), so 38 accounts exhaust it, and Ask Me falls back to plain search (`ask/index.ts:86`). Campus Voice spam can't be paused (there is no pause function in 0012). Supabase CAPTCHA and rate-limit settings are unverified.
Why it matters: in launch week, a prank makes a real Lost & Found post vanish, or leaves Ask Me answering badly by noon.
Fix: in `report_poll` and `report_lost_found`, count only reporters whose `profiles.created_at < now() - interval '3 days'`. Turn on Supabase Auth CAPTCHA (Cloudflare Turnstile, free) and pass `captchaToken` in `authService.ts` signUp. Don't use a tight per-IP limit, because campus Wi-Fi may put many students behind a few IPs (unverified).
Effort: hours (1 for the report rule) / half a day (CAPTCHA)

[P1] [BLOCKS LAUNCH: no] The privacy text can't be read before signing up, and there is no public privacy page
Evidence: `privacy` sits inside the logged-in guard (`app/_layout.tsx:68,77`). Signup has no link to it (`signup.tsx:58-120`). `website/` has no privacy page, and `sitemap.xml` lists only `/`.
Why it matters: a student gives a name and registration number before seeing what is kept, and a faculty reviewer or a Play reviewer can't read it at all.
Fix: add `website/privacy.html` with the corrected `SECTIONS` text from `app/privacy.tsx`, plus "We keep your data until you delete your account." Link it from the footer and the sitemap. Under `signup.tsx:117`, add a link "How we use your details" → `https://campusconnets.in/privacy.html`. Comment both files: "keep in sync".
Effort: hours (1)

[P1] [BLOCKS LAUNCH: no] WhatsApp share preview shows a tiny icon and no SGT in the title
Evidence: `index.html:9-12`: og:image is the 180x180 `apple-touch-icon.png`, og:title is "Campus Connect", and there is no og:type, og:image:width/height or twitter:card.
Why it matters: forwarded WhatsApp links are the real growth channel (the page itself mentions "five WhatsApp groups", `:86`), and each forward looks like spam.
Fix: make a 1200x630 `og.png` under 300KB: navy `#0F2A44`, the H1, and "bus kitne baje jaati hai? → 4:40 pm". Set `og:title` to "Campus Connect: ask anything about SGT". Add `og:type=website`, `og:image:width=1200`, `og:image:height=630`, `og:site_name=Campus Connect`, `og:locale=en_IN` and `twitter:card=summary_large_image`.
Effort: minutes (45)

[P1] [BLOCKS LAUNCH: no] "Every answer has a source" is not shown inside Ask Me
Evidence: `website/index.html:140` "Every answer has a source". `:152` "Does Ask Me make things up? No." The Ask Me bubble shows only the text and "Show location" (`ask.tsx:183-193`). The function passes only title and answer (`ask/index.ts:122-123`). The data exists: 34 cards are owned by "SGT University website" and 22 by "Campus Connect team".
Why it matters: a visiting faculty member can't tell whether an attendance rule came from the university or from one student's memory.
Fix: return `owner` and `data_checked_at` for the fact that was used. Under each answer, show "From the SGT website · checked 3 Nov 2026" or "From the Campus Connect team · checked 3 Nov 2026". Rewrite `index.html:152` to "It tries hard not to. It answers only from information the team has checked or the SGT website states, shows where each answer came from, and says when it doesn't know. For fees and exam dates, ERP is final."
Effort: hours (2)

[P1] [BLOCKS LAUNCH: no; yes if listing on Google Play] A student cannot delete their account
Evidence: `privacy.tsx:52` "To delete your account and all your data, tell the Campus Connect team." There is no contact (P0 #2), Me has no delete row (`me.tsx:64-81`), and no delete function exists in `supabase/migrations`.
Why it matters: a student who wants out has no way to leave, and Play requires in-app deletion for apps with accounts.
Fix: add `create function public.delete_my_account() returns void language sql security definer set search_path = '' as $$ delete from auth.users where id = auth.uid() and email like '%@students.campusconnect.invalid' $$;` and grant it to `authenticated`. Add a "Delete account" row with a ConfirmDialog: "Delete your account? Your polls, votes, Lost & Found posts and Campus Voice messages are deleted. This can't be undone." Delete the storage `<uid>/` folder too. Test on one account (whether the security-definer delete works is unverified).
Effort: hours (2)

[P1] [BLOCKS LAUNCH: no] Club logos can't be added anywhere
Evidence: live: 0 of 22 clubs have a logo. `app/admin/club/[id].tsx:111` passes `logo_url` through unchanged and has no image field. `ClubChanges` has no logo (`src/services/portalService.ts:23-26`).
Why it matters: the first thing a president asks for is their logo, and nobody can add it without SQL.
Fix: add `<ImageField label="Logo (square)" />` to the admin club editor, upload with the existing `uploadNoticeImage(uri, 'notice-images', 'logos')`, and save `logo_url`.
Effort: hours (2)

[P1] [BLOCKS LAUNCH: no] A club notice can't carry a time or a tappable registration link
Evidence: `src/features/admin/NoticeForm.tsx:85-101` has Title, Details, Event date (date only), Place and Photo. `announcements` has `event_date date` and no time or link column (`0001_schema.sql:98`). Links pasted in Details are plain text (no `Linking` in `app/notice/[id].tsx`).
Why it matters: "Hackathon registration closes 6 pm, register at forms.gle/…" is the most common club notice, and students can't tap it.
Fix: add `event_time text` and `link_url text check (link_url ~ '^https://')`, add "Time (optional, e.g. 3:00 pm)" and "Registration link" fields, and render the link as a Button on the notice page.
Effort: hours (3)

[P1] [BLOCKS LAUNCH: no] Nobody can fix a live notice; the admin can only delete it
Evidence: `app/admin/notices.tsx:123-136` offers only Pin and Delete. There is no edit route. Club heads can't update or delete (`0003_rls.sql:103-105`).
Why it matters: one wrong room number means the admin deletes, the club retypes, and the admin approves again: three people and two waits.
Fix: add `/admin/notice/[id]` reusing `NoticeForm` with initial values and an update path in `portalService`, plus "Edit, then approve" in the queue.
Effort: hours (3)

[P1] [BLOCKS LAUNCH: no] A rejected notice is gone; the president must retype it and is never told
Evidence: `app/manage/submissions.tsx:32-50` cards have no tap target and no body. `loadMySubmissions` doesn't select `body` (`portalService.ts:78`). There is no push or email anywhere.
Why it matters: a president who uses the app twice a month writes a long event notice, gets "Not approved: add the venue", and has to rewrite it from memory, if they ever check.
Fix: make rejected cards open `/manage/notice?from=<id>` pre-filled with title, body, event_date and place_id. Show `${pending} waiting, ${rejected} need changes` on the Me "Manage my club" row.
Effort: hours (3-4)

## 4. P2 backlog

- Admin Users can grant Admin to a self-declared name: remove `{ value: 'admin' }` from `ROLES` (`app/admin/users.tsx:22`) and grant admin by SQL only. 5 min.
- Wi-Fi FAQ publishes the default network login ("username and password are both your registration number", live team card). Change it to "Ask the IT help desk or your class coordinator for your Wi-Fi login." 5 min.
- Library hours read as two times (team card "9 am to 4:30 pm… closed during lunch"; website card "issued and returned from 9 am to 5 pm"). Change the website card to "Book issue and return: 9 am to 5 pm, as per the SGT website. The E Block library itself closes for lunch." 5 min.
- Time-bound FAQ facts go stale: the holiday card says "Coming up: Diwali…" (`supabase/data/sgt_website_2026_11.sql:108-109`), and every row sets `data_checked_at = current_date`, so a re-run re-stamps old facts. Use `'2026-11-03'`, and set `expires_at` on the holiday and Synergy notices. 20 min.
- "New" badges on Polls, Lost & Found and Campus Voice (`app/(tabs)/index.tsx:43,46,47`) all lead to empty screens (0 polls, 0 posts, 0 messages). Remove `isNew`. 2 min.
- Admin "Students" stat counts every profile including the admin (`adminService.ts:47`, `admin/index.tsx:55`): use `users.filter((u) => u.role === 'student').length`. 2 min.
- Polls, Lost & Found, Campus Voice and Find a place open only from the Home tiles (`index.tsx:43-47`). Add a "Campus" ListGroup to `me.tsx` using `go()`. 10 min.
- Club accounts see "Registration no. CLUB-…" (`profile.tsx:109`, `0013:67`), and the logout text says "registration number" (`me.tsx:93`). For `club_head`, show "Club login: ALANKAR@CLUB" and say "your login ID". 10 min.
- Club tool screens are labelled "My club" but fall back to `/me` (`app/manage/edit.tsx:25`, `notice.tsx:9`, `submissions.tsx:24`). Use `/manage`. 2 min.
- Change password doesn't ask for the current password (`app/change-password.tsx:19-27`), so anyone holding an unlocked phone can take over the account. Add "Current password" and re-authenticate. 30 min.
- If OTP is kept: the code is marked used before `signUp` runs (`otpService.ts:86`, `otp.tsx:68-69`), so 3 network failures lock signup for an hour. Mark it used only after success. 15 min.
- Confirm-password field blocks paste (`signup.tsx:115`, `TextField.tsx:24`), which stops password-manager users. Drop `noPaste`, or drop the field since show/hide exists. 5 min.
- "Good night" after 21:00 (`src/lib/dates.ts:43`) reads as a goodbye. Return "Good evening". 2 min.
- One failed Home query blanks all of Home (`homeService.ts:32-40`). Wrap `loadMostAsked()` in `.catch(() => [])`. 5 min.
- A failed Follow on Home flips back silently (`HomeParts.tsx:39-41`). Show `Alert.alert("Couldn't follow", 'Check your internet and try again.')`. 5 min.
- A club with no notices shows nothing (`club/[id].tsx:191`). Show "No notices from {name} yet. Follow to see the next one first." 10 min.
- Club count is shown twice (`clubs.tsx:45` and `:114`). Delete `:45`. 2 min.
- Club page back label always says "Clubs" (`club/[id].tsx:47`). Use "Back". 2 min.
- Past events still show a date chip like upcoming ones (`NoticeCard.tsx:52-57`). Show `Ended ${shortDate(...)}` when the date is past. 10 min.
- "I am going" / "I'm going" differ only by an apostrophe (`NoticeDetailParts.tsx:82`). Use "Going?" and "I'm going". 2 min.
- The "Has a location" chip (`NoticeCard.tsx:61`) says nothing useful. Show the place name. 20 min.
- A failed Ask Me question can't be retried (`ask.tsx:52,133-136`). Add a "Try again" button that resends the last question. 20 min.
- A slow answer shows "Looking…" forever (the worst case is about 84s, `ask/index.ts:25-43`). After 8s show "Still looking. This can take up to a minute when it's busy.", and time out at 60s. 30 min.
- 12px captions and `textFaint` #8794A1 (about 3:1) used for real text (`src/theme/index.ts:114`, tab labels `(tabs)/_layout.tsx:40`, Home search `index.tsx:93`). Set caption to 13/18, and use `textMuted` #5B6B7B for readable text. 30 min.
- Tap targets under the theme's own 48px (`theme/index.ts:86`): Home Follow 38, Clubs segments 38, chips 40, ClubHeadCard buttons 40, Ask action buttons 40. Use `minHeight: layout.minTouch`. 15 min.
- Places filter chips wrap to about 3-4 rows at 360px (`places/index.tsx:70-87`, estimate, unverified). Use a horizontal ScrollView like Polls. 15 min.
- Edit club form loads live values, not the pending change (`manage/edit.tsx:39-49`). Show "A change is waiting for approval". 20 min.
- Approvals show a place change only as "Changed" (`admin/queue.tsx:37`). Show the place name. 15 min.
- Approve is an unlabelled icon next to Reject (`admin/queue.tsx:97-101`), and Polls/Inbox moderation is icon-only (`admin/polls.tsx:105-116`, `admin/inbox.tsx:97-108`). Add text labels. 15 min.
- Admin club editor shows "Saved." at the top of a 22-field form while Save is at the bottom (`admin/club/[id].tsx:128,162`). Move the message next to the button. 5 min.
- Inbox "Write answer" leaves the required English question empty (`admin/faq/[id].tsx:37,46`). Pre-fill it. 5 min.
- A Campus Voice reply saves only on a status change (`admin/voice.tsx:98`). Add "Save reply". 15 min.
- The team-only page says "Download it from the Campus Connect website" with no link (`app/team-only.tsx:16`). Link it to `https://campusconnets.in/#get`. 5 min.
- Profile renders an empty form when `profile` is null (`profile.tsx:30`). Show a Skeleton. 5 min.
- Privacy names "Google Gemini or Groq" (`privacy.tsx:42`), but Cerebras is also a provider (`ask/index.ts:28`; whether its key is set is unverified). Add "or Cerebras". 2 min.
- Club names are misspelled against their own Instagram handles: "Prabhandhan" (handle `prabandhansgtu`) and "Swarsidhhi" (`swarsiddhisgtu`) (`supabase/seed.sql:7,16,60,123`, live `clubs`). Confirm with the clubs and rename. 5 min.
- There is no vector logo; `logo-mark.png` is 66.7KB, shown at 26px, with grey shading baked in. Redraw it as a flat 2-fill SVG (`#0F2A44`, `#0096FF`). Hours.
- Web P2s are in section 5(k).

## 5. Web page findings and design directions

### (a) Per viewport

- **360x780 (observed):** no horizontal overflow (scrollWidth 360). The H1 sits at its 44px floor (`clamp(44px,7vw,88px)`, max-width 12ch). Nav links are hidden at ≤720px with no menu, which is acceptable for one page. The 8 features become one column, about 1000px of list. The QR card is shown on the phone that would have to scan it.
- **390x844 (observed):** header, H1 on 2 lines, a 4-line lede, full-width navy CTA, "See what's inside", fine print. The demo starts at y≈690, below the fold. The page is 5334px tall (about 6.3 screens), and the download panel is block 6 of 7.
- **768x1024 (observed and inferred):** nav shows 3 links and Download. The hero is stacked. Features stay 2 columns until 720px, so each text column is about 268px at 16px, which is cramped (inferred from CSS).
- **1280 and 1366 (not captured; inferred from CSS):** render like 1440 with about 80px less margin. The H1 is at its 88px cap.
- **1440x900 (observed):** the hero fills the fold (bottom at y=775). The H1 column is 522px, and the ask card is 472px wide at x=780. Feature h3 is 19px and p 16px across a 1080px two-column list, and trust is 4 columns of 15px text at 246px. Body text is undersized for the width.

### (b) Above-the-fold 5-second test

- **390, visible words:** "Campus Connect · Download · Ask anything about campus. · Clubs, notices, places and quick answers for SGT University students. Ask the way you'd ask a senior, in English, Hindi or Hinglish. · Download for Android · See what's inside · Free, no ads. Made by SGT students, not by the university." Result: a visitor learns it is a free Android thing for SGT. They don't see it working, and "Ask anything about campus" fits any college. **Fails.**
- **1440, visible words:** the same, plus "A student asks · bus kitne baje jaati hai? · Ask Me · College bus 4:40 pm pe campus se nikalti hai…" Result: **passes**, because the real Hinglish Q/A explains the product.
- **Rewrite:** H1 "Which block? What time? Just ask." Subhead (2 lines on mobile): "Answers about SGT University in English, Hindi or Hinglish, checked by the student team. Free for Android." On mobile only, directly below: "bus kitne baje jaati hai? → 4:40 pm, from campus." Keep the fine print.

### (c) Section order

- **Actual:** header → hero + demo → What's inside (8) → For clubs (3 steps) → Trust (4) → FAQ (6) → Get (QR, download, "blocked?") → footer.
- **Recommended:** header → hero (with the mobile Q/A line) → What's inside (4 features with real data) → Trust → **Get** → FAQ → For clubs (one short block) → footer (Instagram, Privacy, not-affiliated line). The download is the single goal and should come before material most students don't need. Trust answers "is this a scam?" right before the ask. "Blocked?" and "iPhone?" come up after the decision. For clubs speaks to 22 presidents, not the whole student body.

### (d) Interaction states

- Every `.btn` has `:active` scale(.98) (`styles.css:48-50`).
- Hover: `.btn-primary` goes from #0F2A44 to #0A1F33 (1.14:1, invisible). `.btn-light` goes to #E3F1FF. `.btn-quiet`'s underline goes from line colour to ink. `.btn-small` (header Download), the FAQ summaries and `.help summary` have no hover.
- There is no `@media (hover:hover)` guard, so hover sticks after a tap on Android.
- All 16 controls show a 2.4px #0096FF focus ring (observed).
- Looks clickable but isn't: `.ask-bar` (P1). Is clickable but doesn't look it: "See what's inside" (underline #DFE5EC on #F6F8FB, 1.19:1).

### (e) Links and buttons

Skip link → #main · logo → #top · What's inside, For clubs, Questions → anchors · header Download → #get · hero Download → #get · See what's inside → #inside · 6 FAQ summaries · panel Download → **does nothing** (`main.js:52-53`) · "Android says blocked?" · QR → **the page itself**. All 3 download CTAs are dead. There are zero external links: no Instagram, contact, privacy or Play badge. No Play badge is correct while the app isn't on Play (`index.html:167`).

### (f) Weight

HTML 11.5KB, CSS 11.7KB, JS 3.3KB, qrcode.min.js 20.3KB, logo 66.7KB, plus Fontshare CSS and 4 WOFF2 files (sizes unverified). That is roughly 115KB plus fonts, which is fine on 4G. The waste is the 66.7KB logo shown at 26px, a 20KB QR library that builds a fixed code at runtime, and weight 700 used only by `.brand b` (`styles.css:68`). `display=swap` causes a visible font flash.

### (g) Lighthouse

Unverified (not available in the test browser). Needed: deploy (P0 #4), then run PageSpeed Insights on mobile, and ideally test on a real low-end Android over campus Wi-Fi. Watch CLS from the font swap and from the demo card changing height between 2- and 3-line answers (`main.js:38`).

### (h) Share preview

See the P1 above. It doesn't block launch, but fix it before the first Instagram or WhatsApp push.

### (i) Google Play compliance

There is no public privacy policy URL, no support page and no developer email in the repo. In-app account deletion is missing (P1). These block a Play submission, not the APK launch. The brief says "Google Play listing", but the site says "isn't on the Play Store yet" (`index.html:167`) and project memory says APK only. Decide this first.

### (j) Accessibility

| Pair | Ratio | Result |
|---|---|---|
| ink #0F2A44 on paper #F6F8FB | 13.76 | AAA |
| ink-soft #4D6176 on paper / white | 6.0 / 6.39 | AA |
| #006FC7 on paper / white | 4.82 / 5.12 | AA |
| #B9C8D8 on navy | 8.58 | AAA |
| placeholder #8794A1 on white | 3.1 | fails for text (decorative, but reads as UI) |
| focus #0096FF on paper / white | 2.9 / 3.09 | **fails 3:1 on paper** |
| link underline #DFE5EC on paper | 1.19 | link not identifiable |

Headings go h1 → h2 → h3 with no skips. Logo images use `alt=""` next to text, which is correct. At 200% zoom, 1440 becomes 720 CSS px and switches cleanly to the mobile layout. The typing loop has no pause control (WCAG 2.2.2; `main.js:23-40`), though it respects reduced motion (`main.js:19`).

### (k) Web P2 one-liners

- Focus ring: use `outline-color: var(--ink)` on light sections (13.76:1) and keep #0096FF on navy (4.74:1) (`styles.css:37`). 5 min.
- "See what's inside" underline: `text-decoration-color: var(--ink-soft)` (6.0:1) (`styles.css:53`). 2 min.
- Primary and header button hover: use `#1D4466`. Add `@media (hover:hover)` around all hovers. 10 min.
- `.help summary` is about 23px tall. Add `padding: 8px 0` (`styles.css:172-173`). 2 min.
- Typing loop: stop after one full cycle, or pause on hover/focus (`main.js:23-40`). 15 min.
- Hide `.qr-card` at ≤720px (`styles.css:198`). 2 min.
- Replace `qrcode.min.js` plus `setupQr` with one static SVG generated once the APK URL is final (`index.html:182`, `main.js:59-75`). 20 min.
- Export the logo at 52x62 PNG/WebP under 5KB, or as SVG. 15 min.
- Drop weight 700 from the Fontshare URL (`index.html:17`), and use 600 for `.brand b`. 2 min.
- The QR `aria-label` "QR code to download Campus Connect" (`index.html:171`) is false until APK_URL is set. Fixed by P0 #3.
- Ask Me and Campus Voice use near-identical chat-bubble icons (`index.html:23,29`). 10 min.
- Font licence: `assets/fonts/FFL.txt` (ITF FFL v2.0) forbids format conversion and hosting the files on "publicly accessible servers". Self-host only the official Fontshare WOFF2. If the GitHub repo `AtulSharmx/Campus-Connect` is public (unverified), remove the committed OTFs from it.

### (l) "AI-built" diagnosis

| Tell | Verdict | Evidence |
|---|---|---|
| Inter-like neutral sans by default | Present in role | One family, General Sans (`styles.css:18`), with -0.04em H1 tracking (`:79`). Defensible, because the app uses the same font. |
| Blue-purple gradients | Absent | `gradient` appears 0 times in styles.css. |
| Three even feature cards | Variant present | Features are a hairline list (`:118-119`), but Trust is 4 equal columns of h3 + p (`:149`). |
| Cards with rounded corners and soft shadow | Mostly absent | Only the hero card (radius 28, shadow, `:87-89`), the get panel and the QR card. |
| Identical section padding | Present | `.inside`, `.clubs`, `.trust` and `.faq` all use `clamp(56px,8vw,104px)` plus a hairline (`:117,133,147,154`). Observed 56/56 ×4. |
| Generic thin-line icons | Present | Feather paths at stroke 2 (`index.html:23-32`) in 6 rainbow tint tiles whose colours mean nothing (`styles.css:123-128`). |
| Interchangeable headline | Present | "Ask anything about campus." fits any college. |
| Tagline "Simplifying campus connectivity / By the Student - For the Student" | Not used anywhere in the repo (0 hits) | Keep it off. On a campus, "connectivity" reads as Wi-Fi. "By the Student - For the Student" is a cliché with an odd capital S, and it sounds like an official student body, which the site works hard to deny (`index.html:65,179`). |
| Whitespace doing no work | Present at ≥1280 | The "Questions" H2 sits alone in a 312px column, and the section-head subline is pushed to the right edge (`styles.css:112`). |
| Emoji bullets | Absent | |
| Everything centred | Absent | Left-aligned. Only the 404 page is centred. |
| Fake imagery or device mockups | Absent, but there are no real screenshots either | The demo is a styled chat with a fake composer. |

- **Typography:** competent but without a point of view. The scale is 88/48/44/19/17/16/15/14/13px. The 44px demo question nearly equals the 48px H2s, and all six H2s are 48px, so "Questions" is as loud as "What's inside".
- **Palette:** navy #0F2A44 does everything. Logo blue #0096FF appears only as the focus ring and the caret. The comment at `styles.css:5` says it is also "the send button", but `.ask-send` uses `--ink`. Six decorative tints compete with it. Keep navy for text and actions, #0096FF for the Ask Me voice only, one tint #E3F1FF, and delete the other 5 tint pairs.
- **Axes:** at 1440 the second column starts at x=524 (FAQ), about 705 (club steps, computed and unverified) and 780 (ask card). The footer adds another. There is no shared grid. Use 12 columns, with every second column starting at column 7 (x≈730).
- **Emphasis:** not rationed. Ask Me weighs the same as Polls, which has 0 polls.
- **Micro-copy:** keep "Everything you'd otherwise ask in five WhatsApp groups." (`:86`), "Free, no ads. Made by SGT students, not by the university." (`:65`) and "Answers come only from information the team has checked." (`:79`). Rewrite "Made by students, honest about it." (`:137`) as "What this app is, and isn't." Rewrite "Scan the code with your phone, or tap Download on your phone." (`:161`) as "On a laptop? Scan this with your phone." (desktop) and "Tap to download. Android asks once before installing." (mobile). The clubs, Voice and places lines are covered in the P1s above.
- **Motion:** the typing demo is the best idea on the page. Real questions in student register, and every answer matches the live data (bus 4:40, library 9-4:30 closed at lunch, hostel gate 9:30 pm, fees on ERP with no instalments). It is a 4.2s hold with 38-78ms per character and a 350ms fade. Problems: no pause control, the card height changes between answers, and on mobile it plays below the fold.
- **Does the layout respond to the content?** Only the demo card does. The rest is the stock hero / features / steps / trust / FAQ / CTA stack. Nothing shows campus geography, clubs or the Hinglish register, even though the data for all three exists.

### (m) Three directions

Shared facts: the single conversion goal for all three is the APK download (blocked by P0 #3). Demo answers in `website/main.js:8-13` match the live data. The "don't know" reply is generated per question (`supabase/functions/ask/prompts.ts:84`), so no direction may print a made-up "I don't know" quote. Pick one navy for the redesign: the site uses `#0F2A44` (`website/styles.css:3`), but the app uses `#133B5F` (`src/theme/index.ts:5`). `#0096FF` on `#0F2A44` is about 4.7:1, so it is fine as text on navy. On white it is about 3.2:1, so use it there only for marks.

**Direction A: "The block index" (campus signage)**
- Concept: the page reads like the signboard at Gate 1. Navy panels for blocks A-E, each saying what's inside, with Ask Me as the way to get the floor and room. It fits because block geography is the one thing no other campus app has. The block contents are sourced (`supabase/data/sgt_website_2026_11.sql:35-41`).
- Type: Overpass (Google Fonts, OFL; based on Highway Gothic signage) 400/600/800, plus Overpass Mono 600. Block letter 96→160px/800/1.0/-0.02em. H1 40→64px/800/1.02/-0.02em. H2 28→40px/700/1.1. Place row 18→20px/600/1.3. Mono codes 15→16px/600 uppercase +0.04em. Body 17→18px/400/1.55. Fine print 14px/1.45.
- Palette: `#0F2A44` panels, H1 and buttons. `#FFFFFF` panel text and rows. `#EEF1F4` page ground. `#0096FF` "you are here" dot and focus only, never text. `#006FC7` links. `#4D6176` secondary text (6.0:1). `#D5DCE3` hairlines.
- Sections:
  1. Header (SVG mark, navy "Download (Android)").
  2. Hero: H1 "Which block, which floor, which room." Lede: "Ask in Hinglish: *student section kahan hai?* Campus Connect says: E Block, 2nd floor, room 201." Then the CTA and "Free. Made by SGT students, not by the university."
  3. Five block panels. E: Student Section `2F · 201`, ACIC `GF · 03`, Library `GF · 9–4:30, shut at lunch`, Photocopy `GF`. C: Fee submission `GF`, Dean Students' Welfare. A: Examination Cell, Registrar, Tea stall "in front, next to the parking". D: Admission Cell `Mon–Sat 8:30–4:30`. B: auditorium. The line "Gate 1 (main gate) → E Block is the first block after it." Then, inside the index: "Not a map, not to scale. Not made or run by the university."
  4. Three static Hinglish pairs (bus, hostel gate, fees), each with a Mono tag "SGT WEBSITE".
  5. "Also inside: all 22 clubs, from Alankar to Virsa."
  6. Get.
  7. Footer.
- Unusual thing: the block panels are both the content and the navigation (`<details>`, works without JS). Mono codes like `2F · 201` replace icons, and there are no icons at all.
- Removed to protect the download: the 8-feature list, the tints, the typing animation, the trust grid, the club steps, the FAQ and the nav links.
- References (not opened in this audit; current state unverified): schiphol.nl, for wayfinding code plus plain label in one high-contrast row. tfl.gov.uk status page, for dense name-plus-status rows that scan at 360px.
- Effort: about 2 days, including the SVG logo.

**Direction B: "Answers with receipts" (the Hinglish transcript)**
- Concept: the page is real questions in students' Hinglish, each followed by the checked answer and a visible source line. It fits because Ask Me is the hook, and the 56 FAQ cards each carry an owner and a checked date. Showing the source proves "no guessing" instead of claiming it.
- Type: Mukta (Google Fonts, Latin and Devanagari) 500/700 for questions and labels. Source Serif 4 400 for answers. Question 34→56px/Mukta 700/1.08/-0.015em. Devanagari echo 18→20px/500/1.4. Answer 19→22px/Serif 400/1.5, max 34em. Source line 12→13px/Mukta 500 uppercase +0.06em. H2 24→32px/700/1.15. Fine print 14px.
- Palette: `#FFFFFF` page. `#0F2A44` questions and button. `#1C2733` answer text. `#0096FF` a 3px rule beside the question in view, and focus. `#006FC7` links (erp.sgtu.in). `#5B6B7B` source lines. `#E6EAEF` hairlines.
- Sections:
  1. Header.
  2. Hero: H1 "bus kitne baje jaati hai?". Answer: "Buses reach campus at 8:20 am and leave at 4:40 pm, as per the website (students say about 4:45 pm). Be at your stop 5 minutes early." Source: "SGT UNIVERSITY WEBSITE · CHECKED NOV 2026". Then "That's Ask Me, inside Campus Connect. Ask in English, Hindi or Hinglish." and the CTA.
  3. Six evergreen pairs: departments by block, what to carry to exams, hostel gate 9:30 pm, ragging helpline 1800-180-5522, Student Section E Block room 201 (source "CAMPUS CONNECT TEAM"), fees on ERP.
  4. "When it doesn't know", as a described rule, not a fake reply.
  5. "Also inside: 22 clubs, notices, places on campus."
  6. Get.
  7. Footer.
- Unusual thing: every answer carries its source and checked date as a footnote-like line, so the trust section is the content itself.
- Removed: the feature list, club steps, trust grid, FAQ accordion, nav, the shadowed demo card and the typing effect. All text is static.
- References (not opened): gov.uk, for answer-first single columns and a visible "last updated" line. Wikipedia, for every claim showing where it came from.
- Effort: about 1 day. Use only evergreen pairs, because holiday and Synergy pairs go stale after 24 Nov.

**Direction C: "The club wall" (names as the image)**
- Concept: all 22 club names set huge on navy as the hero image. Blue marks the club you can join now. It fits because the names are the most recognisable real asset, and with 0 logos and 0 images, type is the only honest image.
- Type: Anek Latin (Google Fonts, variable width) at wdth 75/800 for the wall and H1. Hind 400/500 for body. Names 44→96px/0.92/-0.01em. H1 52→104px/0.95. Meta 13→14px/Hind 500. H2 28→44px/wdth 87/700. Body 17→18px/1.6.
- Palette: `#0F2A44` wall ground. `#FFFFFF` names. `#B9C8D8` meta on navy (8.58:1). `#0096FF` only the club taking members now (today, one club). `#F6F8FB` page below. `#4D6176` secondary text on light.
- Sections:
  1. Header on navy.
  2. Kicker "Alankar se Virsa tak.", H1 "All 22 SGT clubs, in one app.", lede "What each club does, how much time it takes, and who's taking members.", CTA.
  3. The wall: name · short_description ("Dastaan · Poetry and storytelling"), with the club taking members in blue, and the legend "Blue: taking members now. Others: from the university's club list, not yet confirmed by the club."
  4. One club opened up: Dastaan (confirmed by its president, about 3-4 hours a week, Google Form then interview), with no president name, because of `show_president`.
  5. "Run one of these? The team sets up your club's login in person."
  6. Get.
  7. Footer.
- Unusual thing: name sizes are set only so each line fills the width, and small print says "Sizes are just typesetting, not a ranking."
- Removed: the Ask Me demo (cut to one line), places, the feature list, the trust grid and the FAQ.
- Reference (not opened): Paula Scher's Public Theater identity (publictheater.org), for names as the image in one grotesque at mixed sizes.
- Effort: about 1.5 days. Fix the two misspelled club names first (section 4).

**Recommendation: Direction B, "Answers with receipts".**
- It needs no new data, takes about a day, works as static text on cheap phones, and puts the product's strongest true asset (real Hinglish questions with checked answers) above the fold on mobile, which is today's biggest web failure.
- Honest trade-offs:
  1. It shows less of SGT's geography than A, which is the more distinctive idea. But A's panels need floors and rooms that 29 of 36 places don't have, so today it would advertise the gaps.
  2. B makes a promise the app must keep. If the website shows "SGT WEBSITE · CHECKED NOV 2026" but the app's Ask Me bubble shows no source, that is a new overclaim. Ship B together with the "source line in Ask Me" P1.
  3. Its pairs are a static copy of FAQ rows, so they drift when admins edit. Recheck them before each campus push.
- Move to A once the team has filled block, floor and room for B, C and D places.

## 6. App findings by screen

- **Login** (`app/(auth)/login.tsx`): clear and minimal. The club-ID hint at `:66` is shown to every student while no club login exists (P0 #5). There is no OTP at login, contrary to the brief.
- **Signup / OTP** (`signup.tsx`, `otp.tsx`): 8 fields. The SMS code is never sent (P0 #1). The Block picker lists ATMs (P1). The phone hint is false (P1). Confirm blocks paste (P2). Restarting the app clears all entered details (`otp.tsx:49-57`).
- **Forgot password** (`forgot-password.tsx`): a team-only dead end with no contact (P0 #2).
- **Club setup** (`club-setup.tsx`): purpose is clear in 3 seconds ("Set up your club account", `:60-63`), with Log out as the way back. It asks for an unused mobile number (`:87-96`, goes with P0 #1).
- **Home** (`(tabs)/index.tsx`, `homeService.ts`): loading, error and empty states exist. Content starts below the fold (P1). Notices repeat (P1). Three "New" badges lead to empty screens (P2). "Good night" (P2). One failed query blanks the screen (P2).
- **Clubs / club page** (`(tabs)/clubs.tsx`, `club/[id].tsx`): long names are handled (`numberOfLines={1}` on rows, wrapping on detail). "Info coming" on 21 of 22 clubs, no join path, and no visible president (P1). 0 clubs have a place, so "Where to find them" never shows. The count appears twice, and the back label is always "Clubs" (P2).
- **Notices / notice page** (`(tabs)/notices.tsx`, `notice/[id].tsx`): states exist. The stub Diwali notice (P1). "University" label (P1). No time and no link (P1). Past events look upcoming (P2). "N students are going" is a real RPC count.
- **Notification bell** (`NotificationBell.tsx`): 14 days, up to 20 items, "seen" is stored per phone, and there is no push. Approved-later notices get no dot (P1).
- **Ask Me** (`(tabs)/ask.tsx`, `most-asked.tsx`): blank first screen, and the most-asked list hides behind an icon (P1). An unbacked AI reply can reach students (P1). No source line (P1). No retry, no timeout message (P2). The 300-character limit has no counter.
- **Me** (`(tabs)/me.tsx`): no Help/Contact (P0 #2), no account deletion (P1), and no links to Polls, Lost & Found, Voice or Places (P2). The logout text is wrong for club logins (P2).
- **Profile / Change password**: "Ask the team" with no contact (`profile.tsx:114`). Change password doesn't ask for the current password (P2). Club accounts see "Registration no. CLUB-…" (P2).
- **Privacy** (`privacy.tsx`): plain and specific, and "stored in Mumbai" is true (project region ap-south-1). The Voice line overclaims (P1). It isn't reachable before signup (P1). Deletion depends on a contact that doesn't exist (P1).
- **Polls** (`polls/*`): complete, and the 3-a-day limit is enforced on the server (`0007_polls.sql:107`). There are 0 polls, so every student sees "No polls yet. Ask the campus something: tap Create poll." Brigading takes 3 reports (P1).
- **Lost & Found** (`lost-found/*`): the claim/accept/handover flow is complete. Only the first name is shown. Brigading (P1). The handover point "the Student Section (E Block, room 201)" (`src/services/communityService.ts:51`) matches a live place row, but whether that office has agreed is unverified.
- **Campus Voice** (`voice.tsx`): clear category and length checks. The anonymity overclaim (P1). A sender can't be paused, and replies save only on a status change (P2).
- **Find a place** (`places/index.tsx`, `place/[id].tsx`): "Location details coming" and "Info coming" cells (P1). Filter chips wrap (P2). Opening hours are hidden when empty (34 of 36), which is correct; the gap is in the data. The campus map is a hardcoded university PDF (`places/index.tsx:18`).
- **Club tools** (`manage/*`): there are no logins yet (P0 #5). A rejected notice must be retyped (P1). The not-linked text describes the old model (P1). Back fallbacks go to `/me` (P2). Presidents can't edit description, category or events (`portalService.ts:23-26`).
- **Admin site** (`app/admin/*`): one consistent shell, with empty states on every list. "All clear" hides Voice and Lost & Found (P1). No notice edit (P1). No logo upload (P1). Admin and Club head can be granted from Users (P1/P2). The Students stat is inflated (P2). Icon-only moderation buttons (P2). There is no password-reset tool: a student reset is 5+ technical steps in the Supabase dashboard, which is the job that breaks first with a few hundred first-years. Layout under 960px is unverified.
- **Team-only / Not found**: the copy is clear. Team-only has no link to the download (P2). Not-found's button is role-aware.

## 7. Feature ledger

| Feature | Where (file) | Verdict | Why |
|---|---|---|---|
| Ask Me chatbot | `app/(tabs)/ask.tsx`, `supabase/functions/ask/index.ts` | FIX | Works from 56 checked cards, with PII scrubbing and caps. The empty state hides the questions, unbacked AI replies can get through, and no source is shown. |
| HOD / professor lookup ("Ask Campus covers HODs") | none | DEFER | 0 FAQs and 0 places name an HOD. Ask Me must say it doesn't know rather than guess (P1 guard). |
| Club directory (22 clubs) | `app/(tabs)/clubs.tsx`, `app/club/[id].tsx` | FIX | 21 of 22 say "Info coming", with no join path. |
| Club president shown | `club_contacts`, RLS `0003_rls.sql:61-65` | FIX | 6 names are stored, and `show_president` is off on all 22. |
| Club members list | none (`0001_schema.sql:45-74` has no column) | DEFER | Not built. Claimed in the brief. |
| Club campus block | `clubs.place_id` | FIX | The column exists; 0 of 22 are set. |
| Club logos | `clubs.logo_url`, `src/components/Monogram.tsx` | DEFER | 0 set, and there is no upload UI. Letter tiles are fine for launch. |
| Notices / notice board | `app/(tabs)/notices.tsx`, `app/notice/[id].tsx` | FIX | Works. The stub notice, the "University" label, and no time or link. |
| "I'm going" count | `NoticeDetailParts.tsx`, RPC `event_going_info` | KEEP | A real count. |
| Notification bell | `src/features/notifications/NotificationBell.tsx` | FIX | Approved-later notices are marked read. |
| Push notifications | none (no expo-notifications) | DEFER | The website implies notices "reach every student". Fix the copy instead. |
| Find a place | `app/places/index.tsx`, `app/place/[id].tsx` | FIX | 12 places show "details coming" despite having directions. 29 have no floor. |
| Campus map (PDF) | `app/places/index.tsx:18` | KEEP | The official map; don't trace it. |
| Polls | `app/polls/*`, `0007_polls.sql` | DEFER | Complete, but 0 polls. Remove the "New" badge and the website row until the team seeds one. |
| Lost & Found | `app/lost-found/*`, `0012` | KEEP | Complete. Confirm the handover office (unverified). |
| Campus Voice | `app/voice.tsx`, `0012` | FIX | The anonymity copy overclaims. |
| Teammate-finder (posts, admin-approved) | none (grep "teammate" = 0 hits) | DEFER | Not built. Claimed in the brief. See section 7 missing #5. |
| Club portal for presidents | `app/manage/*`, `scripts/club-accounts.ts` | FIX | Built, but 0 logins exist. Rejected notices are lost. |
| Club head role in admin Users | `app/admin/users.tsx:21` | CUT NOW | Leftover of the old model, and it leads to a dead end. |
| Admin role in admin Users | `app/admin/users.tsx:22` | CUT NOW | Grants full power to a self-declared name. |
| Admin website | `app/admin/*` | KEEP | Complete shell. P1 gaps listed above. |
| Login (reg no + password) | `app/(auth)/login.tsx` | KEEP | Works. No OTP at login, contrary to the brief. |
| OTP (fixed 123456, client-side) | `src/services/otpService.ts` | CUT NOW | Sends nothing, protects nothing, and blocks real students. |
| Mobile number at signup | `signup.tsx:96-105`, `profiles.phone` | CUT NOW | It has no use once OTP goes. |
| Block picker at signup | `signup.tsx:93-95` | CUT NOW | It lists ATMs, is never read, and isn't disclosed. |
| Forgot password (team-only) | `app/(auth)/forgot-password.tsx` | FIX | Needs a contact (P0 #2) and a reset runbook. |
| Privacy page | `app/privacy.tsx` | FIX | Accurate except for Voice. Not public, and not reachable before signup. |
| Account deletion | none | FIX | Promised by "tell the team". Needed for Play. |
| Landing page | `website/*` | FIX | Dead downloads, no contact, old club copy. |
| Google Play listing | none | DEFER | The site and memory say APK only. The brief says Play. Decide first. |
| Instagram campusconnect.sgtu | not linked anywhere | FIX | It is the only planned channel, and nothing links to it. Existence unverified. |
| Tagline "Simplifying campus connectivity / By the Student - For the Student" | not in the repo | CUT NOW | Keep it off the site, standees and badges (see 5(l)). |
| Home greeting card | `app/(tabs)/index.tsx:75-85` | CUT NOW | It pushes real content below the fold. |

**Missing things, ranked:**
1. **A support channel** (first-year from Instagram; super admin on launch day). Without it, forgotten passwords, taken registration numbers and deletion requests have nowhere to go. P0 #2.
2. **An admin password-reset tool** (super admin). Today every reset is 5+ steps in the Supabase dashboard, for whoever has access. It will be weekly from day one. Add an `admin_reset_password` Edge Function behind `is_admin()` with a button in Users. About 1 day.
3. **A public privacy page plus in-app account deletion** (the college: Dean, data collected without stated purpose; Play). P1.
4. **Notice edit, time and link fields** (non-technical club president). The most common club notice ("register by 6 pm at this link") can't be posted properly or fixed. P1.
5. **Teammate-finder** (third-year wanting hackathon teammates). It is not built. With Synergy on 18-20 Nov, the cheapest stand-in is a club notice with a registration link (P1). Defer a real board until there are users to moderate it; it would add to a one-admin queue.

## 8. Multi-angle findings

1. **First-year from Instagram.** The Instagram link goes to a dead domain (P0 #4). On the site, Download does nothing (P0 #3). Signup waits for an SMS that never comes (P0 #1). If they get in, Home shows a greeting and six tiles before any content. Clubs say "Info coming" 21 times, Ask Me is a blank box, and Polls is empty. The fix order is the P0s, then the Home order and dedupe, then hiding "Info coming", then the Ask Me empty state with the 8 most-asked questions. Each is an hour or less.
2. **Third-year wanting hackathon teammates.** Nothing serves them: there is no teammate-finder (ledger). The closest path is a club notice, which can't carry a time or a tappable link (P1). Synergy (18-20 Nov) is the moment. Have the 6 confirmed clubs post Synergy notices with registration links once the link field exists.
3. **Non-technical club president, twice a month.** They have no login yet (P0 #5), and the website tells them to have their student account "linked" (P1). Posting takes 10 steps. There is no alert on approval or rejection, a rejected notice must be retyped from memory (P1), a typo in a live notice means delete and repost (P1), and a lost password needs the developer with the service key. Each club login is shared, so the account outlives the president. That is good, but `--reset` must be on a checklist.
4. **Super admin on launch day.** The dashboard says "All clear" while Voice and Lost & Found wait (P1). There is no password-reset tool, and Users shows no registration numbers, so finding a student means using the Supabase dashboard (section 7 missing #2). The Users screen can make anyone with the right display name an Admin (P2). Three fake accounts can hide any post (P1). Moderation volume today is light (0 polls, 0 Voice, 0 Lost & Found), so the real load is password resets and approvals: about 22 clubs × 2 notices a month, which one person can handle if the dashboard tells the truth.
5. **The college (Dean, mentor, liability).** Team-written notices are labelled "University" with an award icon (P1). Students can name themselves "Dean Students Welfare" (P1). Campus Voice promises anonymity the database doesn't give (P1). Phone and block are collected with no real purpose (P0 #1, P1), there is no public privacy page and no deletion (P1), and the Wi-Fi FAQ explains the network's default login (P2). In its favour: the "not official" line is everywhere (`signup.tsx:117`, `privacy.tsx:75`, `index.html:65,179`), and the logo is the team's own mark, not SGT's.
6. **Skeptical website visitor.** The demo bar looks typeable and isn't (P1). "Does Ask Me make things up? No." and "Every answer has a source" aren't backed by anything the app shows (P1). The feature list promises Polls (0) and room numbers (2 of 36) (P1). There is no contact, no Instagram and no privacy link (P0 #2, P1). The honest lines ("Free, no ads. Made by SGT students, not by the university.") are the page's best defence. Keep them.

## 9. What is already good

- The database, not the screens, enforces access. Anon users can read only `places`, every `admin_*` function checks `is_admin()`, and club notices and edits are forced to `pending`.
- Ask Me strips phone numbers, emails and registration numbers before the AI sees a question (`prompts.ts:160-168`). It has per-student and daily caps (`0016`), and always brings counselling contacts and 112 for distress (`ask/index.ts:111-117`).
- The website demo's Hinglish answers match the live checked data exactly. It is the best idea on the page.
- "Not official" honesty is consistent across signup, privacy, the website and the Ask Me prompt.
- The admin site is one consistent shell, with search, tab counts and a written empty state on every list.

## 10. What could not be verified, and what is needed

- **Passes:** all six passes (map, web, appA, appB, trust, directions) were present. Contradictions were re-checked against files and the live database:
  - Places: 38 rows, 36 published and real, 2 unpublished samples. 7 have a floor, 2 a room, 2 opening hours. The web pass's "9 floor, 4 room" was wrong; the trust pass's "34 published" was wrong.
  - Sample FAQ cards: 5 exist, 0 are published, and the samples switch is off, so no student sees "Sample answer for testing".
  - Privacy is guarded at `app/_layout.tsx:77`, not `:205,214`. The Voice privacy line is `privacy.tsx:32`.
  - The AI caps are at `0016_pin_storage_host.sql:3,9`. Student name updates are granted at `0003_rls.sql:44`.
  - Squatting was rated P0 by one pass and P1 by two. It is P1 here, because its fix depends on P0 #2.
- **Whether the live `ask` function has AI keys set and actually answers**, including Cerebras, and how it handles HOD and room questions. Needs `npm run check:ai` with HOD and room cases, plus about 20 manual Hinglish prompts from a signed-in phone.
- **Supabase Auth settings:** Confirm email (must be OFF per `README.md:14`), minimum password length, CAPTCHA, signup rate limits. Needs the dashboard: Authentication > Providers and Attack Protection.
- **On-device rendering:** the Home fold position, places chip rows, font rendering and Android back behaviour. Needs a dev or preview build on a 360x800 Android with screenshots.
- **The admin site under 960px.** Needs a 768px screenshot of Approvals and Polls.
- **Lighthouse and Core Web Vitals, WOFF2 sizes and host, and the real share card in WhatsApp.** Needs the deployed site (P0 #4).
- **APK size, version and Render file limits.** Needs a release build.
- **Whether the Instagram handle @campusconnect.sgtu exists** and says "not official" in its bio.
- **Whether the GitHub repo is public**, which would make the committed OTF fonts a licence breach.
- **Whether Registrar notification "SGTU/Acad./04/2026" exists.** Needs the PDF or its URL.
- **Whether the Student Section (E Block, room 201) has agreed to host Lost & Found handovers.** Needs written OK from the office.
- **SGT's real registration-number format** (needs 3 real examples), and whether campus Wi-Fi puts students behind a few IPs.
- **Google Play or APK only.** The brief and the project disagree. The team leader must decide.
- **The current state of the craft-reference sites** in section 5(m). None were opened.
