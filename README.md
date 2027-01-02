# Campus Connect

A student-built app for SGT University students: clubs, notices, places and a small help assistant in one place.
Campus Connect is a student project. It is **not** an official university system and has no access to university student data.

Stack: Expo SDK 58 (React Native, TypeScript, Expo Router) + Supabase (Postgres, Auth, Row Level Security). Runs in **Expo Go** on Android; no custom native build.

## Setup

### 1. Supabase project
The team's project already exists: **campus-connect** (Mumbai, `ubrabvsbvtkwktegbvhd`), with migrations 0001-0006 and the seed applied on 2 Nov 2026. The steps below are for setting up a fresh one.

1. Create a free project at [supabase.com](https://supabase.com).
2. **Authentication → Sign In / Providers → Email**: keep Email enabled and turn **Confirm email OFF**.
   Accounts use an internal address that cannot receive mail (see [Why a synthetic email](#why-a-synthetic-email)).
3. **SQL Editor**: run every file in `supabase/migrations/` in filename order (0001 to 0024; there is no 0022), each as a new query. The first ones are:
   1. `supabase/migrations/0001_schema.sql`
   2. `supabase/migrations/0002_functions.sql`
   3. `supabase/migrations/0003_rls.sql`
   4. `supabase/migrations/0004_club_events.sql`
   5. `supabase/migrations/0005_ask_search.sql`
   6. `supabase/migrations/0006_admin_tools.sql`
   Then run `supabase/seed.sql` as a new query.

   (With the Supabase CLI you can instead run `npx supabase link` then `npx supabase db push`, and then run `seed.sql` in the SQL Editor.)

### 2. App
```bash
cp .env.example .env      # then fill in the two values
npm install
npx expo start
```
Fill `.env` from **Project Settings → API**: the project URL and the **anon / publishable** key.
Never put the service-role key in the app or in git. `.env` is git-ignored.

Open Expo Go on your Android phone and scan the QR code. If you change `.env`, restart with `npx expo start -c`.

### 3. Create the first admin (SQL Editor, not from the app)
Sign up in the app first, then run:
```sql
update public.profiles set role = 'admin' where reg_no = 'YOUR-REG-NO';
```
Registration numbers are stored in upper case without spaces.

## Checks
```bash
npm run typecheck   # TypeScript
npm run lint        # ESLint (expo lint)
npm run check       # validation + OTP limit self-check (plain Node)
npm run check:sql   # applies migrations + seed to an in-memory Postgres and tests the RLS rules
```

## Sample data
Sample rows (`is_sample = true`, names start with `[Sample]`) exist only for testing: 2 places and 5 FAQ cards.
One switch hides or shows all of them:
```sql
update public.app_settings set show_sample_data = false;  -- turn this off before the pilot
```

## Resetting a student's password (pilot)
Self-service reset is disabled in the pilot (see Decisions). An admin runs, in the SQL Editor:
```sql
update auth.users
set encrypted_password = extensions.crypt('<a new random 12-character password>', extensions.gen_salt('bf'))
where email = lower(replace('REG-NO', '/', '_')) || '@students.campusconnect.invalid';
```
Give the student the temporary password in person and ask them to change it from **Me → Change password**.

## Why a synthetic email
Students log in with **registration number + password**. Supabase Auth's password login is built around email, so each
account gets an internal address `<reg no>@students.campusconnect.invalid` (lower case, `/` becomes `_`). `.invalid` is
a reserved domain that can never receive mail, so nothing is ever sent there. Students never see it. A database trigger
creates the profile and rejects any signup whose email does not match its registration number, so nobody can claim
another student's registration number.

## Writing new migrations
Add numbered files (`0007_...sql`). Supabase grants new tables to `anon` and `authenticated` by default, so every
new table must `revoke all ... from anon, authenticated`, enable RLS, then grant only what is needed.
Re-run `npm run check:sql` after every change.

## Decisions
Choices made where the brief was open, or where it needed a safer alternative.

1. **Signup and password recovery use real Twilio Verify SMS.** Both public Edge Functions enforce a server-only test-phone allowlist, shared 30-second cooldown, 3 sends/hour, 5 sends/24 hours, 5-minute expiry and 5 verification attempts. Provider credentials never enter the mobile bundle. Trial mode is not public-launch SMS support.
2. **The database requires a one-use server-issued SMS proof to create a student.** Migration `0021_real_sms_verification.sql` consumes the proof in the same transaction as signup, binds it to the verified phone and strips it from saved user metadata. Direct API signup cannot skip verification. Club and admin provisioning retain their existing path. `DevOtpService` is only an offline test fixture; the app imports `smsOtpService`. See `docs/features/real-sms.md`.
3. **President and faculty names are in a separate `club_contacts` table**, not in `clubs`. RLS can then hide the whole
   row from students when `show_president` is false. Students read clubs through the `clubs_public` view.
4. **Recruitment auto-closes in `clubs_public`.** After `recruitment_last_date` (India time), `recruiting_now`,
   `opens_soon` and `open_all_year` show as `closed`. `info_coming` is never changed.
5. **Club heads never write to `clubs` directly.** Their edits go to `club_edits` as a JSON set of changes with status
   `pending`. An admin applies or rejects them (stage 6). Announcements from club heads are always `pending`, never
   pinned, and only for their own club.
6. **Admins never see phone or registration numbers either.** Profiles are readable only by their owner. Admin screens
   use RPCs (`admin_list_users`, `admin_set_role`, `admin_link_club_head`) that return only name, course, year and role.
7. **The sample-data switch lives in the database** (`app_settings.show_sample_data`), so it hides sample rows for
   every user at once without a new app build.
8. **Session storage uses `expo-secure-store`**, as you asked. The Expo Supabase guide suggests `expo-sqlite`
   localStorage instead. SecureStore is encrypted. The session is split into chunks because some iOS versions
   limit one value to about 2 KB.
9. **Routes live in root `/app`**, as you asked. The SDK 58 template uses `src/app`. Do not create `src/app`, because
   it would take priority over `/app`.
10. **Icons:** Feather from `@expo/vector-icons`, as you asked. Expo now says this package "will be deprecated". It still
    works in Expo Go. Moving to `@react-native-vector-icons` later is a small change.
11. **Course and year** come from SGT's "List of programmes" page and live only in
    `src/features/auth/options.ts`. The Year list depends on the course (BCA up to 4th year, LLB 3, BA LLB 5,
    MBBS 1st-Final year plus Internship, BAMS Professional years). Durations confirmed on SGT pages: B.Tech, BCA,
    BBA, MBBS, B.Pharm; the rest use the standard Indian duration and are easy to correct in that file.
12. **Seed choices:** Musicity and Alankar keep `info_coming` status with their recruitment note, because the app does
    not guess whether recruitment is open. No Shutterbugs president name was given, so none is stored. Alankar's Diwali
    event is dated 30 October 2026. Faculty coordinators are shown only when `show_president` is true, as the brief
    says, so they are hidden for now.
13. **Additions to the brief's schema:** `club_contacts`, `club_edits`, `club_suggestions` (the "Know a club that is
    missing?" form, which stores no user id), `app_settings`, `announcements.reject_reason`,
    `faq_cards.is_most_asked` and `is_sample` on places and FAQ cards. `event_date` is a date with no time.
14. **Published places are readable without login.** The optional block picker on signup needs them. They are public
    campus information. The picker hides itself until real places are published.
15. **Font: General Sans** (Indian Type Foundry), the same face as the website. The font files are
    **not** in this repo: the ITF Free Font License (`assets/fonts/FFL.txt`) allows embedding in
    apps but not sharing the font files publicly. Before building, download General Sans from
    Fontshare and put the `.otf` files in `assets/fonts/` — they are gitignored on purpose.
16. **Home sections hide themselves when empty.** "Taking members" lists clubs that are recruiting now or open all
    year. Notices from clubs you follow move to the top of "Latest notices". Until the club, notice and place screens
    exist (stages 3 and 4), tapping an item on Home opens the matching tab.
17. **Club form data (25 Oct 2026)** is in `seed.sql` under "CLUB FORM DATA": six clubs confirmed by their
    presidents, with Instagram links, recruitment timing, selection and this year's event names (new `events`
    column, migration 0004). Not stored on purpose: phone numbers, core members, presidents' year and branch, and
    event photos (they sit in the form owner's Google Drive; ask the clubs before using any). President names are
    stored but hidden until a club sets `show_president`. If your database is already seeded, run 0004 and then just
    the "CLUB FORM DATA" block; it is safe to run again.
18. **Clubs list filter:** instead of a category filter (most clubs have no category yet), the list has All /
    Open now / Following, plus search. A category filter can come back once clubs have categories.
19. **Notices order:** newest first, except that notices from clubs you follow that are less than 7 days old come
    first. Filters: All, University, Clubs, Events (has an event date), Following.
20. **Find a place** opens from Home (category chips) and from any "Where is this?" link. It shows published places,
    plus sample rows while the sample switch is on. Real places still need to be entered by the team.
21. **Ask Me (no AI).** The `ask_search` database function (migration 0005) scores FAQ questions in English,
    Hindi and Hinglish, FAQ aliases and places, using trigram similarity plus a small full-text bonus. The app counts
    the top result as an answer only above `ASK_MATCH_THRESHOLD` in `src/lib/config.ts` (0.5; exact matches score
    about 1.15, unrelated text under 0.2). Replies use the student's language (Devanagari = Hindi, common Hindi words
    in Latin letters = Hinglish). "Tell us this question" scrubs phone numbers, emails and registration-number-like
    codes on the phone and again in the database, and never stores who asked. All matching is in
    `src/services/askService.ts`, so a smarter model can replace it later without touching the screen.
22. **Admin panel is web-only; the phone app is for students and club heads.** The same code runs as a website
    (`npx expo export --platform web`): on the web only login, the admin panel and a "team only" page exist, and
    students who log in there are told to use the app. In the app, club heads get Me → Manage my club. RLS enforces
    the same rules on the server. Club heads publish notices immediately without approval (migration 0019). They can edit or delete their own club posts before or after publication from Posts & edits. Club-detail changes still go through approval.
    Approving a club change copies only the editable fields (`admin_apply_club_edit`, migration 0006) and marks the
    club "confirmed by president" with today's date. Admins publish university notices directly and can pin up to 2
    to Home. Rejections carry an optional reason the club head sees in My submissions.
23. **Notice photos** are picked on the phone, resized to 1280 px wide and saved as JPEG at 70% quality, then
    uploaded to the public `notice-images` bucket (1 MB limit, images only; only admins and club heads can upload).
24. **Sample data switch** is also in Admin panel → Show sample data. Turn it off before the pilot.

## Build the Android APK (free EAS plan)
`eas.json` has a `preview` profile that builds a shareable APK and carries the public Supabase URL and
publishable key (`.env` is not uploaded with builds). One-time setup, then a build:
```bash
npx eas-cli@latest login
npx eas-cli@latest init
npx eas-cli@latest build -p android --profile preview
```
When the build finishes, download the `.apk` from the link EAS prints, publish it as a release in the public [campus-connect-app](https://github.com/AtulSharmx/campus-connect-app) repo instead of committing it here.
The website download button points to that repo. Raise `android.versionCode` in
`app.json` for every new APK you share.

## Before the pilot
Work through [TESTING.md](TESTING.md). Most important: turn **Show sample data** off in the admin panel, and add
real places and Ask Me answers.

## Admin website
Run locally with `npx expo start --web`, or build it with:
```bash
npx expo export --platform web
```
and publish the `dist` folder on any static host (Netlify, Vercel, Cloudflare Pages). `public/_redirects` makes
deep links like `/admin/clubs` work on Netlify. Admins log in with their registration number and password.

## Website (landing page)
`website/` is a plain static site (HTML, CSS, JS, no build step) for sharing the app: what it does, install steps
and the APK download. Preview it locally with `npx http-server website -p 5500` and open http://localhost:5500.
Host it free on Netlify, Vercel or GitHub Pages by publishing the `website` folder.

Publish new APK builds as releases in the public [campus-connect-app](https://github.com/AtulSharmx/campus-connect-app) repo; the download button points there, so no APK is committed to this repo.
The hero button scrolls to "Get the app". Club notes on the page mirror `supabase/seed.sql`.

## Team account (admin website)

The admin website accepts the username `SGT@CC`, which maps to `team@admin.campusconnect.invalid`.
The password is never in the code.

1. Supabase dashboard (project campus-connect) > Authentication > Add user: that email, a long
   unique password (12+ characters), Auto confirm on. Note the time you created it.
2. Signing up with that email creates **no** profile (migration 0011), so a look-alike account made
   through the public API can do nothing. Check the account is yours before giving it a profile:
   ```sql
   select id, created_at from auth.users where email = 'team@admin.campusconnect.invalid';
   ```
   If `created_at` is not when you made it, delete that user in the dashboard and create it again.
3. Give that exact id the team profile:
   ```sql
   insert into public.profiles (id, full_name, reg_no, course, year, phone, role)
   values ('<id from step 2>', 'Campus Connect team', 'SGTCC-TEAM', 'Campus Connect team', 1, '9000000000', 'admin');
   ```

## Club accounts (one login per club)

Each club gets one login, such as `alankar@club`. The team hands it to the president from the access
sheet. Logins are never shown on the admin website.

1. Put the service key in `.env.admin.local`. This file is gitignored and the app never loads it:
   `SUPABASE_SERVICE_ROLE_KEY=sb_secret_...` (Supabase > Project Settings > API Keys > Secret key).
2. Run `npm run club:accounts`. It creates a login for every club that does not have one yet, then
   writes `private/club-access.md` (readable) and `private/club-access.csv` (opens in Excel). The
   `private/` folder is gitignored. Do not share it.
3. The president logs in to the app with the Login ID and the temporary password. On that first login
   the app asks for the president's details and a new password. The account then has the club tools
   under Me > Manage my club. The sheet then shows "Set up" and the president's name.
4. When a new president takes over, run `npm run club:accounts -- --reset alankar@club`. This recreates
   the login with a fresh password. The old president is logged out and can no longer get in. The
   club's notices stay.

Only logins listed in `club_logins` can exist (migration 0013). Signing up through the public API with
a club email fails, and registration numbers starting with `CLUB-` are reserved.

## Domain (campusconnets.in, bought at BigRock, DNS on Cloudflare)

The domain is registered at BigRock, but since 16 Nov 2026 its nameservers are Cloudflare's
(`luke.ns.cloudflare.com`, `meg.ns.cloudflare.com`). BigRock's own nameservers refused queries under load.
Edit records in Cloudflare > campusconnets.in > DNS, not in BigRock:

| Type  | Host    | Value                                    | Proxy    |
|-------|---------|------------------------------------------|----------|
| CNAME | `@`     | `campus-connect-site-4n5f.onrender.com`  | DNS only |
| CNAME | `www`   | `campus-connect-site-4n5f.onrender.com`  | DNS only |
| CNAME | `admin` | `campus-connect-admin-fhwj.onrender.com` | DNS only |

- Keep every record grey ("DNS only"). The orange proxy stops Render from renewing its HTTPS certificates.
- The `-4n5f` and `-fhwj` suffixes matter: `campus-connect-site.onrender.com` without them belongs to
  another Render account.
- Render redirects the apex to `www`. The download QR opens `https://www.campusconnets.in/download/`.
